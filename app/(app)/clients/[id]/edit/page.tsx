import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getClient, updateClientAction } from "@/server/actions/clients";
import { notFound } from "next/navigation";
import { ClientForm } from "../../_form";

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await getClient(id);
  if (!client) notFound();
  const action = updateClientAction.bind(null, id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit client</CardTitle>
      </CardHeader>
      <CardContent>
        <ClientForm
          action={action}
          initialValues={{
            ...client,
            defaultTaxRate: client.defaultTaxRate.toString(),
          }}
          submitLabel="Save changes"
          cancelHref={`/clients/${id}`}
        />
      </CardContent>
    </Card>
  );
}
