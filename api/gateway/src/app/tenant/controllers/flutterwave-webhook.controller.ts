import {
  Controller,
  Post,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import { ClientProxy } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import { Public } from '../../../lib/decorators/public.decorator';
import { rpc } from '../../../lib/helpers/rpc-helper';
import { OrdersGateway } from '../../realtime/orders.gateway';

/**
 * Flutterwave webhook receiver. Validates the static `verif-hash` header
 * against FLW_SECRET_HASH, then settles the payment by tx_ref (the tenant
 * service re-verifies with Flutterwave). Lives at /api/webhooks/flutterwave.
 */
@Controller('webhooks')
export class FlutterwaveWebhookController {
  private readonly logger = new Logger('FlutterwaveWebhook');

  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
    private readonly config: ConfigService,
    private readonly orders: OrdersGateway,
  ) {}

  @Post('flutterwave')
  @Public()
  @ApiExcludeEndpoint()
  @HttpCode(HttpStatus.OK)
  async handle(@Body() body: any, @Headers('verif-hash') signature: string) {
    const expected = this.config.get<string>('FLW_SECRET_HASH') ?? '';
    // Use timing-safe comparison to prevent timing-oracle attacks on the secret
    const sigBuf = Buffer.from(signature ?? '');
    const expBuf = Buffer.from(expected);
    const valid  = expected.length > 0
      && sigBuf.length === expBuf.length
      && timingSafeEqual(sigBuf, expBuf);
    if (!valid) {
      this.logger.warn('Rejected Flutterwave webhook — bad verif-hash');
      return { received: false };
    }

    const reference = body?.data?.tx_ref;
    const successful =
      body?.event === 'charge.completed' && body?.data?.status === 'successful';

    if (reference && successful) {
      const res = await rpc(this.client, TENANT_PATTERNS.PAYMENT_SETTLE, { reference });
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
