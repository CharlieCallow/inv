import { Prisma } from "@prisma/client";
import Decimal from "decimal.js";

// Single source of truth for currency math.
// Rule: accept string | number | Prisma.Decimal | Decimal; compute in Decimal;
// return Prisma.Decimal for DB writes and `string` for display-safe serialization.
// Never introduce a JS number into a calculation.

export type MoneyInput = string | number | Prisma.Decimal | Decimal;

export function d(value: MoneyInput): Decimal {
  if (value instanceof Decimal) return value;
  if (typeof value === "string" || typeof value === "number") return new Decimal(value);
  return new Decimal(value.toString());
}

export function toPrismaDecimal(value: MoneyInput): Prisma.Decimal {
  return new Prisma.Decimal(d(value).toFixed(4));
}

// Bank-rounded (half-even) to 2 dp — typical for currency display/invoicing.
export function round2(value: MoneyInput): Decimal {
  return d(value).toDecimalPlaces(2, Decimal.ROUND_HALF_EVEN);
}

export function add(a: MoneyInput, b: MoneyInput): Decimal {
  return d(a).plus(d(b));
}

export function sub(a: MoneyInput, b: MoneyInput): Decimal {
  return d(a).minus(d(b));
}

export function mul(a: MoneyInput, b: MoneyInput): Decimal {
  return d(a).times(d(b));
}

export function div(a: MoneyInput, b: MoneyInput): Decimal {
  return d(a).div(d(b));
}

export function sum(values: MoneyInput[]): Decimal {
  return values.reduce<Decimal>((acc, v) => acc.plus(d(v)), new Decimal(0));
}

export function eq(a: MoneyInput, b: MoneyInput): boolean {
  return d(a).eq(d(b));
}

export function gt(a: MoneyInput, b: MoneyInput): boolean {
  return d(a).gt(d(b));
}

export function gte(a: MoneyInput, b: MoneyInput): boolean {
  return d(a).gte(d(b));
}

export function isZero(a: MoneyInput): boolean {
  return d(a).isZero();
}

export function isNegative(a: MoneyInput): boolean {
  return d(a).isNegative();
}

// Computes line total: round2((qty * unit) + round2(qty * unit * taxRate))
// Tax is rounded per line so that `subtotal + tax = total` exactly at the invoice level.
export function computeLineItem(input: {
  quantity: MoneyInput;
  unitAmount: MoneyInput;
  taxRate: MoneyInput;
}): { subtotal: Decimal; tax: Decimal; total: Decimal } {
  const gross = mul(input.quantity, input.unitAmount);
  const subtotal = round2(gross);
  const tax = round2(mul(gross, input.taxRate));
  const total = add(subtotal, tax);
  return { subtotal, tax, total };
}

export function computeInvoiceTotals(
  lines: Array<{ quantity: MoneyInput; unitAmount: MoneyInput; taxRate: MoneyInput }>,
): { subtotal: Decimal; tax: Decimal; total: Decimal } {
  const computed = lines.map(computeLineItem);
  const subtotal = sum(computed.map((c) => c.subtotal));
  const tax = sum(computed.map((c) => c.tax));
  const total = add(subtotal, tax);
  return { subtotal, tax, total };
}

// Derive invoice status from paid amount and due date.
// Pure — no DB access. Pass in what the caller already has.
export function deriveInvoiceStatus(input: {
  currentStatus: "draft" | "issued" | "paid" | "partially_paid" | "overdue" | "void";
  total: MoneyInput;
  paid: MoneyInput;
  dueDate: Date;
  now?: Date;
}): "draft" | "issued" | "paid" | "partially_paid" | "overdue" | "void" {
  if (input.currentStatus === "draft" || input.currentStatus === "void") {
    return input.currentStatus;
  }
  const now = input.now ?? new Date();
  const paid = d(input.paid);
  const total = d(input.total);
  if (paid.gte(total) && total.gt(0)) return "paid";
  if (paid.gt(0)) return "partially_paid";
  if (now > input.dueDate) return "overdue";
  return "issued";
}

// Intl.NumberFormat edge — UI only.
export function formatMoney(value: MoneyInput, currency = "USD", locale = "en-US"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(Number(d(value).toFixed(2)));
}
