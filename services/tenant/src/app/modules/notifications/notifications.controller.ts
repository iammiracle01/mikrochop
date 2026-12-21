import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }       from '@mikrochop/shared';
import { NotificationsService }  from './notifications.service';

@Controller()
export class NotificationsController {
  constructor(private readonly svc: NotificationsService) {}

  @MessagePattern(TENANT_PATTERNS.NOTIFICATION_LIST)
  list(@Payload() d: { userId: string }) {
    return this.svc.list(d.userId);
  }

  @MessagePattern(TENANT_PATTERNS.NOTIFICATION_UNREAD_COUNT)
  unreadCount(@Payload() d: { userId: string }) {
    return this.svc.unreadCount(d.userId);
  }

  @MessagePattern(TENANT_PATTERNS.NOTIFICATION_MARK_READ)
  markRead(@Payload() d: { notificationId: string; userId: string }) {
    return this.svc.markRead(d.notificationId, d.userId);
  }

  @MessagePattern(TENANT_PATTERNS.NOTIFICATION_MARK_ALL_READ)
  markAllRead(@Payload() d: { userId: string }) {
    return this.svc.markAllRead(d.userId);
  }

  @MessagePattern(TENANT_PATTERNS.NOTIFICATION_DELETE)
  delete(@Payload() d: { notificationId: string; userId: string }) {
    return this.svc.delete(d.notificationId, d.userId);
  }
}