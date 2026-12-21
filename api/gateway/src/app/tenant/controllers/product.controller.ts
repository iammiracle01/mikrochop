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
import { Public }        from '../../../lib/decorators/public.decorator';
import { CurrentUser }   from '../../../lib/decorators/current-user.decorator';
import { CreateProductDto, UpdateProductDto, ReorderDto } from '../../../lib/dto';
import { ListProductsQueryDto } from '../../../lib/dto/query';
import { ToggleAvailabilityDto, ToggleFeaturedDto } from '../../../lib/dto/util';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Menu — Products')
@Controller('tenants/:tenantId/products')
export class TenantProductController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List products (public for storefront)' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListProductsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_LIST, {
      tenantId,
      query: { ...query, featured: query.featured === 'true' },
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':productId')
  @Public()
  @ApiOperation({ summary: 'Get product detail (public for storefront)' })
  async get(
    @Param('tenantId')  tenantId:  string,
    @Param('productId') productId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_GET, {
      tenantId,
      productId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Product not found');
    }

    return result;
  }

  @Post()
  @UseGuards(JwtAuthGuard, TenantGuard, TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a product' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateProductDto,
    @CurrentUser('id') userId: string,  // ← added: needed for attachImages
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_CREATE, {
      tenantId,
      userId,   // ← forwarded to service so orphaned images are constrained by uploadedBy
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Product created', product: result.product ?? result };
  }

  @Patch('reorder')
  @UseGuards(JwtAuthGuard, TenantGuard, TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Reorder products' })
  async reorder(
    @Param('tenantId') tenantId: string,
    @Body() dto: ReorderDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_REORDER, {
      tenantId,
      items: dto.items,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Products reordered' };
  }

  @Patch(':productId')
  @UseGuards(JwtAuthGuard, TenantGuard, TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a product' })
  async update(
    @Param('tenantId')  tenantId:  string,
    @Param('productId') productId: string,
    @Body() dto: UpdateProductDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_UPDATE, {
      tenantId,
      productId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Product updated', product: result.product ?? result };
  }

  @Patch(':productId/availability')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Toggle product availability' })
  async toggleAvailability(
    @Param('tenantId')  tenantId:  string,
    @Param('productId') productId: string,
    @Body() dto: ToggleAvailabilityDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_TOGGLE_AVAILABLE, {
      tenantId,
      productId,
      isAvailable: dto.isAvailable,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: `Product ${dto.isAvailable ? 'available' : 'unavailable'}` };
  }

  @Patch(':productId/featured')
  @UseGuards(JwtAuthGuard, TenantGuard, TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Toggle product featured status' })
  async toggleFeatured(
    @Param('tenantId')  tenantId:  string,
    @Param('productId') productId: string,
    @Body() dto: ToggleFeaturedDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_TOGGLE_FEATURED, {
      tenantId,
      productId,
      isFeatured: dto.isFeatured,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: `Product ${dto.isFeatured ? 'featured' : 'unfeatured'}` };
  }

    @Patch(':productId/restore')
  @UseGuards(JwtAuthGuard, TenantGuard, TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Restore a soft-deleted product' })
  async restore(
    @Param('tenantId') tenantId: string,
    @Param('productId') productId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_RESTORE, {
      tenantId,
      productId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Product restored' };
  }

  @Patch(':productId/status')
  @UseGuards(JwtAuthGuard, TenantGuard, TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update product status (ACTIVE, OUT_OF_STOCK, SEASONAL, ARCHIVED)' })
  async updateStatus(
    @Param('tenantId') tenantId: string,
    @Param('productId') productId: string,
    @Body() body: { status: string },
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_UPDATE_STATUS, {
      tenantId,
      productId,
      status: body.status,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Product status updated' };
  }
  
  @Delete(':productId')
  @UseGuards(JwtAuthGuard, TenantGuard, TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive a product' })
  async delete(
    @Param('tenantId')  tenantId:  string,
    @Param('productId') productId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_DELETE, {
      tenantId,
      productId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Product archived' };
  }
}