// stock-movements.controller.ts

import {
  Controller, Get, Post,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import { CreateStockMovementDto } from '../../../lib/dto';
import { ListStockMovementsQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Inventory — Stock Movements')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/stock-movements')
export class TenantStockController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List stock movements' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListStockMovementsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.STOCK_MOVEMENT_LIST, {
      tenantId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post()
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER', 'KITCHEN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a stock movement (manual adjustment)' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateStockMovementDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.STOCK_MOVEMENT_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Stock movement recorded', movement: result.movement ?? result };
  }
}