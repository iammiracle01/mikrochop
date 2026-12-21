import type { PrismaService } from '@mikrochop/database';

type Action = 'CREATE' | 'UPDATE' | 'DELETE' | 'INVITE' | 'APPROVE' | 'REJECT';

/**
 * Records a tenant activity into the shared AuditLog table. Best-effort: a
 * logging failure must never break the action that triggered it, so everything
 * is wrapped and swallowed. `label` (stored in `after`) is the human-friendly
 * subject shown in the dashboard feed, e.g. the product or teammate name.
 */
export async function recordActivity(
  prisma: PrismaService,
  input: {
    tenantId: string;
    userId?: string | null;
    action: Action;
    entity: string;            // 'Product' | 'Member' | 'Order' | ...
    entityId?: string | null;
    label?: string | null;     // e.g. "Jollof Rice"
    meta?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        tenantId: input.tenantId,
        userId:   input.userId ?? null,
        action:   input.action as any,
        entity:   input.entity,
        entityId: input.entityId ?? null,
        after:    { label: input.label ?? null, ...(input.meta ?? {}) },
      },
    });
  } catch {
    /* never let activity logging break the real operation */
  }
}
