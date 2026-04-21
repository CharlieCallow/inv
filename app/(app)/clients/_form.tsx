"use client";

import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import Link from "next/link";
import { useActionState } from "react";

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

type InitialValues = {
  name?: string;
  contactName?: string | null;
  contactEmail?: string | null;
  phone?: string | null;
  taxId?: string | null;
  defaultCurrency?: string;
  defaultTaxRate?: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  country?: string | null;
  notes?: string | null;
};

export function ClientForm({
  action,
  initialValues,
  submitLabel,
  cancelHref,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initialValues?: InitialValues;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const err = (field: keyof InitialValues) => state.fieldErrors?.[field as string]?.[0];
  const v = initialValues ?? {};

  return (
    <form action={formAction} className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Field label="Name" error={err("name")} required>
        <Input name="name" defaultValue={v.name ?? ""} required />
      </Field>
      <Field label="Default currency" error={err("defaultCurrency")}>
        <Input name="defaultCurrency" defaultValue={v.defaultCurrency ?? "USD"} maxLength={3} />
      </Field>
      <Field label="Contact name" error={err("contactName")}>
        <Input name="contactName" defaultValue={v.contactName ?? ""} />
      </Field>
      <Field label="Contact email" error={err("contactEmail")}>
        <Input name="contactEmail" type="email" defaultValue={v.contactEmail ?? ""} />
      </Field>
      <Field label="Phone" error={err("phone")}>
        <Input name="phone" defaultValue={v.phone ?? ""} />
      </Field>
      <Field label="Tax ID" error={err("taxId")}>
        <Input name="taxId" defaultValue={v.taxId ?? ""} />
      </Field>
      <Field label="Default tax rate (e.g. 0.08)" error={err("defaultTaxRate")}>
        <Input
          name="defaultTaxRate"
          defaultValue={v.defaultTaxRate ?? "0"}
          inputMode="decimal"
        />
      </Field>
      <div />

      <div className="md:col-span-2 mt-2 text-sm font-medium">Billing address</div>
      <Field label="Address line 1" error={err("addressLine1")}>
        <Input name="addressLine1" defaultValue={v.addressLine1 ?? ""} />
      </Field>
      <Field label="Address line 2" error={err("addressLine2")}>
        <Input name="addressLine2" defaultValue={v.addressLine2 ?? ""} />
      </Field>
      <Field label="City" error={err("city")}>
        <Input name="city" defaultValue={v.city ?? ""} />
      </Field>
      <Field label="Region / State" error={err("region")}>
        <Input name="region" defaultValue={v.region ?? ""} />
      </Field>
      <Field label="Postal code" error={err("postalCode")}>
        <Input name="postalCode" defaultValue={v.postalCode ?? ""} />
      </Field>
      <Field label="Country" error={err("country")}>
        <Input name="country" defaultValue={v.country ?? ""} />
      </Field>

      <div className="md:col-span-2">
        <Field label="Notes" error={err("notes")}>
          <Textarea name="notes" defaultValue={v.notes ?? ""} rows={3} />
        </Field>
      </div>

      {state.error ? (
        <p className="md:col-span-2 text-sm text-destructive">{state.error}</p>
      ) : null}

      <div className="md:col-span-2 flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        <Link href={cancelHref}>
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </Link>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </div>
  );
}
