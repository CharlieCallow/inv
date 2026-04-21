import { z } from "zod";
import { currencyCode } from "./common";

export const assetClassEnum = z.enum(["equity", "bond", "option", "future", "fx", "other"]);

export const securitySchema = z.object({
  ticker: z.string().trim().min(1).max(20).toUpperCase(),
  name: z.string().trim().min(1).max(200),
  assetClass: assetClassEnum,
  currency: currencyCode.default("USD"),
  isin: z.string().trim().max(12).optional().or(z.literal("")),
  cusip: z.string().trim().max(9).optional().or(z.literal("")),
});

export type SecurityInput = z.infer<typeof securitySchema>;

export function normalizeSecurity(input: SecurityInput) {
  const blankToNull = (v: string | undefined) => (v && v.trim() !== "" ? v.trim() : null);
  return {
    ticker: input.ticker,
    name: input.name.trim(),
    assetClass: input.assetClass,
    currency: input.currency,
    isin: blankToNull(input.isin),
    cusip: blankToNull(input.cusip),
  };
}
