import { prisma } from "@/lib/prisma";

/** Append-only audit trail for important actions. */
export async function audit(input: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  orgId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.auditEvent.create({
      data: {
        userId: input.userId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        orgId: input.orgId ?? null,
        metadata: (input.metadata ?? undefined) as never,
      },
    });
  } catch (e) {
    // Audit failures must not break user flows, but must be logged.
    console.error("[audit] failed to record event:", input.action, e);
  }
}
