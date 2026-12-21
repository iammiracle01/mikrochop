// customers.controller.ts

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
import { CreateCustomerDto, UpdateCustomerDto } from '../../../lib/dto';
import { ListCustomersQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Customers')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/customers')
export class TenantCustomerController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List customers' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListCustomersQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CUSTOMER_LIST, {
      tenantId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':customerId')
  @ApiOperation({ summary: 'Get customer detail' })
  async get(
    @Param('tenantId')   tenantId:   string,
    @Param('customerId') customerId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CUSTOMER_GET, {
      tenantId,
      customerId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Customer not found');
    }

    return result;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a customer' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateCustomerDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CUSTOMER_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Customer created', customer: result.customer ?? result };
  }

  @Patch(':customerId')
  @ApiOperation({ summary: 'Update a customer' })
  async update(
    @Param('tenantId')   tenantId:   string,
    @Param('customerId') customerId: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CUSTOMER_UPDATE, {
      tenantId,
      customerId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Customer updated', customer: result.customer ?? result };
  }

  @Delete(':customerId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a customer' })
  async delete(
    @Param('tenantId')   tenantId:   string,
    @Param('customerId') customerId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CUSTOMER_DELETE, {
      tenantId,
      customerId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Customer deleted' };
  }
}