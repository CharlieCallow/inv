import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { getInvoice, updateInvoiceAction } from "@/server/actions/invoices";
import { notFound, redirect } from "next/navigation";
import { InvoiceBuilder } from "../../_builder";

export default async function EditInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const inv = await getInvoice(id);
  if (!inv) notFound();
  if (inv.status !== "draft") redirect(`/invoices/${id}`);

  const { organizationId } = await orgContext();
  const clients = await prisma.client.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, defaultCurrency: true, defaultTaxRate: true },
  });

  const action = updateInvoiceAction.bind(null, id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit invoice · {inv.invoiceNumber}</CardTitle>
      </CardHeader>
      <CardContent>
        <InvoiceBuilder
          action={action}
          clients={clients.map((c) => ({
            id: c.id,
            name: c.name,
            currency: c.defaultCurrency,
            taxRate: c.defaultTaxRate.toString(),
          }))}
          initial={{
            clientId: inv.clientId,
            issueDate: inv.issueDate.toISOString().slice(0, 10),
            dueDate: inv.dueDate.toISOString().slice(0, 10),
            currency: inv.currency,
            notes: inv.notes ?? "",
            status: inv.status,
            lines: inv.lineItems.map((li) => ({
              key: li.id,
              tradeId: li.tradeId,
              description: li.description,
              quantity: li.quantity.toString(),
              unitAmount: li.unitAmount.toString(),
              taxRate: li.taxRate.toString(),
            })),
          }}
        />
      </CardContent>
    </Card>
  );
}
