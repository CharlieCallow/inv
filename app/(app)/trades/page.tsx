import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatMoney } from "@/lib/money";
import { listTrades } from "@/server/actions/trades";
import Link from "next/link";

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: "pending" | "settled" | "cancelled"; unbilled?: string }>;
}) {
  const { status, unbilled } = await searchParams;
  const trades = await listTrades({
    status,
    unbilledOnly: unbilled === "1",
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Trades</h1>
          <p className="text-sm text-muted-foreground">
            {trades.length} {trades.length === 1 ? "trade" : "trades"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/trades/import">
            <Button variant="outline">Import CSV</Button>
          </Link>
          <Link href="/trades/new">
            <Button>New trade</Button>
          </Link>
        </div>
      </div>

      <form className="flex items-end gap-2" action="/trades" method="get">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Status</label>
          <Select name="status" defaultValue={status ?? ""}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="settled">Settled</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>
        <div className="flex items-center gap-2 pb-2">
          <input
            id="unbilled"
            type="checkbox"
            name="unbilled"
            value="1"
            defaultChecked={unbilled === "1"}
          />
          <label htmlFor="unbilled" className="text-sm">
            Only unbilled
          </label>
        </div>
        <Button variant="outline" type="submit">
          Apply
        </Button>
      </form>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <THead>
            <TR>
              <TH>Date</TH>
              <TH>Client</TH>
              <TH>Security</TH>
              <TH>Side</TH>
              <TH className="text-right">Qty</TH>
              <TH className="text-right">Price</TH>
              <TH className="text-right">Net</TH>
              <TH>Status</TH>
              <TH>Billed</TH>
            </TR>
          </THead>
          <TBody>
            {trades.length === 0 ? (
              <TR>
                <TD colSpan={9} className="py-12 text-center text-muted-foreground">
                  No trades found.
                </TD>
              </TR>
            ) : (
              trades.map((t) => (
                <TR key={t.id}>
                  <TD>{t.tradeDate.toISOString().slice(0, 10)}</TD>
                  <TD>
                    <Link href={`/clients/${t.clientId}`} className="hover:underline">
                      {t.client.name}
                    </Link>
                  </TD>
                  <TD>
                    <Link href={`/trades/${t.id}`} className="font-medium hover:underline">
                      {t.security.ticker}
                    </Link>
                  </TD>
                  <TD className="uppercase text-xs">{t.side}</TD>
                  <TD className="text-right">{t.quantity.toString()}</TD>
                  <TD className="text-right">{formatMoney(t.price.toString(), t.currency)}</TD>
                  <TD className="text-right">
                    {formatMoney(t.netAmount.toString(), t.currency)}
                  </TD>
                  <TD>
                    <Badge tone={statusTone(t.status === "settled" ? "paid" : "draft")}>
                      {t.status}
                    </Badge>
                  </TD>
                  <TD>
                    {t.lineItems.length > 0 ? (
                      <Badge tone="success">Yes</Badge>
                    ) : (
                      <Badge tone="muted">No</Badge>
                    )}
                  </TD>
                </TR>
              ))
            )}
          </TBody>
        </Table>
      </div>
    </div>
  );
}
