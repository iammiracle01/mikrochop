// members.controller.ts

import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { randomBytes }   from 'crypto';
import { TENANT_SERVICE, AUTH_SERVICE, TENANT_PATTERNS, AUTH_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import { CurrentUser }   from '../../../lib/decorators/current-user.decorator';
import { InviteMemberDto, CreateMemberDto, UpdateMemberDto } from '../../../lib/dto';
import { ListMembersQueryDto } from '../../../lib/dto/query';
import { AcceptInviteDto } from '../../../lib/dto/util';
import { rpc } from '../../../lib/helpers/rpc-helper';

// A readable, url-safe temporary password the owner can hand over.
function generateTempPassword(): string {
  return randomBytes(12).toString('base64url').slice(0, 12);
}

@ApiTags('Tenant — Members')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/members')
export class TenantMemberController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client:     ClientProxy,
    @Inject(AUTH_SERVICE)   private readonly authClient: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List staff members' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListMembersQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_LIST, {
      tenantId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get('invites')
  @ApiOperation({ summary: 'List pending staff invites' })
  async listInvites(@Param('tenantId') tenantId: string) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_INVITE_LIST, { tenantId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':memberId')
  @ApiOperation({ summary: 'Get staff member detail' })
  async get(
    @Param('tenantId') tenantId: string,
    @Param('memberId') memberId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_GET, {
      tenantId,
      memberId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Member not found');
    }

    return result;
  }

  @Post()
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a teammate directly (creates their login account)' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateMemberDto,
    @CurrentUser('id') actorId: string,
  ) {
    const generated = !dto.password;
    const password  = dto.password ?? generateTempPassword();

    // 1. Find-or-create the login account in the auth service.
    const authRes = await rpc(this.authClient, AUTH_PATTERNS.INTERNAL_ADMIN_CREATE_USER, {
      email:     dto.email,
      firstName: dto.firstName,
      lastName:  dto.lastName,
      phone:     dto.phone,
      password,
    });
    if (!authRes || authRes.status === 'ERROR') {
      throw new BadRequestException(authRes?.error ?? 'Could not create the account');
    }
    const { user, created } = authRes.data;

    // 2. Create the tenant membership for that user.
    const member = await rpc(this.client, TENANT_PATTERNS.MEMBER_CREATE, {
      tenantId,
      data: { userId: user.id, role: dto.role, position: dto.position },
      actorId,
    });
    if (member?.status === 'ERROR') {
      throw new BadRequestException(member.error);
    }

    return {
      message: 'Teammate added',
      member,
      account: {
        // false when the email already had an account — we reused it and left
        // their password untouched, so there's no temp password to surface.
        created,
        email:        user.email,
        tempPassword: created && generated ? password : undefined,
      },
    };
  }

  @Patch(':memberId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Update staff member role/position' })
  async update(
    @Param('tenantId') tenantId: string,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateMemberDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_UPDATE, {
      tenantId,
      memberId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Member updated', member: result.member ?? result };
  }

  @Delete(':memberId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove staff member' })
  async remove(
    @Param('tenantId') tenantId: string,
    @Param('memberId') memberId: string,
    @CurrentUser('id') actorId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_REMOVE, {
      tenantId,
      memberId,
      actorId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Member removed' };
  }

  @Post('invites')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Invite a staff member' })
  async sendInvite(
    @Param('tenantId') tenantId: string,
    @Body() dto: InviteMemberDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_INVITE, {
      tenantId,
      data:              dto,
      invitedByMemberId: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Invitation sent' };
  }

  @Post('invites/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept a staff invite' })
  async acceptInvite(
    @Body() dto: AcceptInviteDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_INVITE_ACCEPT, {
      token:  dto.token,
      userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Invite accepted. Welcome to the team!' };
  }

  @Delete('invites/:inviteId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a pending staff invite' })
  async revokeInvite(
    @Param('tenantId') tenantId: string,
    @Param('inviteId') inviteId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_INVITE_REVOKE, {
      tenantId,
      inviteId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Invite revoked' };
  }
}