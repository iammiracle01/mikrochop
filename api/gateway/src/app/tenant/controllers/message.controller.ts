import {
  Controller, Get, Post, Delete, Patch,
  Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }  from '../../../lib/guards/tenant.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Messages')
@Controller('tenants/:tenantId/messages')
@UseGuards(JwtAuthGuard, TenantGuard)
@ApiBearerAuth('access-token')
export class TenantMessageController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List messages from customers' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('unreadOnly') unreadOnly?: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MESSAGE_LIST, {
      tenantId,
      query: {
        page:       page  ? Number(page)  : undefined,
        limit:      limit ? Number(limit) : undefined,
        unreadOnly: unreadOnly === 'true',
      },
    });

    if (result?.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread message count' })
  async unreadCount(@Param('tenantId') tenantId: string) {
    const result = await rpc(this.client, TENANT_PATTERNS.MESSAGE_UNREAD_COUNT, { tenantId });
    if (result?.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get(':messageId')
  @ApiOperation({ summary: 'Get a single message' })
  async get(
    @Param('tenantId') tenantId: string,
    @Param('messageId') messageId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MESSAGE_GET, { tenantId, messageId });
    if (!result || result?.status === 'ERROR') throw new NotFoundException(result?.error ?? 'Not found');
    return result;
  }

  @Patch(':messageId/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a message as read' })
  async markRead(
    @Param('tenantId') tenantId: string,
    @Param('messageId') messageId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MESSAGE_MARK_READ, { tenantId, messageId });
    if (result?.status === 'ERROR') throw new BadRequestException(result.error);
    return { message: 'Marked as read' };
  }

  @Delete(':messageId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a message' })
  async delete(
    @Param('tenantId') tenantId: string,
    @Param('messageId') messageId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MESSAGE_DELETE, { tenantId, messageId });
    if (result?.status === 'ERROR') throw new BadRequestException(result.error);
    return { message: 'Deleted' };
  }
}
