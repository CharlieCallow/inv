"use client";

import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { commitCsv, previewCsv, type CsvPreviewRow } from "@/server/actions/trades";
import { useState } from "react";

export function CsvImporter() {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<CsvPreviewRow[] | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    setText(content);
    setPreview(null);
    setResult(null);
  }

  async function doPreview() {
    if (!text.trim()) return;
    setPending(true);
    try {
      setPreview(await previewCsv(text));
      setResult(null);
    } finally {
      setPending(false);
    }
  }

  async function doCommit() {
    if (!text.trim()) return;
    setPending(true);
    try {
      const { imported, error } = await commitCsv(text);
      setResult(error ?? `Imported ${imported} trade(s).`);
      if (!error) {
        setText("");
        setPreview(null);
      }
    } finally {
      setPending(false);
    }
  }

  const badCount = preview?.filter((p) => p.errors.length > 0).length ?? 0;
  const goodCount = preview ? preview.length - badCount : 0;
  const canCommit = preview !== null && badCount === 0 && goodCount > 0;

  return (
    <div className="flex flex-col gap-4">
      <input type="file" accept=".csv,text/csv" onChange={onFile} />
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={doPreview} disabled={pending || !text}>
          {pending ? "Working…" : "Preview"}
        </Button>
        <Button type="button" onClick={doCommit} disabled={pending || !canCommit}>
          Import {goodCount > 0 ? `(${goodCount})` : ""}
        </Button>
      </div>
      {result ? <div className="text-sm">{result}</div> : null}
      {preview ? (
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <THead>
              <TR>
                <TH>Row</TH>
                <TH>Client</TH>
                <TH>Ticker</TH>
                <TH>Date</TH>
                <TH>Side</TH>
                <TH className="text-right">Qty</TH>
                <TH className="text-right">Price</TH>
                <TH>Errors</TH>
              </TR>
            </THead>
            <TBody>
              {preview.map((p) => (
                <TR key={p.row} className={p.errors.length ? "bg-destructive/5" : ""}>
                  <TD>{p.row}</TD>
                  <TD>{p.raw.clientName}</TD>
                  <TD>{p.raw.ticker}</TD>
                  <TD>{p.raw.tradeDate}</TD>
                  <TD>{p.raw.side}</TD>
                  <TD className="text-right">{p.raw.quantity}</TD>
                  <TD className="text-right">{p.raw.price}</TD>
                  <TD className="text-xs text-destructive">
                    {p.errors.length ? p.errors.join(", ") : "✓"}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      ) : null}
    </div>
  );
}
