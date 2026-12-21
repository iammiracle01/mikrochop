// invite.controller.ts — standalone invite acceptance (no TenantGuard)

import {
  Controller, Get, Post, Body, Query,
  Inject, HttpCode, HttpStatus, UseGuards, BadRequestException,
} from '@nestjs/common';
import { ClientProxy }    from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { CurrentUser }   from '../../../lib/decorators/current-user.decorator';
import { AcceptInviteDto } from '../../../lib/dto/util';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Invites')
@Controller('invites')
export class InviteController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  /** Public — show invite details before the user logs in / registers */
  @Get('preview')
  @ApiOperation({ summary: 'Preview an invite by token (public)' })
  async previewInvite(@Query('token') token: string) {
    if (!token) throw new BadRequestException('token is required');
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_INVITE_GET, { token });
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  /** Authenticated — accept the invite. Does NOT require existing tenant membership. */
  @Post('accept')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Accept a staff invite' })
  async acceptInvite(
    @Body() dto: AcceptInviteDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.MEMBER_INVITE_ACCEPT, {
      token:  dto.token,
      userId,
    });
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return { message: 'Invite accepted. Welcome to the team!' };
  }
}
