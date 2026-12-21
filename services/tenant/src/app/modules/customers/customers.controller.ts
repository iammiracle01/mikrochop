import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }  from '@mikrochop/shared';
import { CustomersService } from './customers.service';

@Controller()
export class CustomersController {
  constructor(private readonly svc: CustomersService) {}

  @MessagePattern(TENANT_PATTERNS.CUSTOMER_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.CUSTOMER_GET)
  get(@Payload() d: { tenantId: string; customerId: string }) {
    return this.svc.get(d.tenantId, d.customerId);
  }

  @MessagePattern(TENANT_PATTERNS.CUSTOMER_CREATE)
  create(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.create(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.CUSTOMER_UPDATE)
  update(@Payload() d: { tenantId: string; customerId: string; data: any }) {
    return this.svc.update(d.tenantId, d.customerId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.CUSTOMER_DELETE)
  delete(@Payload() d: { tenantId: string; customerId: string }) {
    return this.svc.delete(d.tenantId, d.customerId);
  }
}