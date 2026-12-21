import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS } from '@mikrochop/shared';
import { StaffService }    from './staff.service';

@Controller()
export class StaffController {
  constructor(private readonly svc: StaffService) {}

  @MessagePattern(TENANT_PATTERNS.MEMBER_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_GET)
  get(@Payload() d: { tenantId: string; memberId: string }) {
    return this.svc.get(d.tenantId, d.memberId);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_CREATE)
  create(@Payload() d: { tenantId: string; data: any; actorId?: string }) {
    return this.svc.createMember(d.tenantId, d.data, d.actorId);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_UPDATE)
  update(@Payload() d: { tenantId: string; memberId: string; data: any }) {
    return this.svc.update(d.tenantId, d.memberId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_REMOVE)
  remove(@Payload() d: { tenantId: string; memberId: string; actorId?: string }) {
    return this.svc.remove(d.tenantId, d.memberId, d.actorId);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_INVITE_LIST)
  listInvites(@Payload() d: { tenantId: string }) {
    return this.svc.listInvites(d.tenantId);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_INVITE)
  sendInvite(@Payload() d: { tenantId: string; data: any; invitedByMemberId?: string }) {
    return this.svc.sendInvite(d.tenantId, d.data, d.invitedByMemberId);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_INVITE_GET)
  getInviteByToken(@Payload() d: { token: string }) {
    return this.svc.getInviteByToken(d.token);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_INVITE_ACCEPT)
  acceptInvite(@Payload() d: { token: string; userId: string }) {
    return this.svc.acceptInvite(d.token, d.userId);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_INVITE_REVOKE)
  revokeInvite(@Payload() d: { tenantId: string; inviteId: string }) {
    return this.svc.revokeInvite(d.tenantId, d.inviteId);
  }

  @MessagePattern(TENANT_PATTERNS.MEMBER_GET_BY_USER)
  getByUser(@Payload() d: { tenantId: string; userId: string }) {
    return this.svc.getByUser(d.tenantId, d.userId);
}
}