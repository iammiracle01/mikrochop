// apps/api-gateway/src/lib/guards/tenant.guard.ts

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ClientProxy }    from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { rpc } from '../helpers/rpc-helper';


@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    @Inject(TENANT_SERVICE) private readonly tenantClient: ClientProxy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request  = context.switchToHttp().getRequest();
    const user     = request.user;
    const tenantId = request.params?.tenantId;

    // User must be authenticated — JwtAuthGuard runs first
    if (!user?.id) {
      throw new UnauthorizedException('Authentication required');
    }

    if (!tenantId) {
      throw new NotFoundException('Tenant ID is required');
    }

    // Verify membership via tenant-service
    const membership = await rpc(
      this.tenantClient,
      TENANT_PATTERNS.MEMBER_GET_BY_USER,   // ← new internal pattern
      { tenantId, userId: user.id },
    ).catch(() => null);

    if (!membership) {
      throw new ForbiddenException('You are not a member of this tenant');
    }

    if (membership.status === 'TERMINATED' || membership.status === 'INACTIVE') {
      throw new ForbiddenException('Your membership is inactive');
    }


    request.tenantId  = tenantId;
    request.memberId  = membership.id;
    request.tenantRole = membership.role;

    return true;
  }
}