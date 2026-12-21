// variants.controller.ts

import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, 
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import { CreateVariantDto, UpdateVariantDto } from '../../../lib/dto';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Menu — Variants')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/products/:productId/variants')
export class TenantVariantController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List variants for a product' })
  async list(
    @Param('tenantId')  tenantId:  string,
    @Param('productId') productId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.VARIANT_LIST, {
      tenantId,
      productId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post()
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a variant' })
  async create(
    @Param('tenantId')  tenantId:  string,
    @Param('productId') productId: string,
    @Body() dto: CreateVariantDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.VARIANT_CREATE, {
      tenantId,
      productId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Variant created', variant: result.variant ?? result };
  }

  @Patch(':variantId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update a variant' })
  async update(
    @Param('tenantId')  tenantId:  string,
    @Param('variantId') variantId: string,
    @Body() dto: UpdateVariantDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.VARIANT_UPDATE, {
      tenantId,
      variantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Variant updated', variant: result.variant ?? result };
  }

  @Delete(':variantId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a variant' })
  async delete(
    @Param('tenantId')  tenantId:  string,
    @Param('variantId') variantId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.VARIANT_DELETE, {
      tenantId,
      variantId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Variant deleted' };
  }
}