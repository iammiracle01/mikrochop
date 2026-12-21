import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }    from '@mikrochop/shared';
import { CategoriesService }  from './categories.service';

@Controller()
export class CategoriesController {
  constructor(private readonly svc: CategoriesService) {}

  @MessagePattern(TENANT_PATTERNS.CATEGORY_LIST)
  list(@Payload() d: { tenantId?: string; slug?: string }) {
    // Storefront routes pass `slug`; dashboard routes pass `tenantId`.
    return this.svc.list(d.tenantId ?? d.slug ?? '');
  }

  @MessagePattern(TENANT_PATTERNS.CATEGORY_GET)
  get(@Payload() d: { tenantId: string; categoryId: string }) {
    return this.svc.get(d.tenantId, d.categoryId);
  }

  @MessagePattern(TENANT_PATTERNS.CATEGORY_CREATE)
  create(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.create(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.CATEGORY_UPDATE)
  update(@Payload() d: { tenantId: string; categoryId: string; data: any }) {
    return this.svc.update(d.tenantId, d.categoryId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.CATEGORY_DELETE)
  delete(@Payload() d: { tenantId: string; categoryId: string }) {
    return this.svc.delete(d.tenantId, d.categoryId);
  }

  @MessagePattern(TENANT_PATTERNS.CATEGORY_REORDER)
  reorder(@Payload() d: { tenantId: string; items: { id: string; sortOrder: number }[] }) {
    return this.svc.reorder(d.tenantId, d.items);
  }
}