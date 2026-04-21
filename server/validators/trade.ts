import { z } from "zod";
import {
  currencyCode,
  dateString,
  nonNegativeDecimalString,
  positiveDecimalString,
} from "./common";

export const tradeSideEnum = z.enum(["buy", "sell"]);
export const tradeStatusEnum = z.enum(["pending", "settled", "cancelled"]);

export const tradeSchema = z.object({
  tradeDate: dateString,
  settlementDate: z
    .union([dateString, z.literal("")])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  side: tradeSideEnum,
  quantity: positiveDecimalString,
  price: positiveDecimalString,
  commission: nonNegativeDecimalString.default("0"),
  fees: nonNegativeDecimalString.default("0"),
  tax: nonNegativeDecimalString.default("0"),
  currency: currencyCode.default("USD"),
  status: tradeStatusEnum.default("pending"),
  externalRef: z.string().trim().max(80).optional().or(z.literal("")),
  clientId: z.string().min(1, "Client is required"),
  securityId: z.string().min(1, "Security is required"),
});

export type TradeInput = z.infer<typeof tradeSchema>;

// Row-wise CSV schema. Accepts friendly column names; maps to ids later.
export const csvTradeRowSchema = z.object({
  tradeDate: z.string().min(1),
  settlementDate: z.string().optional().default(""),
  side: z.string().transform((v) => v.trim().toLowerCase()),
  quantity: z.string().min(1),
  price: z.string().min(1),
  commission: z.string().optional().default("0"),
  fees: z.string().optional().default("0"),
  tax: z.string().optional().default("0"),
  currency: z.string().optional().default("USD"),
  status: z.string().optional().default("pending"),
  externalRef: z.string().optional().default(""),
  clientName: z.string().min(1),
  ticker: z.string().min(1),
  assetClass: z.string().optional().default("equity"),
});

export type CsvTradeRow = z.infer<typeof csvTradeRowSchema>;
