import { z } from "zod";
import { currencyCode, nonNegativeDecimalString } from "./common";

export const clientSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  contactName: z.string().trim().max(200).optional().or(z.literal("")),
  contactEmail: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  taxId: z.string().trim().max(80).optional().or(z.literal("")),
  defaultCurrency: currencyCode.default("USD"),
  defaultTaxRate: nonNegativeDecimalString.default("0"),
  addressLine1: z.string().trim().max(200).optional().or(z.literal("")),
  addressLine2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().max(120).optional().or(z.literal("")),
  region: z.string().trim().max(120).optional().or(z.literal("")),
  postalCode: z.string().trim().max(40).optional().or(z.literal("")),
  country: z.string().trim().max(80).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type ClientInput = z.infer<typeof clientSchema>;

// Strip empty strings -> null for optional fields on the way into Prisma.
export function normalizeClient(input: ClientInput) {
  const blankToNull = (v: string | undefined) => (v && v.trim() !== "" ? v.trim() : null);
  return {
    name: input.name.trim(),
    contactName: blankToNull(input.contactName),
    contactEmail: blankToNull(input.contactEmail),
    phone: blankToNull(input.phone),
    taxId: blankToNull(input.taxId),
    defaultCurrency: input.defaultCurrency,
    defaultTaxRate: input.defaultTaxRate,
    addressLine1: blankToNull(input.addressLine1),
    addressLine2: blankToNull(input.addressLine2),
    city: blankToNull(input.city),
    region: blankToNull(input.region),
    postalCode: blankToNull(input.postalCode),
    country: blankToNull(input.country),
    notes: blankToNull(input.notes),
  };
}
