import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { getTrade, updateTradeAction } from "@/server/actions/trades";
import { notFound, redirect } from "next/navigation";
import { TradeForm } from "../../_form";

export default async function EditTradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { organizationId } = await orgContext();
  const trade = await getTrade(id);
  if (!trade) notFound();
  if (trade.lineItems.length > 0) redirect(`/trades/${id}`);

  const [clients, securities] = await Promise.all([
    prisma.client.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.security.findMany({
      orderBy: { ticker: "asc" },
      select: { id: true, ticker: true, name: true, assetClass: true },
    }),
  ]);

  const action = updateTradeAction.bind(null, id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit trade</CardTitle>
      </CardHeader>
      <CardContent>
        <TradeForm
          action={action}
          clients={clients.map((c) => ({ id: c.id, label: c.name }))}
          securities={securities.map((s) => ({
            id: s.id,
            label: `${s.ticker} — ${s.name} (${s.assetClass})`,
          }))}
          initialValues={{
            tradeDate: trade.tradeDate.toISOString().slice(0, 10),
            settlementDate: trade.settlementDate?.toISOString().slice(0, 10) ?? "",
            side: trade.side,
            quantity: trade.quantity.toString(),
            price: trade.price.toString(),
            commission: trade.commission.toString(),
            fees: trade.fees.toString(),
            tax: trade.tax.toString(),
            currency: trade.currency,
            status: trade.status,
            externalRef: trade.externalRef ?? "",
            clientId: trade.clientId,
            securityId: trade.securityId,
          }}
          submitLabel="Save changes"
          cancelHref={`/trades/${id}`}
        />
      </CardContent>
    </Card>
  );
}
