// tenant-tickets.controller.ts

import {
  Controller, Get, Post,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { CurrentUser }   from '../../../lib/decorators/current-user.decorator';
import { CreateTicketDto, AddTicketMessageDto } from '../../../lib/dto';
import { ListTenantTicketsQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Support Tickets')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/tickets')
export class TenantTicketController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List tickets for this tenant' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListTenantTicketsQueryDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_LIST, {
      scope: 'tenant',
      tenantId,
      userId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':ticketId')
  @ApiOperation({ summary: 'Get ticket detail (tenant view — no internal notes)' })
  async get(
    @Param('tenantId') tenantId: string,
    @Param('ticketId') ticketId: string,
    @CurrentUser('id') userId:   string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_GET, {
      ticketId,
      tenantId,
      userId,
      scope: 'tenant',
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Ticket not found');
    }

    return result;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a support ticket' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateTicketDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_CREATE, {
      tenantId,
      userId,
      subject:  dto.subject,
      message:  dto.message,
      category: dto.category,
      priority: dto.priority,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ticket submitted', ticket: result.ticket ?? result };
  }

  @Get(':ticketId/messages')
  @ApiOperation({ summary: 'List ticket messages (internal notes hidden)' })
  async listMessages(
    @Param('tenantId') tenantId: string,
    @Param('ticketId') ticketId: string,
    @CurrentUser('id') userId:   string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_MESSAGE_LIST, {
      ticketId,
      tenantId,
      userId,
      scope: 'tenant',
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post(':ticketId/messages')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Reply to a support ticket' })
  async addMessage(
    @Param('tenantId') tenantId: string,
    @Param('ticketId') ticketId: string,
    @Body() dto: AddTicketMessageDto,
    @CurrentUser('id') userId:   string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_MESSAGE_ADD, {
      ticketId,
      tenantId,
      authorId:   userId,
      body:       dto.message,
      isInternal: false,
      scope:      'tenant',
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Message sent', ticketMessage: result.message ?? result };
  }
}