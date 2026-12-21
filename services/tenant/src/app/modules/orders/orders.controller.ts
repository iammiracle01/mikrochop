import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS } from '@mikrochop/shared';
import { OrdersService }   from './orders.service';

@Controller()
export class OrdersController {
  constructor(private readonly svc: OrdersService) {}

  @MessagePattern(TENANT_PATTERNS.ORDER_LIST)
  list(@Payload() d: { tenantId?: string; query?: any }) {
    return this.svc.list(d.tenantId ?? null, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.ORDER_GET)
  get(@Payload() d: { tenantId?: string; orderId: string }) {
    return this.svc.get(d.tenantId ?? null, d.orderId);
  }

  @MessagePattern(TENANT_PATTERNS.ORDER_CREATE)
  create(@Payload() d: { tenantId?: string; slug?: string; data: any }) {
    return this.svc.create((d.tenantId ?? d.slug)!, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.ORDER_UPDATE_STATUS)
  updateStatus(@Payload() d: {
    tenantId: string; orderId: string; status: string; by?: string;
  }) {
    return this.svc.updateStatus(d.tenantId, d.orderId, d.status, d.by);
  }

  @MessagePattern(TENANT_PATTERNS.ORDER_CANCEL)
  cancel(@Payload() d: {
    tenantId: string; orderId: string; reason?: string; cancelledBy?: string;
  }) {
    return this.svc.cancel(d.tenantId, d.orderId, d.reason, d.cancelledBy);
  }

  @MessagePattern(TENANT_PATTERNS.ORDER_ADD_ITEM)
  addItem(@Payload() d: { tenantId: string; orderId: string; data: any }) {
    return this.svc.addItem(d.tenantId, d.orderId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.ORDER_UPDATE_ITEM)
  updateItem(@Payload() d: {
    tenantId: string; orderId: string; itemId: string; data: any;
  }) {
    return this.svc.updateItem(d.tenantId, d.orderId, d.itemId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.ORDER_REMOVE_ITEM)
  removeItem(@Payload() d: { tenantId: string; orderId: string; itemId: string }) {
    return this.svc.removeItem(d.tenantId, d.orderId, d.itemId);
  }

  @MessagePattern(TENANT_PATTERNS.ORDER_ASSIGN_TABLE)
  assignTable(@Payload() d: { tenantId: string; orderId: string; tableId: string }) {
    return this.svc.assignTable(d.tenantId, d.orderId, d.tableId);
  }
}