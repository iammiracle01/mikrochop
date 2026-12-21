import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS } from '@mikrochop/shared';
import { ShiftsService }   from './shifts.service';

@Controller()
export class ShiftsController {
  constructor(private readonly svc: ShiftsService) {}

  @MessagePattern(TENANT_PATTERNS.SHIFT_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.SHIFT_GET)
  get(@Payload() d: { tenantId: string; shiftId: string }) {
    return this.svc.get(d.tenantId, d.shiftId);
  }

  @MessagePattern(TENANT_PATTERNS.SHIFT_CREATE)
  create(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.create(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.SHIFT_UPDATE)
  update(@Payload() d: { tenantId: string; shiftId: string; data: any }) {
    return this.svc.update(d.tenantId, d.shiftId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.SHIFT_DELETE)
  delete(@Payload() d: { tenantId: string; shiftId: string }) {
    return this.svc.delete(d.tenantId, d.shiftId);
  }

  @MessagePattern(TENANT_PATTERNS.SHIFT_CLOCK_IN)
  clockIn(@Payload() d: { tenantId: string; shiftId: string }) {
    return this.svc.clockIn(d.tenantId, d.shiftId);
  }

  @MessagePattern(TENANT_PATTERNS.SHIFT_CLOCK_OUT)
  clockOut(@Payload() d: { tenantId: string; shiftId: string; breakMinutes?: number }) {
    return this.svc.clockOut(d.tenantId, d.shiftId, d.breakMinutes);
  }
}