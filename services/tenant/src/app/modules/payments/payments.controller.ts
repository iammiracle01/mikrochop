import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }  from '@mikrochop/shared';
import { PaymentsService }  from './payments.service';

@Controller()
export class PaymentsController {
  constructor(private readonly svc: PaymentsService) {}

  @MessagePattern(TENANT_PATTERNS.PAYMENT_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.PAYMENT_GET)
  get(@Payload() d: { tenantId: string; paymentId: string }) {
    return this.svc.get(d.tenantId, d.paymentId);
  }

  @MessagePattern(TENANT_PATTERNS.PAYMENT_CREATE)
  create(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.create(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.PAYMENT_INIT)
  init(@Payload() d: { orderId: string; email?: string; callbackUrl?: string }) {
    return this.svc.initOrderPayment({
      orderId:     d.orderId,
      email:       d.email,
      callbackUrl: d.callbackUrl,
    });
  }

  @MessagePattern(TENANT_PATTERNS.PAYMENT_SETTLE)
  settle(@Payload() d: { reference: string }) {
    return this.svc.settleByReference(d.reference);
  }

  @MessagePattern(TENANT_PATTERNS.PAYMENT_LIST_BANKS)
  listBanks(@Payload() d: { provider?: string }) {
    return this.svc.listBanks(d.provider);
  }

  @MessagePattern(TENANT_PATTERNS.PAYMENT_REGISTER_SUBACCOUNT)
  registerSubaccount(@Payload() d: {
    tenantId: string; provider?: string; bankCode: string; accountNumber: string;
  }) {
    return this.svc.registerSubaccount(d.tenantId, {
      provider:      d.provider,
      bankCode:      d.bankCode,
      accountNumber: d.accountNumber,
    });
  }

  @MessagePattern(TENANT_PATTERNS.PAYMENT_VERIFY)
  verify(@Payload() d: { tenantId: string; paymentId: string }) {
    return this.svc.verify(d.tenantId, d.paymentId);
  }

  @MessagePattern(TENANT_PATTERNS.PAYMENT_REFUND)
  refund(@Payload() d: {
    tenantId: string; paymentId: string; amount?: number; reason?: string;
  }) {
    return this.svc.refund(d.tenantId, d.paymentId, d.amount, d.reason);
  }
}