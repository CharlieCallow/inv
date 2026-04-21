import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSecurity, updateSecurityAction } from "@/server/actions/securities";
import { notFound } from "next/navigation";
import { SecurityForm } from "../../_form";

export default async function EditSecurityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const security = await getSecurity(id);
  if (!security) notFound();
  const action = updateSecurityAction.bind(null, id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit security</CardTitle>
      </CardHeader>
      <CardContent>
        <SecurityForm
          action={action}
          initialValues={security}
          submitLabel="Save changes"
          cancelHref={`/securities/${id}`}
        />
      </CardContent>
    </Card>
  );
}
