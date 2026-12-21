// ingredients.controller.ts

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
import { CreateIngredientDto, UpdateIngredientDto, UpdateRecipeDto } from '../../../lib/dto';
import { ListIngredientsQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Inventory — Ingredients')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/ingredients')
export class TenantIngredientController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List ingredients' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListIngredientsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.INGREDIENT_LIST, {
      tenantId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get('low-stock')
  @ApiOperation({ summary: 'List low stock ingredients' })
  async lowStock(@Param('tenantId') tenantId: string) {
    const result = await rpc(this.client, TENANT_PATTERNS.INGREDIENT_LOW_STOCK, { tenantId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':ingredientId')
  @ApiOperation({ summary: 'Get ingredient detail' })
  async get(
    @Param('tenantId')     tenantId:     string,
    @Param('ingredientId') ingredientId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.INGREDIENT_GET, {
      tenantId,
      ingredientId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Ingredient not found');
    }

    return result;
  }

  @Get(':ingredientId/recipe')
  @ApiOperation({ summary: 'Get product-ingredient recipe mapping' })
  async getRecipe(
    @Param('tenantId')     tenantId:     string,
    @Param('ingredientId') ingredientId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RECIPE_GET, {
      tenantId,
      ingredientId,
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
  @ApiOperation({ summary: 'Create an ingredient' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateIngredientDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.INGREDIENT_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ingredient created', ingredient: result.ingredient ?? result };
  }

  @Patch(':ingredientId/recipe')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update product-ingredient recipe mapping' })
  async updateRecipe(
    @Param('tenantId')     tenantId:     string,
    @Param('ingredientId') ingredientId: string,
    @Body() dto: UpdateRecipeDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RECIPE_UPDATE, {
      tenantId,
      ingredientId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Recipe updated' };
  }

  @Patch(':ingredientId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update an ingredient' })
  async update(
    @Param('tenantId')     tenantId:     string,
    @Param('ingredientId') ingredientId: string,
    @Body() dto: UpdateIngredientDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.INGREDIENT_UPDATE, {
      tenantId,
      ingredientId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ingredient updated', ingredient: result.ingredient ?? result };
  }

  @Delete(':ingredientId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete (deactivate) an ingredient' })
  async delete(
    @Param('tenantId')     tenantId:     string,
    @Param('ingredientId') ingredientId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.INGREDIENT_DELETE, {
      tenantId,
      ingredientId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Ingredient deleted' };
  }
}