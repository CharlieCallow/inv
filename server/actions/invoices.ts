"use server";

import { audit } from "@/lib/audit";
import { allocateInvoiceNumber, computeInvoicePersistence, refreshInvoiceStatus } from "@/lib/invoices";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { invoiceDraftSchema, paymentSchema } from "@/server/validators/invoice";
import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

// Reads a JSON-encoded invoice draft from a hidden input. The client-side form
// builds an array of line items, then serializes them into `payload` before
// submit — this keeps the server-action shape trivial.
function parseDraft(formData: FormData) {
  const payload = formData.get("payload");
  if (typeof payload !== "string") return null;
  try {
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

export async function createInvoiceAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot create invoices." };

  const payload = parseDraft(formData);
  if (!payload) return { error: "Missing or invalid payload." };
  const parsed = invoiceDraftSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }
  const d = parsed.data;
  const issueAsDraft = formData.get("issue") !== "1";

  const client = await prisma.client.findFirst({ where: { id: d.clientId, organizationId } });
  if (!client) return { error: "Client not found." };

  if (d.lineItems.some((li) => li.tradeId)) {
    const tradeIds = d.lineItems.map((li) => li.tradeId).filter((x): x is string => !!x);
    const trades = await prisma.trade.findMany({
      where: { id: { in: tradeIds }, organizationId },
      include: { lineItems: true },
    });
    if (trades.length !== tradeIds.length) return { error: "Some trades could not be found." };
    const alreadyBilled = trades.filter((t) => t.lineItems.length > 0);
    if (alreadyBilled.length) {
      return {
        error: `Already invoiced: ${alreadyBilled.map((t) => t.id).join(", ")}`,
      };
    }
  }

  const totals = computeInvoicePersistence(d.lineItems);

  const invoice = await prisma.$transaction(async (tx) => {
    const number = await allocateInvoiceNumber(tx);
    return tx.invoice.create({
      data: {
        organizationId,
        invoiceNumber: number,
        issueDate: d.issueDate,
        dueDate: d.dueDate,
        clientId: d.clientId,
        currency: d.currency,
        subtotal: totals.subtotal,
        tax: totals.tax,
        total: totals.total,
        status: issueAsDraft ? "draft" : "issued",
        notes: d.notes && d.notes !== "" ? d.notes : null,
        lineItems: { create: totals.lineItems },
      },
      include: { lineItems: true },
    });
  });

  await audit({
    organizationId,
    userId,
    entity: "Invoice",
    entityId: invoice.id,
    action: "create",
    after: invoice,
  });
  revalidatePath("/invoices");
  redirect(`/invoices/${invoice.id}`);
}

export async function updateInvoiceAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot update invoices." };

  const before = await prisma.invoice.findFirst({
    where: { id, organizationId },
    include: { lineItems: true },
  });
  if (!before) return { error: "Invoice not found." };
  if (before.status !== "draft") return { error: "Only draft invoices can be edited." };

  const payload = parseDraft(formData);
  if (!payload) return { error: "Missing or invalid payload." };
  const parsed = invoiceDraftSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }
  const d = parsed.data;
  const issue = formData.get("issue") === "1";
  const totals = computeInvoicePersistence(d.lineItems);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.invoiceLineItem.deleteMany({ where: { invoiceId: id } });
    return tx.invoice.update({
      where: { id },
      data: {
        clientId: d.clientId,
        issueDate: d.issueDate,
        dueDate: d.dueDate,
        currency: d.currency,
        notes: d.notes && d.notes !== "" ? d.notes : null,
        subtotal: totals.subtotal,
        tax: totals.tax,
        total: totals.total,
        status: issue ? "issued" : "draft",
        lineItems: { create: totals.lineItems },
      },
      include: { lineItems: true },
    });
  });

  await audit({
    organizationId,
    userId,
    entity: "Invoice",
    entityId: id,
    action: "update",
    before,
    after: updated,
  });
  revalidatePath("/invoices");
  revalidatePath(`/invoices/${id}`);
  redirect(`/invoices/${id}`);
}

export async function issueInvoiceAction(id: string) {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") throw new Error("Forbidden");
  const inv = await prisma.invoice.findFirst({ where: { id, organizationId } });
  if (!inv) throw new Error("Not found");
  if (inv.status !== "draft") throw new Error("Only draft invoices can be issued.");
  const updated = await prisma.invoice.update({
    where: { id },
    data: { status: "issued" },
  });
  await audit({
    organizationId,
    userId,
    entity: "Invoice",
    entityId: id,
    action: "update",
    before: inv,
    after: updated,
  });
  revalidatePath(`/invoices/${id}`);
  revalidatePath("/invoices");
}

export async function voidInvoiceAction(id: string) {
  const { organizationId, userId, role } = await orgContext();
  if (role !== "admin") throw new Error("Only admins can void invoices.");
  const inv = await prisma.invoice.findFirst({ where: { id, organizationId } });
  if (!inv) throw new Error("Not found");
  const updated = await prisma.invoice.update({ where: { id }, data: { status: "void" } });
  await audit({
    organizationId,
    userId,
    entity: "Invoice",
    entityId: id,
    action: "update",
    before: inv,
    after: updated,
  });
  revalidatePath(`/invoices/${id}`);
  revalidatePath("/invoices");
}

export async function recordPaymentAction(
  invoiceId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot record payments." };

  const inv = await prisma.invoice.findFirst({
    where: { id: invoiceId, organizationId },
  });
  if (!inv) return { error: "Invoice not found." };
  if (inv.status === "draft" || inv.status === "void") {
    return { error: "Cannot record a payment on a draft or voided invoice." };
  }

  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = v;
  const parsed = paymentSchema.safeParse(obj);
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const created = await prisma.payment.create({
    data: {
      invoiceId,
      amount: d.amount,
      paymentDate: d.paymentDate,
      method: d.method,
      reference: d.reference && d.reference !== "" ? d.reference : null,
    },
  });
  await audit({
    organizationId,
    userId,
    entity: "Payment",
    entityId: created.id,
    action: "create",
    after: created,
  });
  await refreshInvoiceStatus(invoiceId);
  revalidatePath(`/invoices/${invoiceId}`);
  return {};
}

export async function listInvoices(filter?: {
  status?: "draft" | "issued" | "paid" | "partially_paid" | "overdue" | "void";
  clientId?: string;
}) {
  const { organizationId } = await orgContext();
  const where: Prisma.InvoiceWhereInput = { organizationId };
  if (filter?.status) where.status = filter.status;
  if (filter?.clientId) where.clientId = filter.clientId;

  const invoices = await prisma.invoice.findMany({
    where,
    orderBy: { issueDate: "desc" },
    include: {
      client: { select: { name: true } },
      payments: { select: { amount: true } },
    },
  });
  return invoices.map((i) => {
    const paid = i.payments.reduce(
      (acc, p) => acc + Number(p.amount.toString()),
      0,
    );
    return { ...i, paid };
  });
}

export async function getInvoice(id: string) {
  const { organizationId } = await orgContext();
  return prisma.invoice.findFirst({
    where: { id, organizationId },
    include: {
      client: true,
      lineItems: {
        orderBy: { sortOrder: "asc" },
        include: { trade: { include: { security: true } } },
      },
      payments: { orderBy: { paymentDate: "desc" } },
    },
  });
}
