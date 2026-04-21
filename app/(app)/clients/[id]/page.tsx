import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatMoney } from "@/lib/money";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { organizationId } = await orgContext();
  const client = await prisma.client.findFirst({
    where: { id, organizationId },
    include: {
      trades: {
        orderBy: { tradeDate: "desc" },
        take: 10,
        include: { security: true },
      },
      invoices: {
        orderBy: { issueDate: "desc" },
        take: 10,
      },
    },
  });
  if (!client) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{client.name}</h1>
          <p className="text-sm text-muted-foreground">
            {client.contactName ?? "No contact"}{" "}
            {client.contactEmail ? `· ${client.contactEmail}` : ""}
          </p>
        </div>
        <Link href={`/clients/${client.id}/edit`}>
          <Button variant="outline">Edit</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <Detail label="Default currency" value={client.defaultCurrency} />
            <Detail
              label="Default tax rate"
              value={`${(Number(client.defaultTaxRate.toString()) * 100).toFixed(2)}%`}
            />
            <Detail label="Phone" value={client.phone ?? "—"} />
            <Detail label="Tax ID" value={client.taxId ?? "—"} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Billing address</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {[
              client.addressLine1,
              client.addressLine2,
              [client.city, client.region, client.postalCode].filter(Boolean).join(", "),
              client.country,
            ]
              .filter(Boolean)
              .map((line, i) => (
                <div key={i}>{line}</div>
              )) || <div>—</div>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent trades</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Date</TH>
                <TH>Security</TH>
                <TH>Side</TH>
                <TH className="text-right">Qty</TH>
                <TH className="text-right">Price</TH>
                <TH className="text-right">Net</TH>
                <TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {client.trades.length === 0 ? (
                <TR>
                  <TD colSpan={7} className="py-8 text-center text-muted-foreground">
                    No trades yet.
                  </TD>
                </TR>
              ) : (
                client.trades.map((t) => (
                  <TR key={t.id}>
                    <TD>{t.tradeDate.toISOString().slice(0, 10)}</TD>
                    <TD>
                      <Link href={`/trades/${t.id}`} className="hover:underline">
                        {t.security.ticker}
                      </Link>
                    </TD>
                    <TD className="uppercase text-xs">{t.side}</TD>
                    <TD className="text-right">{t.quantity.toString()}</TD>
                    <TD className="text-right">{formatMoney(t.price.toString(), t.currency)}</TD>
                    <TD className="text-right">{formatMoney(t.netAmount.toString(), t.currency)}</TD>
                    <TD>
                      <Badge tone="muted">{t.status}</Badge>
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

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div>{value}</div>
    </div>
  );
}
