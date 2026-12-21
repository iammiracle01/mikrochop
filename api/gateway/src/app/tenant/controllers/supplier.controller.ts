// suppliers.controller.ts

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
import { CreateSupplierDto, UpdateSupplierDto } from '../../../lib/dto';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Inventory — Suppliers')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/suppliers')
export class TenantSupplierController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List suppliers' })
  async list(@Param('tenantId') tenantId: string) {
    const result = await rpc(this.client, TENANT_PATTERNS.SUPPLIER_LIST, { tenantId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':supplierId')
  @ApiOperation({ summary: 'Get supplier detail' })
  async get(
    @Param('tenantId')   tenantId:   string,
    @Param('supplierId') supplierId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SUPPLIER_GET, {
      tenantId,
      supplierId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Supplier not found');
    }

    return result;
  }

  @Post()
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a supplier' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateSupplierDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SUPPLIER_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Supplier created', supplier: result.supplier ?? result };
  }

  @Patch(':supplierId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update a supplier' })
  async update(
    @Param('tenantId')   tenantId:   string,
    @Param('supplierId') supplierId: string,
    @Body() dto: UpdateSupplierDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SUPPLIER_UPDATE, {
      tenantId,
      supplierId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Supplier updated', supplier: result.supplier ?? result };
  }

  @Delete(':supplierId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete (deactivate) a supplier' })
  async delete(
    @Param('tenantId')   tenantId:   string,
    @Param('supplierId') supplierId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.SUPPLIER_DELETE, {
      tenantId,
      supplierId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Supplier deleted' };
  }
}