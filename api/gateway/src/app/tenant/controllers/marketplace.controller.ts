// marketplace.controller.ts

import {
  Controller, Get, Query, Param, Inject, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import {
  TENANT_SERVICE, PLATFORM_SERVICE,
  TENANT_PATTERNS, PLATFORM_PATTERNS,
} from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { Public }        from '../../../lib/decorators/public.decorator';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { CurrentUser }   from '../../../lib/decorators/current-user.decorator';
import { rpc }           from '../../../lib/helpers/rpc-helper';

@ApiTags('Storefront (Public)')
@Controller()
export class MarketplaceController {
  constructor(
    @Inject(TENANT_SERVICE)   private readonly tenantClient:   ClientProxy,
    @Inject(PLATFORM_SERVICE) private readonly platformClient: ClientProxy,
  ) {}

  // ── Public store listing ───────────────────────────────────────────────────

  @Get('storefront')
  @Public()
  @ApiOperation({ summary: 'List all active stores (public)' })
  @ApiQuery({ name: 'page',           required: false })
  @ApiQuery({ name: 'limit',          required: false })
  @ApiQuery({ name: 'search',         required: false })
  @ApiQuery({ name: 'businessType',   required: false })
  @ApiQuery({ name: 'city',           required: false })
  async listStores(
    @Query('page')           page           = '1',
    @Query('limit')          limit          = '12',
    @Query('search')         search?:         string,
    @Query('businessType')   businessType?:   string,
    @Query('city')           city?:           string,
  ) {
    const result = await rpc(this.platformClient, PLATFORM_PATTERNS.TENANT_LIST, {
      page:           Number(page),
      limit:          Number(limit),
      search,
      status:         'ACTIVE',
      businessType,
      city,
    });

    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  // ── Marketplace: featured products across stores ───────────────────────────

  @Get('marketplace/products')
  @Public()
  @ApiOperation({ summary: 'Featured products across all active stores' })
  @ApiQuery({ name: 'limit',      required: false })
  @ApiQuery({ name: 'storeLimit', required: false })
  async marketplaceProducts(
    @Query('limit')      limit      = '24',
    @Query('storeLimit') storeLimit = '8',
  ) {
    const storesResult = await rpc(this.platformClient, PLATFORM_PATTERNS.TENANT_LIST, {
      status: 'ACTIVE',
      limit:  Number(storeLimit),
      page:   1,
    });

    const stores: any[] = storesResult?.data ?? [];

    const chunks = await Promise.allSettled(
      stores.map(async (store: any) => {
        const res = await rpc(this.tenantClient, TENANT_PATTERNS.PRODUCT_LIST, {
          slug:  store.slug,
          query: { featured: true, status: 'ACTIVE', limit: 4 },
        });
        const items: any[] = res?.data ?? [];
        return items.map((p: any) => ({
          ...p,
          store: {
            id:       store.id,
            name:     store.name,
            slug:     store.slug,
            logo:     store.logo    ?? null,
            city:     store.city    ?? null,
            currency: store.currency,
          },
        }));
      }),
    );

    const products = chunks
      .filter((r): r is PromiseFulfilledResult<any[]> => r.status === 'fulfilled')
      .flatMap(r => r.value)
      .slice(0, Number(limit));

    return products;
  }

  // ── Public order tracking ─────────────────────────────────────────────────

  @Get('orders/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get current user\'s orders' })
  @ApiQuery({ name: 'page',  required: false })
  @ApiQuery({ name: 'limit', required: false })
  async getMyOrders(
    @CurrentUser('id') userId: string,
    @Query('page')  page  = '1',
    @Query('limit') limit = '20',
  ) {
    const result = await rpc(this.tenantClient, TENANT_PATTERNS.ORDER_LIST, {
      query: { userId, page, limit },
    });

    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get('orders/:orderId')
  @Public()
  @ApiOperation({ summary: 'Track a public order by ID' })
  async getOrder(@Param('orderId') orderId: string) {
    const result = await rpc(this.tenantClient, TENANT_PATTERNS.ORDER_GET, { orderId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Order not found');
    }

    return result;
  }
}
