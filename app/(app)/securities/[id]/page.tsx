import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSecurity } from "@/server/actions/securities";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function SecurityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const security = await getSecurity(id);
  if (!security) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{security.ticker}</h1>
          <p className="text-sm text-muted-foreground">{security.name}</p>
        </div>
        <Link href={`/securities/${security.id}/edit`}>
          <Button variant="outline">Edit</Button>
        </Link>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 text-sm">
          <Detail label="Asset class" value={<Badge tone="muted">{security.assetClass}</Badge>} />
          <Detail label="Currency" value={security.currency} />
          <Detail label="ISIN" value={security.isin ?? "—"} />
          <Detail label="CUSIP" value={security.cusip ?? "—"} />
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
