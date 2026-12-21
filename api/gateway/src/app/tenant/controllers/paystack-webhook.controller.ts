import {
  Controller,
  Post,
  Req,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { ClientProxy } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import { Public } from '../../../lib/decorators/public.decorator';
import { rpc } from '../../../lib/helpers/rpc-helper';
import { OrdersGateway } from '../../realtime/orders.gateway';

/**
 * Paystack webhook receiver. Verifies the HMAC-SHA512 signature against the raw
 * request body, then asks the tenant service to settle the payment by reference
 * (idempotent — also re-verifies with Paystack). Lives at /api/webhooks/paystack.
 */
@Controller('webhooks')
export class PaystackWebhookController {
  private readonly logger = new Logger('PaystackWebhook');

  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
    private readonly config: ConfigService,
    private readonly orders: OrdersGateway,
  ) {}

  @Post('paystack')
  @Public()
  @ApiExcludeEndpoint()
  @HttpCode(HttpStatus.OK)
  async handle(
    @Req() req: RawBodyRequest<FastifyRequest>,
    @Headers('x-paystack-signature') signature: string,
  ) {
    const secret = this.config.get<string>('PAYSTACK_SECRET_KEY') ?? '';
    const raw = req.rawBody?.toString('utf8') ?? '';
    if (!secret || !raw) return { received: false };

    const hash = crypto.createHmac('sha512', secret).update(raw).digest('hex');
    let valid = false;
    try {
      valid = crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(signature ?? ''));
    } catch {
      valid = false;
    }
    if (!valid) {
      this.logger.warn('Rejected Paystack webhook — bad signature');
      return { received: false };
    }

    let event: any;
    try {
      event = JSON.parse(raw);
    } catch {
      return { received: false };
    }

    if (event?.event === 'charge.success' && event?.data?.reference) {
      const res = await rpc(this.client, TENANT_PATTERNS.PAYMENT_SETTLE, {
        reference: event.data.reference,
      });
      if (res?.settled && res.tenantId && res.orderId) {
        this.orders.emitOrder(res.tenantId, {
          type:    'status',
          orderId: res.orderId,
          status:  'CONFIRMED',
        });
      }
    }

    return { received: true };
  }
}
