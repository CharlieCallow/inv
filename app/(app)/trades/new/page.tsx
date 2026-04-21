import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { createTradeAction } from "@/server/actions/trades";
import { TradeForm } from "../_form";

export default async function NewTradePage() {
  const { organizationId } = await orgContext();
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>New trade</CardTitle>
      </CardHeader>
      <CardContent>
        <TradeForm
          action={createTradeAction}
          clients={clients.map((c) => ({ id: c.id, label: c.name }))}
          securities={securities.map((s) => ({
            id: s.id,
            label: `${s.ticker} — ${s.name} (${s.assetClass})`,
          }))}
          initialValues={{ tradeDate: new Date().toISOString().slice(0, 10) }}
          submitLabel="Create trade"
          cancelHref="/trades"
        />
      </CardContent>
    </Card>
  );
}
