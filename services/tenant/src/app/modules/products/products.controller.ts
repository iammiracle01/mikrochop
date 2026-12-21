import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }  from '@mikrochop/shared';
import { ProductsService }  from './products.service';

@Controller()
export class ProductsController {
  constructor(private readonly svc: ProductsService) {}

  @MessagePattern(TENANT_PATTERNS.PRODUCT_LIST)
  list(@Payload() d: { tenantId?: string; slug?: string; query?: any }) {
    // Storefront routes pass `slug`; dashboard routes pass `tenantId`.
    return this.svc.list(d.tenantId ?? d.slug ?? '', d.query);
  }

  @MessagePattern(TENANT_PATTERNS.PRODUCT_GET)
  get(@Payload() d: { tenantId: string; productId: string }) {
    return this.svc.get(d.tenantId, d.productId);
  }

  @MessagePattern(TENANT_PATTERNS.PRODUCT_CREATE)
  create(@Payload() d: { tenantId: string; userId: string; data: any }) {
     return this.svc.create(d.tenantId, d.userId ?? null, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.PRODUCT_UPDATE)
  update(@Payload() d: { tenantId: string; productId: string; data: any }) {
    return this.svc.update(d.tenantId, d.productId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.PRODUCT_DELETE)
  delete(@Payload() d: { tenantId: string; productId: string }) {
    return this.svc.delete(d.tenantId, d.productId);
  }

  @MessagePattern(TENANT_PATTERNS.PRODUCT_TOGGLE_AVAILABLE)
  toggleAvailable(@Payload() d: { tenantId: string; productId: string; isAvailable: boolean }) {
    return this.svc.toggleAvailable(d.tenantId, d.productId, d.isAvailable);
  }

  @MessagePattern(TENANT_PATTERNS.PRODUCT_TOGGLE_FEATURED)
  toggleFeatured(@Payload() d: { tenantId: string; productId: string; isFeatured: boolean }) {
    return this.svc.toggleFeatured(d.tenantId, d.productId, d.isFeatured);
  }

  @MessagePattern(TENANT_PATTERNS.PRODUCT_REORDER)
  reorder(@Payload() d: { tenantId: string; items: { id: string; sortOrder: number }[] }) {
    return this.svc.reorder(d.tenantId, d.items);
  }

  // ── Variants ──────────────────────────────────────────────────────────────

  @MessagePattern(TENANT_PATTERNS.VARIANT_LIST)
  listVariants(@Payload() d: { tenantId: string; productId: string }) {
    return this.svc.listVariants(d.tenantId, d.productId);
  }

  @MessagePattern(TENANT_PATTERNS.VARIANT_CREATE)
  createVariant(@Payload() d: { tenantId: string; productId: string; data: any }) {
    return this.svc.createVariant(d.tenantId, d.productId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.VARIANT_UPDATE)
  updateVariant(@Payload() d: { tenantId: string; variantId: string; data: any }) {
    return this.svc.updateVariant(d.tenantId, d.variantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.VARIANT_DELETE)
  deleteVariant(@Payload() d: { tenantId: string; variantId: string }) {
    return this.svc.deleteVariant(d.tenantId, d.variantId);
  }
}