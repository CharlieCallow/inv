import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { allocateInvoiceNumber, computeInvoicePersistence } from "../lib/invoices";
import { computeTradeAmounts } from "../lib/trades";

const prisma = new PrismaClient();

async function main() {
  const org = await prisma.organization.upsert({
    where: { id: "seed-org" },
    update: {},
    create: { id: "seed-org", name: "Acme Capital" },
  });

  const passwordHash = await bcrypt.hash("password", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@acme.test" },
    update: {},
    create: {
      email: "admin@acme.test",
      name: "Ada Admin",
      role: "admin",
      hashedPassword: passwordHash,
      organizationId: org.id,
    },
  });

  const clients = await Promise.all([
    prisma.client.upsert({
      where: { id: "seed-client-1" },
      update: {},
      create: {
        id: "seed-client-1",
        organizationId: org.id,
        name: "Pennington Family Office",
        contactName: "Sarah Pennington",
        contactEmail: "sarah@penningtonfo.test",
        defaultCurrency: "USD",
        defaultTaxRate: "0.07",
      },
    }),
    prisma.client.upsert({
      where: { id: "seed-client-2" },
      update: {},
      create: {
        id: "seed-client-2",
        organizationId: org.id,
        name: "Bluefin Holdings",
        contactName: "Marcus Reed",
        contactEmail: "marcus@bluefin.test",
        defaultCurrency: "USD",
        defaultTaxRate: "0",
      },
    }),
  ]);

  const securities = await Promise.all([
    prisma.security.upsert({
      where: { ticker_assetClass: { ticker: "AAPL", assetClass: "equity" } },
      update: {},
      create: { ticker: "AAPL", name: "Apple Inc.", assetClass: "equity", currency: "USD" },
    }),
    prisma.security.upsert({
      where: { ticker_assetClass: { ticker: "MSFT", assetClass: "equity" } },
      update: {},
      create: { ticker: "MSFT", name: "Microsoft Corp.", assetClass: "equity", currency: "USD" },
    }),
    prisma.security.upsert({
      where: { ticker_assetClass: { ticker: "US10Y", assetClass: "bond" } },
      update: {},
      create: {
        ticker: "US10Y",
        name: "US Treasury 10Y",
        assetClass: "bond",
        currency: "USD",
      },
    }),
  ]);

  const tradeSpecs = [
    { client: clients[0], sec: securities[0], side: "buy", qty: "100", price: "187.50" },
    { client: clients[0], sec: securities[1], side: "buy", qty: "50", price: "414.20" },
    { client: clients[0], sec: securities[0], side: "sell", qty: "25", price: "192.10" },
    { client: clients[1], sec: securities[2], side: "buy", qty: "10", price: "99.125" },
    { client: clients[1], sec: securities[1], side: "buy", qty: "200", price: "420.00" },
  ] as const;

  const trades = [];
  for (let i = 0; i < tradeSpecs.length; i++) {
    const t = tradeSpecs[i];
    const amounts = computeTradeAmounts({
      side: t.side,
      quantity: t.qty,
      price: t.price,
      commission: "5",
      fees: "1.25",
      tax: "0",
    });
    const trade = await prisma.trade.create({
      data: {
        organizationId: org.id,
        tradeDate: new Date(Date.now() - (20 - i * 3) * 24 * 3600 * 1000),
        side: t.side,
        quantity: t.qty,
        price: t.price,
        grossAmount: amounts.grossAmount,
        commission: "5",
        fees: "1.25",
        tax: "0",
        netAmount: amounts.netAmount,
        currency: "USD",
        status: i < 3 ? "settled" : "pending",
        clientId: t.client.id,
        securityId: t.sec.id,
        brokerId: admin.id,
      },
    });
    trades.push(trade);
  }

  // Seed two invoices: one paid (Pennington) and one overdue (Bluefin).
  const penningtonTrades = trades.filter((t) => t.clientId === clients[0].id);
  const bluefinTrades = trades.filter((t) => t.clientId === clients[1].id);

  const paidLines = penningtonTrades.slice(0, 2).map((t) => ({
    tradeId: t.id,
    description: `Commission for trade ${t.id}`,
    quantity: "1",
    unitAmount: "25",
    taxRate: "0.07",
  }));
  const paidPersistence = computeInvoicePersistence(paidLines);
  await prisma.$transaction(async (tx) => {
    const number = await allocateInvoiceNumber(tx);
    const inv = await tx.invoice.create({
      data: {
        organizationId: org.id,
        invoiceNumber: number,
        issueDate: new Date(Date.now() - 10 * 24 * 3600 * 1000),
        dueDate: new Date(Date.now() + 20 * 24 * 3600 * 1000),
        clientId: clients[0].id,
        currency: "USD",
        subtotal: paidPersistence.subtotal,
        tax: paidPersistence.tax,
        total: paidPersistence.total,
        status: "paid",
        lineItems: { create: paidPersistence.lineItems },
      },
    });
    await tx.payment.create({
      data: {
        invoiceId: inv.id,
        amount: paidPersistence.total,
        paymentDate: new Date(Date.now() - 5 * 24 * 3600 * 1000),
        method: "wire",
        reference: "REF-PAID-001",
      },
    });
  });

  const overdueLines = bluefinTrades.map((t) => ({
    tradeId: t.id,
    description: `Commission for trade ${t.id}`,
    quantity: "1",
    unitAmount: "30",
    taxRate: "0",
  }));
  const overduePersistence = computeInvoicePersistence(overdueLines);
  await prisma.$transaction(async (tx) => {
    const number = await allocateInvoiceNumber(tx);
    await tx.invoice.create({
      data: {
        organizationId: org.id,
        invoiceNumber: number,
        issueDate: new Date(Date.now() - 60 * 24 * 3600 * 1000),
        dueDate: new Date(Date.now() - 30 * 24 * 3600 * 1000),
        clientId: clients[1].id,
        currency: "USD",
        subtotal: overduePersistence.subtotal,
        tax: overduePersistence.tax,
        total: overduePersistence.total,
        status: "overdue",
        lineItems: { create: overduePersistence.lineItems },
      },
    });
  });

  console.log("Seeded: admin@acme.test / password");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
