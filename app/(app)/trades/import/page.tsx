import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CsvImporter } from "./_importer";

export default function ImportTradesPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Import trades from CSV</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="rounded-md bg-muted/50 p-3 text-xs">
          <div className="font-medium">Expected columns</div>
          <code className="text-xs text-muted-foreground">
            tradeDate,settlementDate,side,quantity,price,commission,fees,tax,currency,status,externalRef,clientName,ticker,assetClass
          </code>
          <div className="mt-2 text-muted-foreground">
            <code>clientName</code> must exactly match an existing client.{" "}
            <code>ticker</code>+<code>assetClass</code> must match an existing security.
          </div>
        </div>
        <CsvImporter />
      </CardContent>
    </Card>
  );
}
