// tickets.controller.ts

import {
  Controller, Get, Post, Patch,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '../../../lib/decorators/current-user.decorator';
import { CreateTicketDto, AddTicketMessageDto } from '../../../lib/dto';
import { PlatformGuard } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';
import { ListTicketsQueryDto } from '../../../lib/dto/query';
import { AssignTicketDto, UpdateTicketStatusDto, UpdateTicketPriorityDto } from '../../../lib/dto/util';

@ApiTags('Platform — Tickets')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/tickets')
export class PlatformTicketsController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a support ticket (admin)' })
  async createTicket(
    @Body() dto: CreateTicketDto,
    @CurrentUser('id') adminId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_CREATE, {
      ...dto,
      createdBy: adminId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ticket created', ticket: result.ticket ?? result };
  }

  @Get()
  @ApiOperation({ summary: 'List all tickets (admin view)' })
  async listTickets(@Query() query: ListTicketsQueryDto) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_LIST, {
      scope: 'admin',
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':ticketId')
  @ApiOperation({ summary: 'Get ticket detail (admin view)' })
  async getTicket(@Param('ticketId') ticketId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_GET, {
      ticketId,
      scope: 'admin',
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Ticket not found');
    }

    return result;
  }

  @Patch(':ticketId/assign')
  @ApiOperation({ summary: 'Assign ticket to admin' })
  async assignTicket(
    @Param('ticketId') ticketId: string,
    @Body() dto: AssignTicketDto,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_ASSIGN, {
      ticketId,
      assignedTo: dto.assignedTo,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ticket assigned' };
  }

  @Patch(':ticketId/status')
  @ApiOperation({ summary: 'Update ticket status' })
  async updateStatus(
    @Param('ticketId') ticketId: string,
    @Body() dto: UpdateTicketStatusDto,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_UPDATE_STATUS, {
      ticketId,
      status: dto.status,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ticket status updated' };
  }

  @Patch(':ticketId/priority')
  @ApiOperation({ summary: 'Update ticket priority' })
  async updatePriority(
    @Param('ticketId') ticketId: string,
    @Body() dto: UpdateTicketPriorityDto,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_UPDATE_PRIORITY, {
      ticketId,
      priority: dto.priority,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ticket priority updated' };
  }

  @Post(':ticketId/close')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Close ticket' })
  async closeTicket(
    @Param('ticketId') ticketId: string,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_CLOSE, {
      ticketId,
      closedBy: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ticket closed' };
  }

  @Get(':ticketId/messages')
  @ApiOperation({ summary: 'List ticket messages' })
  async listMessages(@Param('ticketId') ticketId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_MESSAGE_LIST, {
      ticketId,
      scope: 'admin',
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post(':ticketId/messages')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add message or internal note to ticket' })
  async addMessage(
    @Param('ticketId') ticketId: string,
    @Body() dto: AddTicketMessageDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TICKET_MESSAGE_ADD, {
      ticketId,
      authorId:   userId,
      body:       dto.message,
      isInternal: dto.isInternal ?? false,
      scope:      'admin',
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Message added', ticketMessage: result.message ?? result };
  }
}