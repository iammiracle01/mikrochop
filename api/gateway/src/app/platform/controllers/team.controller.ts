// team.controller.ts

import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '../../../lib/decorators/current-user.decorator';
import { Public }      from '../../../lib/decorators/public.decorator';
import { InviteAdminDto, AcceptAdminInviteDto } from '../../../lib/dto';
import { ListTeamQueryDto }    from '../../../lib/dto/query';
import { UpdateTeamMemberDto } from '../../../lib/dto/util';
import { PlatformGuard, AdminRoles } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Team')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/team')
export class PlatformTeamController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List admin team members' })
  async listTeam(@Query() query: ListTeamQueryDto) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TEAM_LIST, query);

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':memberId')
  @ApiOperation({ summary: 'Get team member detail' })
  async getTeamMember(@Param('memberId') memberId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TEAM_GET, { memberId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Team member not found');
    }

    return result;
  }

  @Post('invite')
  @AdminRoles('SUPER_ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Invite a new admin team member' })
  async inviteTeamMember(
    @Body() dto: InviteAdminDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TEAM_INVITE, {
      invitedBy: userId,
      data:      dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Invitation sent successfully' };
  }

  @Public()
  @Post('invite/accept')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Accept admin invite and set password' })
  async acceptInvite(@Body() dto: AcceptAdminInviteDto) {
    const result = await rpc(
      this.client,
      PLATFORM_PATTERNS.TEAM_INVITE_ACCEPT,
      { ...dto },
    );

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Invite accepted. You can now sign in.', user: result.user ?? result };
  }

  @Delete('invite/:inviteId')
  @AdminRoles('SUPER_ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke pending admin invite' })
  async revokeInvite(
    @Param('inviteId') inviteId: string,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TEAM_INVITE_REVOKE, {
      inviteId,
      revokedBy: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Invite revoked' };
  }

  @Patch(':memberId')
  @AdminRoles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Update team member role/title' })
  async updateTeamMember(
    @Param('memberId') memberId: string,
    @Body() dto: UpdateTeamMemberDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TEAM_UPDATE, {
      memberId,
      updatedBy: userId,
      data:      dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Team member updated', member: result.member ?? result };
  }

  @Post(':memberId/deactivate')
  @AdminRoles('SUPER_ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate team member' })
  async deactivateTeamMember(
    @Param('memberId') memberId: string,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.TEAM_DEACTIVATE, {
      memberId,
      deactivatedBy: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Team member deactivated' };
  }
}