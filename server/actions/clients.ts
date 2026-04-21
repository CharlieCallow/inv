"use server";

import { audit } from "@/lib/audit";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { clientSchema, normalizeClient } from "@/server/validators/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

function formToObject(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = v;
  return obj;
}

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

export async function createClientAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot create clients." };

  const parsed = clientSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const client = await prisma.client.create({
    data: { organizationId, ...normalizeClient(parsed.data) },
  });
  await audit({
    organizationId,
    userId,
    entity: "Client",
    entityId: client.id,
    action: "create",
    after: client,
  });
  revalidatePath("/clients");
  redirect(`/clients/${client.id}`);
}

export async function updateClientAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot update clients." };

  const parsed = clientSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const before = await prisma.client.findFirst({ where: { id, organizationId } });
  if (!before) return { error: "Client not found." };

  const after = await prisma.client.update({
    where: { id },
    data: normalizeClient(parsed.data),
  });
  await audit({
    organizationId,
    userId,
    entity: "Client",
    entityId: id,
    action: "update",
    before,
    after,
  });
  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  redirect(`/clients/${id}`);
}

export async function deleteClientAction(id: string) {
  const { organizationId, userId, role } = await orgContext();
  if (role !== "admin") throw new Error("Only admins can delete clients.");

  const before = await prisma.client.findFirst({
    where: { id, organizationId },
    include: { _count: { select: { trades: true, invoices: true } } },
  });
  if (!before) throw new Error("Client not found.");
  if (before._count.trades > 0 || before._count.invoices > 0) {
    throw new Error("Cannot delete a client with trades or invoices.");
  }

  await prisma.client.delete({ where: { id } });
  await audit({
    organizationId,
    userId,
    entity: "Client",
    entityId: id,
    action: "delete",
    before,
  });
  revalidatePath("/clients");
  redirect("/clients");
}

export async function listClients(search?: string) {
  const { organizationId } = await orgContext();
  const where = {
    organizationId,
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { contactEmail: { contains: search, mode: "insensitive" as const } },
            { taxId: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  return prisma.client.findMany({
    where,
    orderBy: { name: "asc" },
    include: {
      _count: { select: { trades: true, invoices: true } },
    },
  });
}

export async function getClient(id: string) {
  const { organizationId } = await orgContext();
  return prisma.client.findFirst({ where: { id, organizationId } });
}
