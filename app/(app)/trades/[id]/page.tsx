import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { getTrade } from "@/server/actions/trades";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trade = await getTrade(id);
  if (!trade) notFound();
  const onInvoice = trade.lineItems.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">
            {trade.side.toUpperCase()} {trade.quantity.toString()} {trade.security.ticker}
          </h1>
          <p className="text-sm text-muted-foreground">
            {trade.tradeDate.toISOString().slice(0, 10)} ·{" "}
            <Link href={`/clients/${trade.clientId}`} className="hover:underline">
              {trade.client.name}
            </Link>
          </p>
        </div>
        {!onInvoice ? (
          <Link href={`/trades/${trade.id}/edit`}>
            <Button variant="outline">Edit</Button>
          </Link>
        ) : (
          <Badge tone="success">On invoice</Badge>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Execution</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <Detail label="Side" value={<Badge tone="muted">{trade.side}</Badge>} />
          <Detail label="Status" value={<Badge tone="muted">{trade.status}</Badge>} />
          <Detail label="Quantity" value={trade.quantity.toString()} />
          <Detail label="Price" value={formatMoney(trade.price.toString(), trade.currency)} />
          <Detail label="Gross" value={formatMoney(trade.grossAmount.toString(), trade.currency)} />
          <Detail label="Commission" value={formatMoney(trade.commission.toString(), trade.currency)} />
          <Detail label="Fees" value={formatMoney(trade.fees.toString(), trade.currency)} />
          <Detail label="Tax" value={formatMoney(trade.tax.toString(), trade.currency)} />
          <Detail label="Net" value={formatMoney(trade.netAmount.toString(), trade.currency)} />
          <Detail
            label="Settlement"
            value={trade.settlementDate ? trade.settlementDate.toISOString().slice(0, 10) : "—"}
          />
          <Detail label="External ref" value={trade.externalRef ?? "—"} />
          <Detail label="Security" value={`${trade.security.ticker} · ${trade.security.name}`} />
        </CardContent>
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div>{value}</div>
    </div>
  );
}
