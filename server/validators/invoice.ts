import { z } from "zod";
import { currencyCode, dateString, decimalString, nonNegativeDecimalString, positiveDecimalString } from "./common";

export const invoiceStatusEnum = z.enum([
  "draft",
  "issued",
  "paid",
  "partially_paid",
  "overdue",
  "void",
]);

export const paymentMethodEnum = z.enum(["wire", "ach", "cheque", "other"]);

export const lineItemDraftSchema = z.object({
  tradeId: z.string().optional().nullable(),
  description: z.string().trim().min(1).max(500),
  quantity: decimalString,
  unitAmount: decimalString,
  taxRate: nonNegativeDecimalString.default("0"),
});

export const invoiceDraftSchema = z.object({
  clientId: z.string().min(1, "Client is required"),
  issueDate: dateString,
  dueDate: dateString,
  currency: currencyCode.default("USD"),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  lineItems: z.array(lineItemDraftSchema).min(1, "At least one line item is required"),
});

export const paymentSchema = z.object({
  amount: positiveDecimalString,
  paymentDate: dateString,
  method: paymentMethodEnum,
  reference: z.string().trim().max(200).optional().or(z.literal("")),
});

export type InvoiceDraft = z.infer<typeof invoiceDraftSchema>;
