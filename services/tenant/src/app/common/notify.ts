import type { PrismaService } from '@mikrochop/database';

type NotificationType = 'ORDER' | 'REVIEW' | 'RESERVATION' | 'LOW_STOCK' | 'SYSTEM';

/**
 * Creates an in-app notification for everyone on a tenant's team (owner +
 * active members), so it surfaces in their notification bell. Best-effort: a
 * failure here must never break the action that triggered it.
 */
export async function notifyTenant(
  prisma: PrismaService,
  tenantId: string,
  input: {
    type: NotificationType;
    title: string;
    message: string;
    data?: Record<string, unknown>;
    excludeUserId?: string | null;
  },
): Promise<void> {
  try {
    const [tenant, members] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { ownerId: true } }),
      prisma.tenantMember.findMany({ where: { tenantId, status: 'ACTIVE' }, select: { userId: true } }),
    ]);

    const userIds = new Set<string>();
    if (tenant?.ownerId) userIds.add(tenant.ownerId);
    for (const m of members) userIds.add(m.userId);
    if (input.excludeUserId) userIds.delete(input.excludeUserId);
    if (userIds.size === 0) return;

    await prisma.notification.createMany({
      data: [...userIds].map((userId) => ({
        userId,
        tenantId,
        type:    input.type as any,
        title:   input.title,
        message: input.message,
        data:    (input.data ?? null) as any,
      })),
    });
  } catch {
    /* never let notifications break the operation */
  }
}
