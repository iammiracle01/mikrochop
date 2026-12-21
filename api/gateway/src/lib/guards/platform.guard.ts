import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const ADMIN_ROLES_KEY = 'adminRoles';

/**
 * Restrict a route to specific admin roles.
 *
 * @example
 * @AdminRoles('SUPER_ADMIN', 'FINANCE')
 * @Post(':expenseId/approve')
 * approveExpense(...) {}
 */
export const AdminRoles = (...roles: string[]) =>
  SetMetadata(ADMIN_ROLES_KEY, roles);

/**
 * Applied at controller or handler level on all platform/ routes.
 * Verifies:
 *   1. User is authenticated (JwtAuthGuard runs first)
 *   2. User has platform role ADMIN
 *   3. If @AdminRoles() is present, user's adminRole is in the list
 */
@Injectable()
export class PlatformGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user    = request.user;

    if (!user?.id) {
      throw new UnauthorizedException('Authentication required');
    }

    // Must be a platform-level ADMIN (not a tenant user)
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Platform admin access required');
    }

    // Check specific admin role if @AdminRoles() decorator is present
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ADMIN_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      // No role restriction — any ADMIN can access
      return true;
    }

    const adminRole = user.adminRole;

    if (!adminRole) {
      throw new ForbiddenException('Admin profile not found — contact a Super Admin');
    }

    if (!requiredRoles.includes(adminRole)) {
      throw new ForbiddenException(
        `Requires admin role: ${requiredRoles.join(' or ')}. Your role: ${adminRole}`,
      );
    }

    return true;
  }
}