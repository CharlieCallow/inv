import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createSecurityAction } from "@/server/actions/securities";
import { SecurityForm } from "../_form";

export default function NewSecurityPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>New security</CardTitle>
      </CardHeader>
      <CardContent>
        <SecurityForm
          action={createSecurityAction}
          submitLabel="Create security"
          cancelHref="/securities"
        />
      </CardContent>
    </Card>
  );
}
