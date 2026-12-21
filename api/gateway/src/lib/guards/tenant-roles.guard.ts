// apps/api-gateway/src/lib/guards/tenant-roles.guard.ts

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const TENANT_ROLES_KEY = 'tenantRoles';

/**
 * Restrict a route to specific tenant roles.
 * Must be used AFTER TenantGuard — relies on request.tenantRole being set.
 *
 * @example
 * @UseGuards(TenantRolesGuard)
 * @TenantRoles('OWNER', 'ADMIN')
 * @Delete(':memberId')
 * remove(...) {}
 */
export const TenantRoles = (...roles: string[]) =>
  SetMetadata(TENANT_ROLES_KEY, roles);

@Injectable()
export class TenantRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      TENANT_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No roles required — allow any authenticated member through
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request    = context.switchToHttp().getRequest();
    const tenantRole = request.tenantRole;

    if (!tenantRole) {
      throw new ForbiddenException(
        'Tenant context not found — TenantGuard must run before TenantRolesGuard',
      );
    }

    if (!requiredRoles.includes(tenantRole)) {
      throw new ForbiddenException(
        `Requires role: ${requiredRoles.join(' or ')}. Your role: ${tenantRole}`,
      );
    }

    return true;
  }
}