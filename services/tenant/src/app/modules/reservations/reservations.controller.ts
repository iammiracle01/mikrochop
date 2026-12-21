import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }      from '@mikrochop/shared';
import { ReservationsService }  from './reservations.service';

@Controller()
export class ReservationsController {
  constructor(private readonly svc: ReservationsService) {}

  @MessagePattern(TENANT_PATTERNS.RESERVATION_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.RESERVATION_GET)
  get(@Payload() d: { tenantId: string; reservationId: string }) {
    return this.svc.get(d.tenantId, d.reservationId);
  }

  @MessagePattern(TENANT_PATTERNS.RESERVATION_CREATE)
  create(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.create(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.RESERVATION_UPDATE)
  update(@Payload() d: { tenantId: string; reservationId: string; data: any }) {
    return this.svc.update(d.tenantId, d.reservationId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.RESERVATION_CANCEL)
  cancel(@Payload() d: { tenantId: string; reservationId: string; reason?: string }) {
    return this.svc.cancel(d.tenantId, d.reservationId, d.reason);
  }

  @MessagePattern(TENANT_PATTERNS.RESERVATION_CHECK_SLOTS)
  checkSlots(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.checkSlots(d.tenantId, d.query);
  }
}