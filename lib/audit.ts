import { prisma } from "./prisma";
import type { AuditAction } from "@prisma/client";

type Entity =
  | "Client"
  | "Security"
  | "Trade"
  | "Invoice"
  | "InvoiceLineItem"
  | "Payment"
  | "User";

// toJSON-safe: Prisma Decimals and Dates need flattening before storing in JSON columns.
function serialize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if (Array.isArray(value)) return value.map(serialize);
    const ctor = (value as object).constructor?.name;
    if (ctor === "Decimal") return value.toString();
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = serialize(v);
    }
    return out;
  }
  return value;
}

export async function audit(params: {
  organizationId: string;
  userId?: string | null;
  entity: Entity;
  entityId: string;
  action: AuditAction;
  before?: unknown;
  after?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      organizationId: params.organizationId,
      userId: params.userId ?? null,
      entity: params.entity,
      entityId: params.entityId,
      action: params.action,
      before: serialize(params.before) as never,
      after: serialize(params.after) as never,
    },
  });
}
