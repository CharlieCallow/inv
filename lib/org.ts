import { requireUser } from "./auth";

// Central access point for server actions. Every tenant-scoped query should
// chain off the `organizationId` returned here. When multi-tenant scoping
// becomes real, this is the only place that changes.
export async function orgContext() {
  const user = await requireUser();
  return {
    organizationId: user.organizationId,
    userId: user.id,
    role: user.role,
  };
}
