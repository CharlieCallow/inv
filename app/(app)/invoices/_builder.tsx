"use client";

import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { useEffect, useMemo, useState, useTransition } from "react";

type ClientOpt = { id: string; name: string; currency: string; taxRate: string };

type Trade = {
  id: string;
  tradeDate: string;
  side: "buy" | "sell";
  ticker: string;
  quantity: string;
  price: string;
  netAmount: string;
  currency: string;
};

type Line = {
  key: string;
  tradeId: string | null;
  description: string;
  quantity: string;
  unitAmount: string;
  taxRate: string;
};

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

type InitialInvoice = {
  clientId: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  notes: string;
  lines: Line[];
  status: string;
};

const today = () => new Date().toISOString().slice(0, 10);
const addDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export function InvoiceBuilder({
  action,
  clients,
  initial,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  clients: ClientOpt[];
  initial?: InitialInvoice;
}) {
  const [clientId, setClientId] = useState(initial?.clientId ?? "");
  const [issueDate, setIssueDate] = useState(initial?.issueDate ?? today());
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? addDays(30));
  const [currency, setCurrency] = useState(initial?.currency ?? "USD");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [lines, setLines] = useState<Line[]>(initial?.lines ?? []);
  const [unbilled, setUnbilled] = useState<Trade[]>([]);
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();

  const client = clients.find((c) => c.id === clientId);
  const defaultTaxRate = client?.taxRate ?? "0";

  // Fetch unbilled trades when the client changes.
  useEffect(() => {
    if (!clientId) {
      setUnbilled([]);
      return;
    }
    setCurrency((cur) => client?.currency ?? cur);
    fetch(`/api/unbilled-trades?clientId=${encodeURIComponent(clientId)}`)
      .then((r) => r.json())
      .then((d) => setUnbilled(d.trades ?? []))
      .catch(() => setUnbilled([]));
  }, [clientId, client?.currency]);

  const totals = useMemo(() => {
    let subtotal = 0, tax = 0;
    for (const l of lines) {
      const q = Number(l.quantity), u = Number(l.unitAmount), r = Number(l.taxRate);
      if (!Number.isFinite(q) || !Number.isFinite(u)) continue;
      const s = round2(q * u);
      const t = round2(q * u * (Number.isFinite(r) ? r : 0));
      subtotal += s;
      tax += t;
    }
    return { subtotal: subtotal.toFixed(2), tax: tax.toFixed(2), total: (subtotal + tax).toFixed(2) };
  }, [lines]);

  function addTradeLine(t: Trade) {
    if (lines.some((l) => l.tradeId === t.id)) return;
    setLines((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        tradeId: t.id,
        description: `${t.side.toUpperCase()} ${t.quantity} ${t.ticker} @ ${t.price} (${t.tradeDate})`,
        quantity: "1",
        unitAmount: t.netAmount,
        taxRate: defaultTaxRate,
      },
    ]);
  }

  function addAllUnbilled() {
    unbilled.forEach(addTradeLine);
  }

  function addAdHocLine() {
    setLines((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        tradeId: null,
        description: "",
        quantity: "1",
        unitAmount: "0",
        taxRate: defaultTaxRate,
      },
    ]);
  }

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function removeLine(key: string) {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }

  async function submit(issue: boolean) {
    const fd = new FormData();
    fd.set("issue", issue ? "1" : "0");
    fd.set(
      "payload",
      JSON.stringify({
        clientId,
        issueDate,
        dueDate,
        currency,
        notes,
        lineItems: lines.map((l) => ({
          tradeId: l.tradeId,
          description: l.description,
          quantity: l.quantity,
          unitAmount: l.unitAmount,
          taxRate: l.taxRate,
        })),
      }),
    );
    startTransition(async () => {
      setState(await action({}, fd));
    });
  }

  const selectedTradeIds = new Set(lines.map((l) => l.tradeId).filter(Boolean));
  const editableDraft = !initial || initial.status === "draft";

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Client</Label>
          <Select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            disabled={!editableDraft}
          >
            <option value="" disabled>
              Select client…
            </option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Currency</Label>
          <Input value={currency} onChange={(e) => setCurrency(e.target.value)} maxLength={3} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Issue date</Label>
          <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Due date</Label>
          <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
      </div>

      {clientId && unbilled.length > 0 ? (
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">
              Unbilled trades ({unbilled.length})
            </div>
            <Button type="button" size="sm" variant="outline" onClick={addAllUnbilled}>
              Add all
            </Button>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {unbilled.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded bg-card px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-medium">{t.ticker}</span>{" "}
                  <span className="text-muted-foreground">
                    {t.side.toUpperCase()} {t.quantity} @ {t.price} · {t.tradeDate}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span>{formatMoney(t.netAmount, t.currency)}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant={selectedTradeIds.has(t.id) ? "ghost" : "outline"}
                    disabled={selectedTradeIds.has(t.id)}
                    onClick={() => addTradeLine(t)}
                  >
                    {selectedTradeIds.has(t.id) ? "Added" : "Add"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label>Line items</Label>
          <Button type="button" size="sm" variant="outline" onClick={addAdHocLine}>
            Add line
          </Button>
        </div>
        {lines.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No line items yet. Select a client above, then add trades or ad-hoc lines.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {lines.map((l) => (
              <div
                key={l.key}
                className="grid grid-cols-12 items-end gap-2 rounded-md border border-border p-3"
              >
                <div className="col-span-12 md:col-span-5">
                  <Label>Description</Label>
                  <Input
                    value={l.description}
                    onChange={(e) => updateLine(l.key, { description: e.target.value })}
                  />
                </div>
                <div className="col-span-3 md:col-span-1">
                  <Label>Qty</Label>
                  <Input
                    value={l.quantity}
                    inputMode="decimal"
                    onChange={(e) => updateLine(l.key, { quantity: e.target.value })}
                  />
                </div>
                <div className="col-span-4 md:col-span-2">
                  <Label>Unit</Label>
                  <Input
                    value={l.unitAmount}
                    inputMode="decimal"
                    onChange={(e) => updateLine(l.key, { unitAmount: e.target.value })}
                  />
                </div>
                <div className="col-span-3 md:col-span-2">
                  <Label>Tax rate</Label>
                  <Input
                    value={l.taxRate}
                    inputMode="decimal"
                    onChange={(e) => updateLine(l.key, { taxRate: e.target.value })}
                  />
                </div>
                <div className="col-span-2 md:col-span-2 flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => removeLine(l.key)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Notes</Label>
        <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <div className="flex items-end justify-between rounded-md bg-muted/50 p-4">
        <div className="text-sm text-muted-foreground">
          Subtotal {formatMoney(totals.subtotal, currency)} + Tax{" "}
          {formatMoney(totals.tax, currency)}
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground">Total</div>
          <div className="text-xl font-semibold">{formatMoney(totals.total, currency)}</div>
        </div>
      </div>

      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={pending || !clientId || lines.length === 0}
          onClick={() => submit(false)}
        >
          Save as draft
        </Button>
        <Button
          type="button"
          disabled={pending || !clientId || lines.length === 0}
          onClick={() => submit(true)}
        >
          Issue invoice
        </Button>
      </div>
    </div>
  );
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
