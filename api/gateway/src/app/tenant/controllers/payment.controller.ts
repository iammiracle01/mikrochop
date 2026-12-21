// payments.controller.ts

import {
  Controller, Get, Post,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import { CreatePaymentDto, InitPaymentDto, SettleByReferenceDto, RefundPaymentDto } from '../../../lib/dto';
import { ListPaymentsQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';
import { OrdersGateway } from '../../realtime/orders.gateway';

@ApiTags('Tenant — Payments')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/payments')
export class TenantPaymentController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
    private readonly orders: OrdersGateway,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List payments' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListPaymentsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_LIST, { tenantId, query });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get('banks')
  @ApiOperation({ summary: 'List banks for payout setup' })
  async banks(
    @Param('tenantId') _tenantId: string,
    @Query('provider') provider?: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_LIST_BANKS, { provider });
    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }
    return result;
  }

  @Post('subaccount')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register/refresh the payout subaccount (split settlement)' })
  async registerSubaccount(
    @Param('tenantId') tenantId: string,
    @Body() dto: { provider?: string; bankCode: string; accountNumber: string },
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_REGISTER_SUBACCOUNT, {
      tenantId,
      provider:      dto?.provider,
      bankCode:      dto?.bankCode,
      accountNumber: dto?.accountNumber,
    });
    if (!result || result.status === 'ERROR') {
      throw new BadRequestException(result?.error ?? 'Could not register payout account');
    }
    return { message: 'Payout account registered', ...result };
  }

  @Post('init')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialise an online payment — returns provider checkout URL' })
  async init(
    @Param('tenantId') _tenantId: string,
    @Body() dto: InitPaymentDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_INIT, {
      orderId:     dto.orderId,
      email:       dto.email,
      callbackUrl: dto.callbackUrl,
    });
    if (!result || result.status === 'ERROR') {
      throw new BadRequestException(result?.error ?? 'Could not initialise payment');
    }
    return result;
  }

  @Post('settle')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify & settle a payment by provider reference (client-side callback)' })
  async settle(
    @Param('tenantId') _tenantId: string,
    @Body() dto: SettleByReferenceDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_SETTLE, {
      reference: dto.reference,
    });
    if (!result || result.status === 'ERROR') {
      throw new BadRequestException(result?.error ?? 'Could not settle payment');
    }
    return result;
  }

  @Get(':paymentId')
  @ApiOperation({ summary: 'Get payment detail' })
  async get(
    @Param('tenantId')  tenantId:  string,
    @Param('paymentId') paymentId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_GET, {
      tenantId,
      paymentId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Payment not found');
    }

    return result;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a payment for an order' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreatePaymentDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_CREATE, {
      tenantId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Payment recorded', payment: result.payment ?? result };
  }

  @Post(':paymentId/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify a payment' })
  async verify(
    @Param('tenantId')  tenantId:  string,
    @Param('paymentId') paymentId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_VERIFY, {
      tenantId,
      paymentId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    // If verification auto-confirmed the order, push the status change to all
    // connected terminals so the KDS updates without waiting for a poll.
    const payment = result.payment ?? result;
    if (payment?.order?.id) {
      this.orders.emitOrder(tenantId, {
        type: 'status',
        orderId: payment.order.id,
        status: payment.order.status,
      });
    }

    return { message: 'Payment verified', payment };
  }

  @Post(':paymentId/refund')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refund a payment' })
  async refund(
    @Param('tenantId')  tenantId:  string,
    @Param('paymentId') paymentId: string,
    @Body() dto: RefundPaymentDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.PAYMENT_REFUND, {
      tenantId,
      paymentId,
      amount: dto.amount,
      reason: dto.reason,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Payment refunded' };
  }
}