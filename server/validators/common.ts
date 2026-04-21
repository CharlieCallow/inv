import { z } from "zod";

// Coerces form inputs (which arrive as strings) into numeric-string Decimals.
// Rejects anything that isn't a valid decimal number.
export const decimalString = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === "number" ? v.toString() : v.trim()))
  .refine((v) => /^-?\d+(\.\d+)?$/.test(v), { message: "Must be a decimal number" });

export const positiveDecimalString = decimalString.refine(
  (v) => Number.parseFloat(v) > 0,
  { message: "Must be greater than zero" },
);

export const nonNegativeDecimalString = decimalString.refine(
  (v) => Number.parseFloat(v) >= 0,
  { message: "Cannot be negative" },
);

export const currencyCode = z
  .string()
  .trim()
  .toUpperCase()
  .length(3, "Currency must be a 3-letter code");

export const dateString = z
  .string()
  .min(1)
  .transform((v) => new Date(v))
  .refine((d) => !Number.isNaN(d.getTime()), { message: "Invalid date" });
