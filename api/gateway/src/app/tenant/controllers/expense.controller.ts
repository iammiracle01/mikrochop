// expenses.controller.ts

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
import { CreateTenantExpenseDto, UpdateTenantExpenseDto } from '../../../lib/dto';
import { ListTenantExpensesQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Expenses')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/expenses')
export class TenantExpenseController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'List tenant expenses' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListTenantExpensesQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.EXPENSE_LIST, {
      tenantId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':expenseId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Get expense detail' })
  async get(
    @Param('tenantId')  tenantId:  string,
    @Param('expenseId') expenseId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.EXPENSE_GET, {
      tenantId,
      expenseId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Expense not found');
    }

    return result;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Record an expense' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateTenantExpenseDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.EXPENSE_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Expense recorded', expense: result.expense ?? result };
  }

  @Patch(':expenseId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update an expense' })
  async update(
    @Param('tenantId')  tenantId:  string,
    @Param('expenseId') expenseId: string,
    @Body() dto: UpdateTenantExpenseDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.EXPENSE_UPDATE, {
      tenantId,
      expenseId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Expense updated', expense: result.expense ?? result };
  }

  @Delete(':expenseId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete an expense' })
  async delete(
    @Param('tenantId')  tenantId:  string,
    @Param('expenseId') expenseId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.EXPENSE_DELETE, {
      tenantId,
      expenseId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Expense deleted' };
  }
}