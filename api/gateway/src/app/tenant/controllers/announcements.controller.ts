// announcements.controller.ts

import {
  Controller, Get, Post,
  Param, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Announcements')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/announcements')
export class TenantAnnouncementsController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List active announcements for this tenant' })
  async list(@Param('tenantId') tenantId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ANNOUNCEMENT_LIST, {
      tenantId,
      scope:  'tenant',
      status: 'ACTIVE',
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post(':announcementId/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark an announcement as read/dismissed' })
  async markRead(
    @Param('tenantId')       tenantId:       string,
    @Param('announcementId') announcementId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ANNOUNCEMENT_MARK_READ, {
      announcementId,
      tenantId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Announcement marked as read' };
  }
}