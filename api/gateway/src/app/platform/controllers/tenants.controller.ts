// tenants.controller.ts

import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser }    from '../../../lib/decorators/current-user.decorator';
import { ListTenantsQueryDto } from '../../../lib/dto/query';
import { UpdateTenantDto, SuspendTenantDto } from '../../../lib/dto/util';
import { PlatformGuard, AdminRoles } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Tenants')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/tenants')
export class PlatformTenantsController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Post()
  @AdminRoles('SUPER_ADMIN', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new tenant' })
  async createTenant(@Body() body: any, @CurrentUser() user: any) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TENANT_CREATE, { ...body, createdBy: user?.sub });
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get()
  @ApiOperation({ summary: 'List all tenants' })
  async listTenants(@Query() query: ListTenantsQueryDto) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TENANT_LIST, query);

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':tenantId')
  @ApiOperation({ summary: 'Get tenant detail' })
  async getTenant(@Param('tenantId') tenantId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TENANT_GET, { tenantId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Tenant not found');
    }

    return result;
  }

  @Patch(':tenantId')
  @ApiOperation({ summary: 'Update tenant' })
  async updateTenant(
    @Param('tenantId') tenantId: string,
    @Body() dto: UpdateTenantDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TENANT_UPDATE, {
      tenantId,
      updatedBy: userId,
      data:      dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Tenant updated', tenant: result.tenant ?? result };
  }

  @Post(':tenantId/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend tenant' })
  async suspendTenant(
    @Param('tenantId') tenantId: string,
    @Body() dto: SuspendTenantDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TENANT_SUSPEND, {
      tenantId,
      suspendedBy: userId,
      reason:      dto.reason,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Tenant suspended' };
  }

  @Post(':tenantId/reactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reactivate tenant' })
  async reactivateTenant(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TENANT_REACTIVATE, {
      tenantId,
      reactivatedBy: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Tenant reactivated' };
  }

  @Delete(':tenantId')
  @AdminRoles('SUPER_ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete tenant' })
  async deleteTenant(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TENANT_DELETE, {
      tenantId,
      deletedBy: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Tenant deleted' };
  }
}