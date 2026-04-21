"use client";

import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { recordPaymentAction } from "@/server/actions/invoices";
import { useActionState, useState } from "react";

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

export function RecordPayment({ invoiceId }: { invoiceId: string }) {
  const [open, setOpen] = useState(false);
  const action = recordPaymentAction.bind(null, invoiceId);
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        Record payment
      </Button>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2 rounded-md border border-border p-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <Label>Amount</Label>
          <Input name="amount" required inputMode="decimal" />
          {state.fieldErrors?.amount ? (
            <span className="text-xs text-destructive">{state.fieldErrors.amount[0]}</span>
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <Label>Date</Label>
          <Input
            name="paymentDate"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Method</Label>
          <Select name="method" defaultValue="wire">
            <option value="wire">Wire</option>
            <option value="ach">ACH</option>
            <option value="cheque">Cheque</option>
            <option value="other">Other</option>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label>Reference</Label>
          <Input name="reference" />
        </div>
      </div>
      {state.error ? <p className="text-xs text-destructive">{state.error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
