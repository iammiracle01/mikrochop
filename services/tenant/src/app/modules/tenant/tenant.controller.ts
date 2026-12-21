import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS } from '@mikrochop/shared';
import { TenantService }   from './tenant.service';

@Controller()
export class TenantController {
  constructor(private readonly svc: TenantService) {}

  @MessagePattern(TENANT_PATTERNS.TENANT_GET_PROFILE)
  getProfile(@Payload() d: { tenantId?: string; slug?: string }) {
    // Storefront routes pass `slug`; dashboard routes pass `tenantId`.
    return this.svc.getProfile(d.tenantId ?? d.slug ?? '');
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_GET_DASHBOARD)
  getDashboard(@Payload() d: { tenantId: string }) {
    return this.svc.getDashboard(d.tenantId);
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_ACTIVITY_LIST)
  listActivity(@Payload() d: { tenantId: string; limit?: number }) {
    return this.svc.listActivity(d.tenantId, d.limit);
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_ANALYTICS)
  getAnalytics(@Payload() d: { tenantId: string; days?: number }) {
    return this.svc.getAnalytics(d.tenantId, d.days);
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_GET_SETTINGS)
  getSettings(@Payload() d: { tenantId: string }) {
    return this.svc.getSettings(d.tenantId);
  }

  // ✅ NEW — single request that returns everything the dashboard needs
  @MessagePattern(TENANT_PATTERNS.TENANT_GET_BOOTSTRAP)
  getBootstrap(@Payload() d: { tenantId: string }) {
    return this.svc.getBootstrap(d.tenantId);
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_UPDATE_PROFILE)
  updateProfile(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.updateProfile(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_UPDATE_BRANDING)
  updateBranding(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.updateBranding(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_UPDATE_SETTINGS)
  updateSettings(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.updateSettings(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_INTERNAL_CREATE)
  internalCreate(@Payload() d: { ownerId: string; data: any }) {
    return this.svc.create(d.ownerId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.TENANT_INTERNAL_FIND_BY_SLUG)
  internalFindBySlug(@Payload() d: { slug: string; checkOnly?: boolean }) {
    return this.svc.findBySlug(d.slug, d.checkOnly);
  }

  @MessagePattern(TENANT_PATTERNS.HEALTH)
  health() {
    return this.svc.health();
  }
}