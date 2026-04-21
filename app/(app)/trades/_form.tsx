"use client";

import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

type Option = { id: string; label: string };

type InitialValues = {
  tradeDate?: string;
  settlementDate?: string;
  side?: string;
  quantity?: string;
  price?: string;
  commission?: string;
  fees?: string;
  tax?: string;
  currency?: string;
  status?: string;
  externalRef?: string | null;
  clientId?: string;
  securityId?: string;
};

export function TradeForm({
  action,
  clients,
  securities,
  initialValues,
  submitLabel,
  cancelHref,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  clients: Option[];
  securities: Option[];
  initialValues?: InitialValues;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const err = (f: keyof InitialValues) => state.fieldErrors?.[f as string]?.[0];
  const v = initialValues ?? {};

  const [qty, setQty] = useState(v.quantity ?? "");
  const [price, setPrice] = useState(v.price ?? "");
  const [commission, setCommission] = useState(v.commission ?? "0");
  const [fees, setFees] = useState(v.fees ?? "0");
  const [tax, setTax] = useState(v.tax ?? "0");
  const [side, setSide] = useState(v.side ?? "buy");

  const preview = useMemo(() => {
    const q = Number(qty), p = Number(price);
    const c = Number(commission), f = Number(fees), t = Number(tax);
    if (!Number.isFinite(q) || !Number.isFinite(p)) return null;
    const gross = q * p;
    const costs = (c || 0) + (f || 0) + (t || 0);
    const net = side === "buy" ? gross + costs : gross - costs;
    return { gross: gross.toFixed(2), net: net.toFixed(2) };
  }, [qty, price, commission, fees, tax, side]);

  return (
    <form action={formAction} className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Field label="Client" error={err("clientId")} required>
        <Select name="clientId" defaultValue={v.clientId ?? ""} required>
          <option value="" disabled>
            Select client…
          </option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Security" error={err("securityId")} required>
        <Select name="securityId" defaultValue={v.securityId ?? ""} required>
          <option value="" disabled>
            Select security…
          </option>
          {securities.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Trade date" error={err("tradeDate")} required>
        <Input name="tradeDate" type="date" defaultValue={v.tradeDate ?? ""} required />
      </Field>
      <Field label="Settlement date" error={err("settlementDate")}>
        <Input name="settlementDate" type="date" defaultValue={v.settlementDate ?? ""} />
      </Field>
      <Field label="Side" error={err("side")} required>
        <Select name="side" value={side} onChange={(e) => setSide(e.target.value)} required>
          <option value="buy">Buy</option>
          <option value="sell">Sell</option>
        </Select>
      </Field>
      <Field label="Status" error={err("status")}>
        <Select name="status" defaultValue={v.status ?? "pending"}>
          <option value="pending">Pending</option>
          <option value="settled">Settled</option>
          <option value="cancelled">Cancelled</option>
        </Select>
      </Field>
      <Field label="Quantity" error={err("quantity")} required>
        <Input
          name="quantity"
          inputMode="decimal"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          required
        />
      </Field>
      <Field label="Price" error={err("price")} required>
        <Input
          name="price"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
      </Field>
      <Field label="Commission" error={err("commission")}>
        <Input
          name="commission"
          inputMode="decimal"
          value={commission}
          onChange={(e) => setCommission(e.target.value)}
        />
      </Field>
      <Field label="Fees" error={err("fees")}>
        <Input name="fees" inputMode="decimal" value={fees} onChange={(e) => setFees(e.target.value)} />
      </Field>
      <Field label="Tax" error={err("tax")}>
        <Input name="tax" inputMode="decimal" value={tax} onChange={(e) => setTax(e.target.value)} />
      </Field>
      <Field label="Currency" error={err("currency")}>
        <Input name="currency" defaultValue={v.currency ?? "USD"} maxLength={3} />
      </Field>
      <div className="md:col-span-2">
        <Field label="External reference" error={err("externalRef")}>
          <Input name="externalRef" defaultValue={v.externalRef ?? ""} />
        </Field>
      </div>

      {preview ? (
        <div className="md:col-span-2 rounded-md bg-muted/50 p-3 text-sm">
          Gross: <span className="font-medium">{preview.gross}</span> · Net:{" "}
          <span className="font-medium">{preview.net}</span>
        </div>
      ) : null}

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
