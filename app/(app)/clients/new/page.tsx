import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClientAction } from "@/server/actions/clients";
import { ClientForm } from "../_form";

export default function NewClientPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>New client</CardTitle>
      </CardHeader>
      <CardContent>
        <ClientForm
          action={createClientAction}
          submitLabel="Create client"
          cancelHref="/clients"
        />
      </CardContent>
    </Card>
  );
}
