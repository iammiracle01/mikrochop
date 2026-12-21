// tables.controller.ts

import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import { CreateTableDto, UpdateTableDto, SetTableStatusDto } from '../../../lib/dto';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Tables')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/tables')
export class TenantTableController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List tables' })
  async list(@Param('tenantId') tenantId: string) {
    const result = await rpc(this.client, TENANT_PATTERNS.TABLE_LIST, { tenantId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':tableId')
  @ApiOperation({ summary: 'Get table detail with active orders and upcoming reservations' })
  async get(
    @Param('tenantId') tenantId: string,
    @Param('tableId')  tableId:  string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.TABLE_GET, { tenantId, tableId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Table not found');
    }

    return result;
  }

  @Post()
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a table' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateTableDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.TABLE_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Table created', table: result.table ?? result };
  }

  @Patch(':tableId/status')
  @ApiOperation({ summary: 'Update table status' })
  async setStatus(
    @Param('tenantId') tenantId: string,
    @Param('tableId')  tableId:  string,
    @Body() dto: SetTableStatusDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.TABLE_UPDATE_STATUS, {
      tenantId,
      tableId,
      status: dto.status,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Table status updated', table: result.table ?? result };
  }

  @Patch(':tableId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update a table' })
  async update(
    @Param('tenantId') tenantId: string,
    @Param('tableId')  tableId:  string,
    @Body() dto: UpdateTableDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.TABLE_UPDATE, {
      tenantId,
      tableId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Table updated', table: result.table ?? result };
  }

  @Delete(':tableId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete (deactivate) a table' })
  async delete(
    @Param('tenantId') tenantId: string,
    @Param('tableId')  tableId:  string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.TABLE_DELETE, { tenantId, tableId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Table deleted' };
  }
}