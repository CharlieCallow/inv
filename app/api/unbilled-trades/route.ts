import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { organizationId } = await orgContext();
  const clientId = new URL(req.url).searchParams.get("clientId");
  if (!clientId) return NextResponse.json({ trades: [] });

  const trades = await prisma.trade.findMany({
    where: {
      organizationId,
      clientId,
      status: { in: ["pending", "settled"] },
      lineItems: { none: {} },
    },
    orderBy: { tradeDate: "asc" },
    include: { security: true },
  });

  return NextResponse.json({
    trades: trades.map((t) => ({
      id: t.id,
      tradeDate: t.tradeDate.toISOString().slice(0, 10),
      side: t.side,
      ticker: t.security.ticker,
      quantity: t.quantity.toString(),
      price: t.price.toString(),
      netAmount: t.netAmount.toString(),
      currency: t.currency,
    })),
  });
}
