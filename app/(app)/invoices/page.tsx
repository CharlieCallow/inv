import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatMoney } from "@/lib/money";
import { listInvoices } from "@/server/actions/invoices";
import Link from "next/link";

const STATUSES = ["draft", "issued", "paid", "partially_paid", "overdue", "void"] as const;

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: (typeof STATUSES)[number] }>;
}) {
  const { status } = await searchParams;
  const invoices = await listInvoices({ status });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Invoices</h1>
          <p className="text-sm text-muted-foreground">
            {invoices.length} {invoices.length === 1 ? "invoice" : "invoices"}
          </p>
        </div>
        <Link href="/invoices/new">
          <Button>New invoice</Button>
        </Link>
      </div>
      <form className="flex items-end gap-2" action="/invoices" method="get">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Status</label>
          <Select name="status" defaultValue={status ?? ""}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <Button variant="outline" type="submit">
          Apply
        </Button>
      </form>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <THead>
            <TR>
              <TH>Number</TH>
              <TH>Client</TH>
              <TH>Issued</TH>
              <TH>Due</TH>
              <TH className="text-right">Total</TH>
              <TH className="text-right">Paid</TH>
              <TH className="text-right">Balance</TH>
              <TH>Status</TH>
            </TR>
          </THead>
          <TBody>
            {invoices.length === 0 ? (
              <TR>
                <TD colSpan={8} className="py-12 text-center text-muted-foreground">
                  No invoices yet.
                </TD>
              </TR>
            ) : (
              invoices.map((i) => {
                const total = Number(i.total.toString());
                const balance = total - i.paid;
                return (
                  <TR key={i.id}>
                    <TD className="font-medium">
                      <Link href={`/invoices/${i.id}`} className="hover:underline">
                        {i.invoiceNumber}
                      </Link>
                    </TD>
                    <TD>{i.client.name}</TD>
                    <TD>{i.issueDate.toISOString().slice(0, 10)}</TD>
                    <TD>{i.dueDate.toISOString().slice(0, 10)}</TD>
                    <TD className="text-right">{formatMoney(total, i.currency)}</TD>
                    <TD className="text-right">{formatMoney(i.paid, i.currency)}</TD>
                    <TD className="text-right">{formatMoney(balance, i.currency)}</TD>
                    <TD>
                      <Badge tone={statusTone(i.status)}>{i.status}</Badge>
                    </TD>
                  </TR>
                );
              })
            )}
          </TBody>
        </Table>
      </div>
    </div>
  );
}
