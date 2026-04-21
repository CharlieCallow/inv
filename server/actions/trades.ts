"use server";

import { audit } from "@/lib/audit";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { computeTradeAmounts } from "@/lib/trades";
import { assetClassEnum } from "@/server/validators/security";
import { csvTradeRowSchema, tradeSchema } from "@/server/validators/trade";
import type { Prisma } from "@prisma/client";
import Papa from "papaparse";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function formToObject(fd: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) obj[k] = v;
  return obj;
}

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

export async function createTradeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot create trades." };

  const parsed = tradeSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const client = await prisma.client.findFirst({
    where: { id: d.clientId, organizationId },
  });
  if (!client) return { error: "Client not found in this organization." };
  const security = await prisma.security.findUnique({ where: { id: d.securityId } });
  if (!security) return { error: "Security not found." };

  const amounts = computeTradeAmounts(d);

  const trade = await prisma.trade.create({
    data: {
      organizationId,
      tradeDate: d.tradeDate,
      settlementDate: d.settlementDate ?? null,
      side: d.side,
      quantity: d.quantity,
      price: d.price,
      grossAmount: amounts.grossAmount,
      commission: d.commission,
      fees: d.fees,
      tax: d.tax,
      netAmount: amounts.netAmount,
      currency: d.currency,
      status: d.status,
      externalRef: d.externalRef && d.externalRef !== "" ? d.externalRef : null,
      clientId: d.clientId,
      securityId: d.securityId,
      brokerId: userId,
    },
  });
  await audit({
    organizationId,
    userId,
    entity: "Trade",
    entityId: trade.id,
    action: "create",
    after: trade,
  });
  revalidatePath("/trades");
  redirect(`/trades/${trade.id}`);
}

export async function updateTradeAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot update trades." };

  const parsed = tradeSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const before = await prisma.trade.findFirst({
    where: { id, organizationId },
    include: { lineItems: true },
  });
  if (!before) return { error: "Trade not found." };
  if (before.lineItems.length > 0) {
    return { error: "Cannot edit a trade that is already on an invoice." };
  }

  const amounts = computeTradeAmounts(d);
  const after = await prisma.trade.update({
    where: { id },
    data: {
      tradeDate: d.tradeDate,
      settlementDate: d.settlementDate ?? null,
      side: d.side,
      quantity: d.quantity,
      price: d.price,
      grossAmount: amounts.grossAmount,
      commission: d.commission,
      fees: d.fees,
      tax: d.tax,
      netAmount: amounts.netAmount,
      currency: d.currency,
      status: d.status,
      externalRef: d.externalRef && d.externalRef !== "" ? d.externalRef : null,
      clientId: d.clientId,
      securityId: d.securityId,
    },
  });
  await audit({
    organizationId,
    userId,
    entity: "Trade",
    entityId: id,
    action: "update",
    before,
    after,
  });
  revalidatePath("/trades");
  revalidatePath(`/trades/${id}`);
  redirect(`/trades/${id}`);
}

export async function listTrades(filter?: {
  clientId?: string;
  status?: "pending" | "settled" | "cancelled";
  unbilledOnly?: boolean;
}) {
  const { organizationId } = await orgContext();
  const where: Prisma.TradeWhereInput = { organizationId };
  if (filter?.clientId) where.clientId = filter.clientId;
  if (filter?.status) where.status = filter.status;
  if (filter?.unbilledOnly) where.lineItems = { none: {} };
  return prisma.trade.findMany({
    where,
    orderBy: { tradeDate: "desc" },
    include: { client: true, security: true, lineItems: { select: { id: true } } },
  });
}

export async function getTrade(id: string) {
  const { organizationId } = await orgContext();
  return prisma.trade.findFirst({
    where: { id, organizationId },
    include: { client: true, security: true, lineItems: true },
  });
}

// CSV import — validate every row, commit only if all valid.
// Trades that reference unknown clients/securities become errors, not auto-created.
export type CsvPreviewRow = {
  row: number;
  raw: Record<string, string>;
  errors: string[];
  resolved?: {
    clientId: string;
    securityId: string;
    grossAmount: string;
    netAmount: string;
  };
};

