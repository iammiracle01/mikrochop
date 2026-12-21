import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS } from '@mikrochop/shared';
import { MessagesService } from './messages.service';

@Controller()
export class MessagesController {
  constructor(private readonly svc: MessagesService) {}

  @MessagePattern(TENANT_PATTERNS.MESSAGE_CREATE)
  create(@Payload() d: { tenantId?: string; slug?: string; data: any }) {
    return this.svc.create(d.tenantId ?? d.slug!, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.MESSAGE_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.MESSAGE_GET)
  get(@Payload() d: { tenantId: string; messageId: string }) {
    return this.svc.get(d.tenantId, d.messageId);
  }

  @MessagePattern(TENANT_PATTERNS.MESSAGE_MARK_READ)
  markRead(@Payload() d: { tenantId: string; messageId: string }) {
    return this.svc.markRead(d.tenantId, d.messageId);
  }

  @MessagePattern(TENANT_PATTERNS.MESSAGE_UNREAD_COUNT)
  unreadCount(@Payload() d: { tenantId: string }) {
    return this.svc.unreadCount(d.tenantId);
  }

  @MessagePattern(TENANT_PATTERNS.MESSAGE_DELETE)
  delete(@Payload() d: { tenantId: string; messageId: string }) {
    return this.svc.delete(d.tenantId, d.messageId);
  }
}
