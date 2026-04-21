import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { listSecurities } from "@/server/actions/securities";
import Link from "next/link";

export default async function SecuritiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const securities = await listSecurities(q);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Securities</h1>
          <p className="text-sm text-muted-foreground">
            {securities.length} {securities.length === 1 ? "security" : "securities"}
          </p>
        </div>
        <Link href="/securities/new">
          <Button>New security</Button>
        </Link>
      </div>

      <form className="flex gap-2" action="/securities" method="get">
        <Input name="q" placeholder="Search by ticker, name, ISIN, or CUSIP" defaultValue={q ?? ""} />
        <Button variant="outline" type="submit">
          Search
        </Button>
      </form>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <THead>
            <TR>
              <TH>Ticker</TH>
              <TH>Name</TH>
              <TH>Asset class</TH>
              <TH>Currency</TH>
              <TH>ISIN</TH>
            </TR>
          </THead>
          <TBody>
            {securities.length === 0 ? (
              <TR>
                <TD colSpan={5} className="py-12 text-center text-muted-foreground">
                  No securities yet.
                </TD>
              </TR>
            ) : (
              securities.map((s) => (
                <TR key={s.id}>
                  <TD className="font-medium">
                    <Link href={`/securities/${s.id}`} className="hover:underline">
                      {s.ticker}
                    </Link>
                  </TD>
                  <TD className="text-muted-foreground">{s.name}</TD>
                  <TD>
                    <Badge tone="muted">{s.assetClass}</Badge>
                  </TD>
                  <TD>{s.currency}</TD>
                  <TD className="text-muted-foreground">{s.isin ?? "—"}</TD>
                </TR>
              ))
            )}
          </TBody>
        </Table>
      </div>
    </div>
  );
}
