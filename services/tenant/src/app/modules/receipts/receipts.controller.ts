import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }  from '@mikrochop/shared';
import { ReceiptsService }  from './receipts.service';

@Controller()
export class ReceiptsController {
  constructor(private readonly svc: ReceiptsService) {}

  @MessagePattern(TENANT_PATTERNS.RECEIPT_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.RECEIPT_GET)
  get(@Payload() d: { tenantId: string; receiptId: string }) {
    return this.svc.get(d.tenantId, d.receiptId);
  }

  @MessagePattern(TENANT_PATTERNS.RECEIPT_GENERATE)
  generate(@Payload() d: { tenantId: string; orderId: string }) {
    return this.svc.generate(d.tenantId, d.orderId);
  }

  @MessagePattern(TENANT_PATTERNS.RECEIPT_UPDATE)
  update(@Payload() d: { tenantId: string; receiptId: string; data: any }) {
    return this.svc.update(d.tenantId, d.receiptId, d.data);
  }
}
