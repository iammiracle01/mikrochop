// reservations.controller.ts

import {
  Controller, Get, Post, Patch,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { Public }        from '../../../lib/decorators/public.decorator';
import { CreateReservationDto, UpdateReservationDto, CancelReservationDto } from '../../../lib/dto';
import { ListReservationsQueryDto, CheckSlotsQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Reservations')
@Controller('tenants/:tenantId/reservations')
export class TenantReservationController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List reservations' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListReservationsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RESERVATION_LIST, {
      tenantId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get('slots')
  @Public()
  @ApiOperation({ summary: 'Check available reservation slots (public)' })
  async checkSlots(
    @Param('tenantId') tenantId: string,
    @Query() query: CheckSlotsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RESERVATION_CHECK_SLOTS, {
      tenantId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':reservationId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get reservation detail' })
  async get(
    @Param('tenantId')      tenantId:      string,
    @Param('reservationId') reservationId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RESERVATION_GET, {
      tenantId,
      reservationId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Reservation not found');
    }

    return result;
  }

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a reservation (public — storefront booking)' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateReservationDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RESERVATION_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Reservation created', reservation: result.reservation ?? result };
  }

  @Patch(':reservationId/cancel')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a reservation' })
  async cancel(
    @Param('tenantId')      tenantId:      string,
    @Param('reservationId') reservationId: string,
    @Body() dto: CancelReservationDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RESERVATION_CANCEL, {
      tenantId,
      reservationId,
      reason: dto.reason,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Reservation cancelled' };
  }

  @Patch(':reservationId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a reservation' })
  async update(
    @Param('tenantId')      tenantId:      string,
    @Param('reservationId') reservationId: string,
    @Body() dto: UpdateReservationDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RESERVATION_UPDATE, {
      tenantId,
      reservationId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Reservation updated', reservation: result.reservation ?? result };
  }
}