import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatMoney, sub, sum } from "@/lib/money";
import { getInvoice, issueInvoiceAction, voidInvoiceAction } from "@/server/actions/invoices";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RecordPayment } from "./_record-payment";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const inv = await getInvoice(id);
  if (!inv) notFound();

  const paid = sum(inv.payments.map((p) => p.amount.toString()));
  const balance = sub(inv.total.toString(), paid);

  async function issue() {
    "use server";
    await issueInvoiceAction(id);
    redirect(`/invoices/${id}`);
  }
  async function voidIt() {
    "use server";
    await voidInvoiceAction(id);
    redirect(`/invoices/${id}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{inv.invoiceNumber}</h1>
          <p className="text-sm text-muted-foreground">
            {inv.client.name} · Issued {inv.issueDate.toISOString().slice(0, 10)} · Due{" "}
            {inv.dueDate.toISOString().slice(0, 10)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={statusTone(inv.status)}>{inv.status}</Badge>
          <a href={`/invoices/${inv.id}/pdf`} target="_blank" rel="noreferrer">
            <Button variant="outline">PDF</Button>
          </a>
          {inv.status === "draft" ? (
            <>
              <Link href={`/invoices/${inv.id}/edit`}>
                <Button variant="outline">Edit</Button>
              </Link>
              <form action={issue}>
                <Button type="submit">Issue</Button>
              </form>
            </>
          ) : null}
          {inv.status !== "void" && inv.status !== "paid" ? (
            <form action={voidIt}>
              <Button type="submit" variant="ghost">
                Void
              </Button>
            </form>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Line items</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Description</TH>
                <TH className="text-right">Qty</TH>
                <TH className="text-right">Unit</TH>
                <TH className="text-right">Tax</TH>
                <TH className="text-right">Total</TH>
              </TR>
            </THead>
            <TBody>
              {inv.lineItems.map((li) => (
                <TR key={li.id}>
                  <TD>
                    {li.description}
                    {li.trade ? (
                      <div className="text-xs text-muted-foreground">
                        Trade · {li.trade.security.ticker} ·{" "}
                        {li.trade.tradeDate.toISOString().slice(0, 10)}
                      </div>
                    ) : null}
                  </TD>
                  <TD className="text-right">{li.quantity.toString()}</TD>
                  <TD className="text-right">
                    {formatMoney(li.unitAmount.toString(), inv.currency)}
                  </TD>
                  <TD className="text-right">{formatMoney(li.tax.toString(), inv.currency)}</TD>
                  <TD className="text-right">
                    {formatMoney(li.total.toString(), inv.currency)}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Totals</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <Row label="Subtotal" value={formatMoney(inv.subtotal.toString(), inv.currency)} />
            <Row label="Tax" value={formatMoney(inv.tax.toString(), inv.currency)} />
            <Row
              label="Total"
              value={formatMoney(inv.total.toString(), inv.currency)}
              emphasis
            />
            <Row label="Paid" value={formatMoney(paid.toString(), inv.currency)} muted />
            <Row label="Balance" value={formatMoney(balance.toString(), inv.currency)} emphasis />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payments</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {inv.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
            ) : (
              inv.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">
                      {formatMoney(p.amount.toString(), inv.currency)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {p.paymentDate.toISOString().slice(0, 10)} · {p.method}
                      {p.reference ? ` · ${p.reference}` : ""}
                    </div>
                  </div>
                </div>
              ))
            )}
            {inv.status !== "draft" && inv.status !== "void" ? (
              <RecordPayment invoiceId={inv.id} />
            ) : null}
          </CardContent>
        </Card>
      </div>

      {inv.notes ? (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-wrap text-sm">{inv.notes}</CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function Row({
  label,
  value,
  emphasis,
  muted,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between ${emphasis ? "font-semibold" : ""} ${
        muted ? "text-muted-foreground" : ""
      }`}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
