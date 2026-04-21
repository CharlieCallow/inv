import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { listClients } from "@/server/actions/clients";
import Link from "next/link";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const clients = await listClients(q);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Clients</h1>
          <p className="text-sm text-muted-foreground">
            {clients.length} {clients.length === 1 ? "client" : "clients"}
          </p>
        </div>
        <Link href="/clients/new">
          <Button>New client</Button>
        </Link>
      </div>

      <form className="flex gap-2" action="/clients" method="get">
        <Input name="q" placeholder="Search by name, email, or tax ID" defaultValue={q ?? ""} />
        <Button variant="outline" type="submit">
          Search
        </Button>
      </form>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <THead>
            <TR>
              <TH>Name</TH>
              <TH>Contact</TH>
              <TH>Currency</TH>
              <TH className="text-right">Trades</TH>
              <TH className="text-right">Invoices</TH>
            </TR>
          </THead>
          <TBody>
            {clients.length === 0 ? (
              <TR>
                <TD colSpan={5} className="py-12 text-center text-muted-foreground">
                  No clients yet. Create your first one.
                </TD>
              </TR>
            ) : (
              clients.map((c) => (
                <TR key={c.id}>
                  <TD>
                    <Link href={`/clients/${c.id}`} className="font-medium hover:underline">
                      {c.name}
                    </Link>
                  </TD>
                  <TD className="text-muted-foreground">
                    {c.contactName ?? "—"}{" "}
                    {c.contactEmail ? <span className="text-xs">· {c.contactEmail}</span> : null}
                  </TD>
                  <TD>{c.defaultCurrency}</TD>
                  <TD className="text-right">{c._count.trades}</TD>
                  <TD className="text-right">{c._count.invoices}</TD>
                </TR>
              ))
            )}
          </TBody>
        </Table>
      </div>
    </div>
  );
}
