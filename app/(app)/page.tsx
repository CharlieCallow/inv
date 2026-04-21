import { Badge, statusTone } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatMoney, sub, sum } from "@/lib/money";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function DashboardPage() {
  const { organizationId } = await orgContext();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [outstanding, recentTrades, monthInvoices, overdueCount] = await Promise.all([
    prisma.invoice.findMany({
      where: {
        organizationId,
        status: { in: ["issued", "partially_paid", "overdue"] },
      },
      orderBy: { dueDate: "asc" },
      take: 10,
      include: { client: { select: { name: true } }, payments: { select: { amount: true } } },
    }),
    prisma.trade.findMany({
      where: { organizationId },
      orderBy: { tradeDate: "desc" },
      take: 5,
      include: { client: { select: { name: true } }, security: { select: { ticker: true } } },
    }),
    prisma.invoice.findMany({
      where: {
        organizationId,
        issueDate: { gte: monthStart },
        status: { not: "void" },
      },
      select: { total: true, currency: true },
    }),
    prisma.invoice.count({ where: { organizationId, status: "overdue" } }),
  ]);

  const outstandingRows = outstanding.map((i) => {
    const paid = sum(i.payments.map((p) => p.amount.toString()));
    return { ...i, paid, balance: sub(i.total.toString(), paid) };
  });
  const outstandingBalance = sum(outstandingRows.map((r) => r.balance));
  const monthRevenue = sum(monthInvoices.map((i) => i.total.toString()));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Stat
          label="Outstanding balance"
          value={formatMoney(outstandingBalance.toString(), "USD")}
          sub={`${outstandingRows.length} open invoice${outstandingRows.length === 1 ? "" : "s"}`}
        />
        <Stat
          label="Overdue"
          value={overdueCount.toString()}
          sub="invoices past due date"
        />
        <Stat
          label="Invoiced this month"
          value={formatMoney(monthRevenue.toString(), "USD")}
          sub={monthStart.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Open invoices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Number</TH>
                <TH>Client</TH>
                <TH>Due</TH>
                <TH className="text-right">Balance</TH>
                <TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {outstandingRows.length === 0 ? (
                <TR>
                  <TD colSpan={5} className="py-8 text-center text-muted-foreground">
                    No open invoices. Well done.
                  </TD>
                </TR>
              ) : (
                outstandingRows.map((r) => (
                  <TR key={r.id}>
                    <TD className="font-medium">
                      <Link href={`/invoices/${r.id}`} className="hover:underline">
                        {r.invoiceNumber}
                      </Link>
                    </TD>
                    <TD>{r.client.name}</TD>
                    <TD>{r.dueDate.toISOString().slice(0, 10)}</TD>
                    <TD className="text-right">
                      {formatMoney(r.balance.toString(), r.currency)}
                    </TD>
                    <TD>
                      <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent trades</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Date</TH>
                <TH>Client</TH>
                <TH>Ticker</TH>
                <TH>Side</TH>
                <TH className="text-right">Net</TH>
              </TR>
            </THead>
            <TBody>
              {recentTrades.length === 0 ? (
                <TR>
                  <TD colSpan={5} className="py-8 text-center text-muted-foreground">
                    No trades yet.
                  </TD>
                </TR>
              ) : (
                recentTrades.map((t) => (
                  <TR key={t.id}>
                    <TD>{t.tradeDate.toISOString().slice(0, 10)}</TD>
                    <TD>{t.client.name}</TD>
                    <TD>
                      <Link href={`/trades/${t.id}`} className="hover:underline">
                        {t.security.ticker}
                      </Link>
                    </TD>
                    <TD className="uppercase text-xs">{t.side}</TD>
                    <TD className="text-right">
                      {formatMoney(t.netAmount.toString(), t.currency)}
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-2xl font-semibold">{value}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </CardContent>
    </Card>
  );
}
