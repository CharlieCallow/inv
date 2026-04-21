import { prisma } from "./prisma";
import {
  computeInvoiceTotals,
  computeLineItem,
  deriveInvoiceStatus,
  sum,
  toPrismaDecimal,
  type MoneyInput,
} from "./money";
import type { Prisma, PrismaClient } from "@prisma/client";

export type LineItemDraft = {
  tradeId?: string | null;
  description: string;
  quantity: MoneyInput;
  unitAmount: MoneyInput;
  taxRate: MoneyInput;
  sortOrder?: number;
};

export function computeInvoicePersistence(lines: LineItemDraft[]) {
  const totals = computeInvoiceTotals(lines);
  const lineItems = lines.map((line, idx) => {
    const { tax, total } = computeLineItem(line);
    return {
      tradeId: line.tradeId ?? null,
      description: line.description,
      quantity: toPrismaDecimal(line.quantity),
      unitAmount: toPrismaDecimal(line.unitAmount),
      taxRate: toPrismaDecimal(line.taxRate),
      tax: toPrismaDecimal(tax),
      total: toPrismaDecimal(total),
      sortOrder: line.sortOrder ?? idx,
    };
  });
  return {
    lineItems,
    subtotal: toPrismaDecimal(totals.subtotal),
    tax: toPrismaDecimal(totals.tax),
    total: toPrismaDecimal(totals.total),
  };
}

// Allocate a new invoice number using a DB-enforced sequence per year.
// Safe under concurrent creation: the counter row is updated atomically per tx.
export async function allocateInvoiceNumber(
  tx: Prisma.TransactionClient | PrismaClient,
  now = new Date(),
): Promise<string> {
  const year = now.getUTCFullYear();
  const prefix = process.env.INVOICE_NUMBER_PREFIX ?? "INV";
  const counter = await tx.invoiceNumberCounter.upsert({
    where: { year },
    create: { year, sequence: 1, prefix },
    update: { sequence: { increment: 1 } },
  });
  return `${counter.prefix}-${year}-${counter.sequence.toString().padStart(4, "0")}`;
}

export async function refreshInvoiceStatus(invoiceId: string, now = new Date()) {
  const inv = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: true },
  });
  if (!inv) return;
  if (inv.status === "draft" || inv.status === "void") return;
  const paid = sum(inv.payments.map((p) => p.amount.toString()));
  const next = deriveInvoiceStatus({
    currentStatus: inv.status,
    total: inv.total.toString(),
    paid,
    dueDate: inv.dueDate,
    now,
  });
  if (next !== inv.status) {
    await prisma.invoice.update({ where: { id: invoiceId }, data: { status: next } });
  }
}
