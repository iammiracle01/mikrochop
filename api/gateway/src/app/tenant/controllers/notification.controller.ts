// notifications.controller.ts

import {
  Controller, Get, Patch, Delete,
  Param, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../lib/guards/jwt-auth.guard';
import { CurrentUser }  from '../../../lib/decorators/current-user.decorator';
import { rpc }          from '../../../lib/helpers/rpc-helper';

@ApiTags('Notifications')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class TenantNotificationController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List notifications for current user' })
  async list(@CurrentUser('id') userId: string) {
    const result = await rpc(this.client, TENANT_PATTERNS.NOTIFICATION_LIST, { userId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    // Service returns plain array — unwrap from rpc() envelope
    return result.data ?? result;
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  async unreadCount(@CurrentUser('id') userId: string) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.NOTIFICATION_UNREAD_COUNT,
      { userId },
    );

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result.data ?? result;
  }

  @Patch(':notificationId/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a notification as read' })
  async markRead(
    @Param('notificationId') notificationId: string,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.NOTIFICATION_MARK_READ, {
      notificationId,
      userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Notification marked as read' };
  }

  @Patch('read-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async markAllRead(@CurrentUser('id') userId: string) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.NOTIFICATION_MARK_ALL_READ,
      { userId },
    );

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'All notifications marked as read' };
  }

  @Delete(':notificationId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a notification' })
  async delete(
    @Param('notificationId') notificationId: string,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.NOTIFICATION_DELETE, {
      notificationId,
      userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Notification deleted' };
  }
}