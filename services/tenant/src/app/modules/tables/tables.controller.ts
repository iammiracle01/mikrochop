import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS } from '@mikrochop/shared';
import { TablesService }   from './tables.service';

@Controller()
export class TablesController {
  constructor(private readonly svc: TablesService) {}

  @MessagePattern(TENANT_PATTERNS.TABLE_LIST)
  list(@Payload() d: { tenantId: string }) {
    return this.svc.list(d.tenantId);
  }

  @MessagePattern(TENANT_PATTERNS.TABLE_GET)
  get(@Payload() d: { tenantId: string; tableId: string }) {
    return this.svc.get(d.tenantId, d.tableId);
  }

  @MessagePattern(TENANT_PATTERNS.TABLE_CREATE)
  create(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.create(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.TABLE_UPDATE)
  update(@Payload() d: { tenantId: string; tableId: string; data: any }) {
    return this.svc.update(d.tenantId, d.tableId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.TABLE_UPDATE_STATUS)
  setStatus(@Payload() d: { tenantId: string; tableId: string; status: string }) {
    return this.svc.setStatus(d.tenantId, d.tableId, d.status);
  }

  @MessagePattern(TENANT_PATTERNS.TABLE_DELETE)
  delete(@Payload() d: { tenantId: string; tableId: string }) {
    return this.svc.delete(d.tenantId, d.tableId);
  }
}