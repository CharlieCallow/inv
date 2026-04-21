"use server";

import { audit } from "@/lib/audit";
import { orgContext } from "@/lib/org";
import { prisma } from "@/lib/prisma";
import { normalizeSecurity, securitySchema } from "@/server/validators/security";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function formToObject(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) obj[k] = v;
  return obj;
}

type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

export async function createSecurityAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot create securities." };

  const parsed = securitySchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  try {
    const security = await prisma.security.create({ data: normalizeSecurity(parsed.data) });
    await audit({
      organizationId,
      userId,
      entity: "Security",
      entityId: security.id,
      action: "create",
      after: security,
    });
    revalidatePath("/securities");
    redirect(`/securities/${security.id}`);
  } catch (e) {
    const err = e as { code?: string; digest?: string };
    if (err?.digest?.includes("NEXT_REDIRECT")) throw e;
    if (err?.code === "P2002") {
      return { error: "A security with this ticker + asset class already exists." };
    }
    throw e;
  }
}

export async function updateSecurityAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { organizationId, userId, role } = await orgContext();
  if (role === "viewer") return { error: "Viewers cannot update securities." };

  const parsed = securitySchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const before = await prisma.security.findUnique({ where: { id } });
  if (!before) return { error: "Security not found." };

  try {
    const after = await prisma.security.update({
      where: { id },
      data: normalizeSecurity(parsed.data),
    });
    await audit({
      organizationId,
      userId,
      entity: "Security",
      entityId: id,
      action: "update",
      before,
      after,
    });
    revalidatePath("/securities");
    revalidatePath(`/securities/${id}`);
    redirect(`/securities/${id}`);
  } catch (e) {
    const err = e as { code?: string; digest?: string };
    if (err?.digest?.includes("NEXT_REDIRECT")) throw e;
    if (err?.code === "P2002") {
      return { error: "A security with this ticker + asset class already exists." };
    }
    throw e;
  }
}

export async function listSecurities(search?: string) {
  return prisma.security.findMany({
    where: search
      ? {
          OR: [
            { ticker: { contains: search, mode: "insensitive" } },
            { name: { contains: search, mode: "insensitive" } },
            { isin: { contains: search, mode: "insensitive" } },
            { cusip: { contains: search, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { ticker: "asc" },
  });
}

export async function getSecurity(id: string) {
  return prisma.security.findUnique({ where: { id } });
}
