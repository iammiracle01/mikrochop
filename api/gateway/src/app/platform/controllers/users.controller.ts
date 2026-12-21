// users.controller.ts

import {
  Controller, Get, Post, Param, Query, Body,
  Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '../../../lib/decorators/current-user.decorator';
import { ListUsersQueryDto } from '../../../lib/dto/query';
import { UserActionDto }     from '../../../lib/dto/util';
import { PlatformGuard, AdminRoles } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Users')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/users')
export class PlatformUsersController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Post()
  @AdminRoles('SUPER_ADMIN', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new user' })
  async createUser(@Body() body: any, @CurrentUser() user: any) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.USER_CREATE, { ...body, createdBy: user?.sub });
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get()
  @ApiOperation({ summary: 'List all users' })
  async listUsers(@Query() query: ListUsersQueryDto) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.USER_LIST, query);

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get user detail' })
  async getUser(@Param('userId') userId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.USER_GET, { userId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'User not found');
    }

    return result;
  }

  @Post(':userId/suspend')
  @AdminRoles('SUPER_ADMIN', 'SUPPORT')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend user' })
  async suspendUser(
    @Param('userId') userId: string,
    @Body() dto: UserActionDto,
    @CurrentUser('id') adminId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.USER_SUSPEND, {
      userId,
      reason:      dto.reason,
      suspendedBy: adminId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'User suspended' };
  }

  @Post(':userId/ban')
  @AdminRoles('SUPER_ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ban user' })
  async banUser(
    @Param('userId') userId: string,
    @Body() dto: UserActionDto,
    @CurrentUser('id') adminId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.USER_BAN, {
      userId,
      reason:   dto.reason,
      bannedBy: adminId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'User banned' };
  }

  @Post(':userId/reactivate')
  @AdminRoles('SUPER_ADMIN', 'SUPPORT')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reactivate user' })
  async reactivateUser(
    @Param('userId') userId: string,
    @CurrentUser('id') adminId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.USER_REACTIVATE, {
      userId,
      reactivatedBy: adminId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'User reactivated' };
  }
}