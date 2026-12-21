import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }  from '@mikrochop/shared';
import { ExpensesService }  from './expenses.service';

@Controller()
export class ExpensesController {
  constructor(private readonly svc: ExpensesService) {}

  @MessagePattern(TENANT_PATTERNS.EXPENSE_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.EXPENSE_GET)
  get(@Payload() d: { tenantId: string; expenseId: string }) {
    return this.svc.get(d.tenantId, d.expenseId);
  }

  @MessagePattern(TENANT_PATTERNS.EXPENSE_CREATE)
  create(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.create(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.EXPENSE_UPDATE)
  update(@Payload() d: { tenantId: string; expenseId: string; data: any }) {
    return this.svc.update(d.tenantId, d.expenseId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.EXPENSE_DELETE)
  delete(@Payload() d: { tenantId: string; expenseId: string }) {
    return this.svc.delete(d.tenantId, d.expenseId);
  }
}