export async function previewCsv(csvText: string): Promise<CsvPreviewRow[]> {
  const { organizationId } = await orgContext();
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  const clients = await prisma.client.findMany({
    where: { organizationId },
    select: { id: true, name: true },
  });
  const securities = await prisma.security.findMany({
    select: { id: true, ticker: true, assetClass: true },
  });
  const clientByName = new Map(clients.map((c) => [c.name.toLowerCase(), c.id]));
  const securityByKey = new Map(
    securities.map((s) => [`${s.ticker.toUpperCase()}|${s.assetClass}`, s.id]),
  );

  return parsed.data.map((raw, i) => {
    const row: CsvPreviewRow = { row: i + 2, raw, errors: [] };
    const check = csvTradeRowSchema.safeParse(raw);
    if (!check.success) {
      row.errors.push(
        ...check.error.issues.map((iss) => `${iss.path.join(".")}: ${iss.message}`),
      );
      return row;
    }
    const v = check.data;
    const clientId = clientByName.get(v.clientName.trim().toLowerCase());
    if (!clientId) row.errors.push(`Unknown client: "${v.clientName}"`);

    const assetClassCheck = assetClassEnum.safeParse(v.assetClass.trim().toLowerCase());
    if (!assetClassCheck.success) {
      row.errors.push(`Invalid asset class: "${v.assetClass}"`);
      return row;
    }
    const securityId = securityByKey.get(
      `${v.ticker.trim().toUpperCase()}|${assetClassCheck.data}`,
    );
    if (!securityId) {
      row.errors.push(`Unknown security: "${v.ticker}" (${assetClassCheck.data})`);
    }

    const domain = tradeSchema.safeParse({
      tradeDate: v.tradeDate,
      settlementDate: v.settlementDate,
      side: v.side,
      quantity: v.quantity,
      price: v.price,
      commission: v.commission,
      fees: v.fees,
      tax: v.tax,
      currency: v.currency,
      status: v.status,
      externalRef: v.externalRef,
      clientId: clientId ?? "x",
      securityId: securityId ?? "x",
    });
    if (!domain.success) {
      row.errors.push(
        ...domain.error.issues.map((iss) => `${iss.path.join(".")}: ${iss.message}`),
      );
      return row;
    }
    if (clientId && securityId) {
      const amts = computeTradeAmounts(domain.data);
      row.resolved = {
        clientId,
        securityId,
        grossAmount: amts.grossAmount,
        netAmount: amts.netAmount,
      };
    }
    return row;
  });
}

export async function commitCsv(csvText: string): Promise<{ imported: number; error?: string }> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { imported: 0, error: "Viewers cannot import trades." };

  const preview = await previewCsv(csvText);
  const bad = preview.filter((p) => p.errors.length > 0);
  if (bad.length > 0) {
    return { imported: 0, error: `${bad.length} row(s) have errors. Fix them and re-upload.` };
  }

  const parsedRows = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  }).data;

  const creations = preview.map((p, i) => {
    const raw = parsedRows[i];
    const v = csvTradeRowSchema.parse(raw);
    return {
      organizationId,
      tradeDate: new Date(v.tradeDate),
      settlementDate: v.settlementDate ? new Date(v.settlementDate) : null,
      side: v.side as "buy" | "sell",
      quantity: v.quantity,
      price: v.price,
      grossAmount: p.resolved!.grossAmount,
      commission: v.commission,
      fees: v.fees,
      tax: v.tax,
      netAmount: p.resolved!.netAmount,
      currency: v.currency.toUpperCase(),
      status: v.status as "pending" | "settled" | "cancelled",
      externalRef: v.externalRef || null,
      clientId: p.resolved!.clientId,
      securityId: p.resolved!.securityId,
      brokerId: userId,
    };
  });

  const result = await prisma.$transaction(async (tx) => {
    const created = await Promise.all(
      creations.map((data) => tx.trade.create({ data })),
    );
    for (const t of created) {
      await tx.auditLog.create({
        data: {
          organizationId,
          userId,
          entity: "Trade",
          entityId: t.id,
          action: "create",
          after: JSON.parse(JSON.stringify(t)),
        },
      });
    }
    return created.length;
  });

  revalidatePath("/trades");
  return { imported: result };
}
