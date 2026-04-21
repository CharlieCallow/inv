"use client";

import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import Link from "next/link";
import { useActionState } from "react";

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

type InitialValues = {
  ticker?: string;
  name?: string;
  assetClass?: string;
  currency?: string;
  isin?: string | null;
  cusip?: string | null;
};

const ASSET_CLASSES = ["equity", "bond", "option", "future", "fx", "other"] as const;

export function SecurityForm({
  action,
  initialValues,
  submitLabel,
  cancelHref,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  initialValues?: InitialValues;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const err = (f: keyof InitialValues) => state.fieldErrors?.[f as string]?.[0];
  const v = initialValues ?? {};

  return (
    <form action={formAction} className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Field label="Ticker" error={err("ticker")} required>
        <Input name="ticker" defaultValue={v.ticker ?? ""} required />
      </Field>
      <Field label="Asset class" error={err("assetClass")} required>
        <Select name="assetClass" defaultValue={v.assetClass ?? "equity"} required>
          {ASSET_CLASSES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>
      <div className="md:col-span-2">
        <Field label="Name" error={err("name")} required>
          <Input name="name" defaultValue={v.name ?? ""} required />
        </Field>
      </div>
      <Field label="Currency" error={err("currency")}>
        <Input name="currency" defaultValue={v.currency ?? "USD"} maxLength={3} />
      </Field>
      <div />
      <Field label="ISIN" error={err("isin")}>
        <Input name="isin" defaultValue={v.isin ?? ""} />
      </Field>
      <Field label="CUSIP" error={err("cusip")}>
        <Input name="cusip" defaultValue={v.cusip ?? ""} />
      </Field>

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
