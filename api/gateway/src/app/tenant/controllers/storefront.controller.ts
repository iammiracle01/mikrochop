// storefront.controller.ts

import {
  Controller, Get, Post, UseGuards,
  Body, Query, Param, Inject, HttpCode, HttpStatus,
  BadRequestException, NotFoundException,
} from '@nestjs/common';

import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../lib/decorators/public.decorator';
import { OptionalJwtAuthGuard } from '../../../lib/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../../../lib/decorators/current-user.decorator';
import { CreateOrderDto, CreateReservationDto } from '../../../lib/dto';
import {
  StorefrontProductsQueryDto,
  StorefrontReviewsQueryDto,
  StorefrontSlotsQueryDto,
} from '../../../lib/dto/util';
import { rpc } from '../../../lib/helpers/rpc-helper';
import { OrdersGateway } from '../../realtime/orders.gateway';

@ApiTags('Storefront (Public)')
@Controller('storefront/:slug')
export class TenantStorefrontController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
    private readonly orders: OrdersGateway,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get public tenant profile by slug' })
  async getBySlug(@Param('slug') slug: string) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_INTERNAL_FIND_BY_SLUG,
      { slug },
    );

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Store not found');
    }

    return result;
  }

  @Get('menu')
  @Public()
  @ApiOperation({ summary: 'Get full public menu (tenant + categories + products)' })
  async getMenu(@Param('slug') slug: string) {
    const [tenant, productsRes, categoriesRes] = await Promise.all([
      rpc(this.client, TENANT_PATTERNS.TENANT_GET_PROFILE, { slug }),
      rpc(this.client, TENANT_PATTERNS.PRODUCT_LIST, { slug, query: { limit: 200 } }),
      rpc(this.client, TENANT_PATTERNS.CATEGORY_LIST, { slug }),
    ]);

    if (!tenant || tenant.status === 'ERROR') {
      throw new NotFoundException(tenant?.error ?? 'Menu not found');
    }

    const unwrap = (r: any) => (Array.isArray(r) ? r : (r?.data ?? []));

    // The public product shape expects `images: string[]`, but the internal
    // list returns Image objects — flatten them to URLs for the storefront.
    const products = unwrap(productsRes).map((p: any) => ({
      ...p,
      images: Array.isArray(p.images)
        ? p.images.map((im: any) => (typeof im === 'string' ? im : im?.url)).filter(Boolean)
        : [],
    }));

    return {
      tenant,
      categories: unwrap(categoriesRes),
      products,
    };
  }

  @Get('products')
  @Public()
  @ApiOperation({ summary: 'List products for storefront' })
  async listProducts(
    @Param('slug') slug: string,
    @Query() query: StorefrontProductsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PRODUCT_LIST, {
      slug,
      query: {
        ...query,
        featured: query.featured === 'true',
        status:   'ACTIVE',
      },
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get('categories')
  @Public()
  @ApiOperation({ summary: 'List categories for storefront' })
  async listCategories(@Param('slug') slug: string) {
    const result = await rpc(this.client, TENANT_PATTERNS.CATEGORY_LIST, { slug });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get('reviews')
  @Public()
  @ApiOperation({ summary: 'List reviews for storefront' })
  async listReviews(
    @Param('slug') slug: string,
    @Query() query: StorefrontReviewsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.REVIEW_LIST, {
      slug,
      query: { ...query, isVisible: true },
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post('orders')
  @Public()
  @UseGuards(OptionalJwtAuthGuard) // attach the customer's account if signed in
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Place an order (online customer)' })
  async createOrder(
    @Param('slug') slug: string,
    @Body() dto: CreateOrderDto,
    @CurrentUser('id') userId: string | undefined,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_CREATE, {
      slug,
      // userId comes from the token (not the client body) so a signed-in
      // customer is reliably linked to this tenant's CRM; guests stay anonymous.
      data: { ...dto, source: 'ONLINE', userId: userId ?? undefined },
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    const order = result.order ?? result;
    if (order?.tenantId) {
      this.orders.emitOrder(order.tenantId, { type: 'created', orderId: order.id });
    }
    return { message: 'Order placed successfully', order };
  }

  @Post('orders/:orderId/pay')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start a Paystack checkout for an order' })
  async payOrder(
    @Param('orderId') orderId: string,
    @Body() body: { email?: string; callbackUrl?: string },
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_INIT, {
      orderId,
      email:       body?.email,
      callbackUrl: body?.callbackUrl,
    });
    if (!result || result.status === 'ERROR') {
      throw new BadRequestException(result?.error ?? 'Could not start payment');
    }
    return result;
  }

  @Post('pay/verify')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify/settle a Paystack payment after checkout' })
  async verifyPayment(@Body() body: { reference: string }) {
    if (!body?.reference) throw new BadRequestException('reference is required');
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_SETTLE, {
      reference: body.reference,
    });
    if (result?.settled && result.tenantId && result.orderId) {
      this.orders.emitOrder(result.tenantId, {
        type:    'status',
        orderId: result.orderId,
        status:  'CONFIRMED',
      });
    }
    return result;
  }

  @Post('reservations')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Book a reservation' })
  async createReservation(
    @Param('slug') slug: string,
    @Body() dto: CreateReservationDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RESERVATION_CREATE, {
      slug,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Reservation booked', reservation: result.reservation ?? result };
  }

  @Get('orders/:orderId')
  @Public()
  @ApiOperation({ summary: 'Track a public order by store slug + order ID' })
  async getOrder(
    @Param('slug')    slug:    string,
    @Param('orderId') orderId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_GET, { slug, orderId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Order not found');
    }

    return result;
  }

  @Get('reservations/slots')
  @Public()
  @ApiOperation({ summary: 'Check available reservation slots' })
  async checkSlots(
    @Param('slug') slug: string,
    @Query() query: StorefrontSlotsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RESERVATION_CHECK_SLOTS, {
      slug,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post('messages')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Send a message to a restaurant (no auth required)' })
  async sendMessage(
    @Param('slug') slug: string,
    @Body() body: {
      senderName:  string;
      senderEmail: string;
      senderPhone?: string;
      subject?:    string;
      message:     string;
    },
  ) {
    if (!body?.senderName || !body?.senderEmail || !body?.message) {
      throw new BadRequestException('name, email and message are required');
    }

    const result = await rpc(this.client, TENANT_PATTERNS.MESSAGE_CREATE, {
      slug,
      data: body,
    });

    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Message sent successfully' };
  }
}