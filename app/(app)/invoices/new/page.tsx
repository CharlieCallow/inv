import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { createInvoiceAction } from "@/server/actions/invoices";
import { InvoiceBuilder } from "../_builder";

export default async function NewInvoicePage() {
  const { organizationId } = await orgContext();
  const clients = await prisma.client.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      defaultCurrency: true,
      defaultTaxRate: true,
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>New invoice</CardTitle>
      </CardHeader>
      <CardContent>
        <InvoiceBuilder
          action={createInvoiceAction}
          clients={clients.map((c) => ({
            id: c.id,
            name: c.name,
            currency: c.defaultCurrency,
            taxRate: c.defaultTaxRate.toString(),
          }))}
        />
      </CardContent>
    </Card>
  );
}
