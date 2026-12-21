// categories.controller.ts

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
import { CreateCategoryDto, UpdateCategoryDto, ReorderDto } from '../../../lib/dto';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Menu — Categories')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/categories')
export class TenantCategoryController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List categories' })
  async list(@Param('tenantId') tenantId: string) {
    const result = await rpc(this.client, TENANT_PATTERNS.CATEGORY_LIST, { tenantId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':categoryId')
  @ApiOperation({ summary: 'Get category detail' })
  async get(
    @Param('tenantId')   tenantId:   string,
    @Param('categoryId') categoryId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CATEGORY_GET, {
      tenantId,
      categoryId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Category not found');
    }

    return result;
  }

  @Post()
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a category' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateCategoryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CATEGORY_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Category created', category: result.category ?? result };
  }

  @Patch('reorder')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Reorder categories' })
  async reorder(
    @Param('tenantId') tenantId: string,
    @Body() dto: ReorderDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CATEGORY_REORDER, {
      tenantId,
      items: dto.items,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Categories reordered' };
  }

  @Patch(':categoryId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update a category' })
  async update(
    @Param('tenantId')   tenantId:   string,
    @Param('categoryId') categoryId: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CATEGORY_UPDATE, {
      tenantId,
      categoryId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Category updated', category: result.category ?? result };
  }

  @Delete(':categoryId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a category' })
  async delete(
    @Param('tenantId')   tenantId:   string,
    @Param('categoryId') categoryId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.CATEGORY_DELETE, {
      tenantId,
      categoryId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Category deleted' };
  }
}