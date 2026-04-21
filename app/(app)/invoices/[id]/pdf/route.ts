import { InvoicePdf } from "@/lib/invoice-pdf";
import { sub, sum } from "@/lib/money";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { renderToBuffer } from "@react-pdf/renderer";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const { organizationId } = await orgContext();
  const invoice = await prisma.invoice.findFirst({
    where: { id, organizationId },
    include: {
      client: true,
      organization: { select: { name: true } },
      lineItems: { orderBy: { sortOrder: "asc" } },
      payments: true,
    },
  });
  if (!invoice) notFound();

  const paid = sum(invoice.payments.map((p) => p.amount.toString()));
  const balance = sub(invoice.total.toString(), paid);

  const pdf = await renderToBuffer(
    InvoicePdf({
      invoiceNumber: invoice.invoiceNumber,
      issueDate: invoice.issueDate.toISOString().slice(0, 10),
      dueDate: invoice.dueDate.toISOString().slice(0, 10),
      status: invoice.status,
      currency: invoice.currency,
      notes: invoice.notes,
      organization: { name: invoice.organization.name },
      client: invoice.client,
      lines: invoice.lineItems.map((li) => ({
        description: li.description,
        quantity: li.quantity.toString(),
        unitAmount: li.unitAmount.toString(),
        tax: li.tax.toString(),
        total: li.total.toString(),
      })),
      subtotal: invoice.subtotal.toString(),
      tax: invoice.tax.toString(),
      total: invoice.total.toString(),
      paid: paid.toString(),
      balance: balance.toString(),
    }),
  );

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${invoice.invoiceNumber}.pdf"`,
    },
  });
}
