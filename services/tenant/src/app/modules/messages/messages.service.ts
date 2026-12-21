import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';
import { TenantService } from '../tenant/tenant.service';
import { notifyTenant } from '../../common/notify';

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma:        PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  async create(tenantIdOrSlug: string, data: {
    senderName:  string;
    senderEmail: string;
    senderPhone?: string;
    subject?:    string;
    message:     string;
  }) {
    const tenantId = await this.tenantService.resolveTenantId(tenantIdOrSlug);

    const msg = await this.prisma.tenantMessage.create({
      data: {
        tenantId,
        senderName:  data.senderName,
        senderEmail: data.senderEmail,
        senderPhone: data.senderPhone ?? null,
        subject:     data.subject     ?? null,
        message:     data.message,
      },
    });

    notifyTenant(this.prisma, tenantId, {
      type:    'SYSTEM',
      title:   'New message',
      message: `${data.senderName}: ${data.message.slice(0, 80)}`,
      data:    { messageId: msg.id },
    });

    return { message: 'Message sent successfully' };
  }

  async list(tenantId: string, query?: { page?: number; limit?: number; unreadOnly?: boolean }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = { tenantId };
    if (query?.unreadOnly) where.isRead = false;

    const [data, total] = await Promise.all([
      this.prisma.tenantMessage.findMany({
        where,
        skip,
        take:    limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.tenantMessage.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async get(tenantId: string, messageId: string) {
    const msg = await this.prisma.tenantMessage.findFirst({
      where: { id: messageId, tenantId },
    });
    if (!msg) throw new NotFoundException('Message not found');
    return msg;
  }

  async markRead(tenantId: string, messageId: string) {
    const msg = await this.prisma.tenantMessage.findFirst({
      where: { id: messageId, tenantId },
    });
    if (!msg) throw new NotFoundException('Message not found');

    return this.prisma.tenantMessage.update({
      where: { id: messageId },
      data:  { isRead: true, readAt: new Date() },
    });
  }

  async unreadCount(tenantId: string) {
    const count = await this.prisma.tenantMessage.count({
      where: { tenantId, isRead: false },
    });
    return { count };
  }

  async delete(tenantId: string, messageId: string) {
    const msg = await this.prisma.tenantMessage.findFirst({
      where: { id: messageId, tenantId },
    });
    if (!msg) throw new NotFoundException('Message not found');

    await this.prisma.tenantMessage.delete({ where: { id: messageId } });
    return { message: 'Deleted' };
  }
}
