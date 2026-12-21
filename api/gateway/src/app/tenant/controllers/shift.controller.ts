// shifts.controller.ts

import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import { CreateShiftDto, UpdateShiftDto, ClockOutDto } from '../../../lib/dto';
import { ListShiftsQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Shifts')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/shifts')
export class TenantShiftController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List shifts' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListShiftsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SHIFT_LIST, { tenantId, query });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':shiftId')
  @ApiOperation({ summary: 'Get shift detail' })
  async get(
    @Param('tenantId') tenantId: string,
    @Param('shiftId')  shiftId:  string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SHIFT_GET, { tenantId, shiftId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Shift not found');
    }

    return result;
  }

  @Post()
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a shift' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateShiftDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SHIFT_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Shift created', shift: result.shift ?? result };
  }

  @Patch(':shiftId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update a shift' })
  async update(
    @Param('tenantId') tenantId: string,
    @Param('shiftId')  shiftId:  string,
    @Body() dto: UpdateShiftDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SHIFT_UPDATE, {
      tenantId,
      shiftId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Shift updated', shift: result.shift ?? result };
  }

  @Delete(':shiftId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a shift' })
  async delete(
    @Param('tenantId') tenantId: string,
    @Param('shiftId')  shiftId:  string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SHIFT_DELETE, { tenantId, shiftId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Shift deleted' };
  }

  @Post(':shiftId/clock-in')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clock in for a shift' })
  async clockIn(
    @Param('tenantId') tenantId: string,
    @Param('shiftId')  shiftId:  string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SHIFT_CLOCK_IN, {
      tenantId,
      shiftId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Clocked in successfully', shift: result.shift ?? result };
  }

  @Post(':shiftId/clock-out')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clock out for a shift' })
  async clockOut(
    @Param('tenantId') tenantId: string,
    @Param('shiftId')  shiftId:  string,
    @Body() dto: ClockOutDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SHIFT_CLOCK_OUT, {
      tenantId,
      shiftId,
      breakMinutes: dto.breakMinutes,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Clocked out successfully', shift: result.shift ?? result };
  }
}