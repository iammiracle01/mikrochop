// gateway/src/app/controllers/platform/announcements.controller.ts

import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '../../../lib/decorators/current-user.decorator';
import { CreateAnnouncementDto, UpdateAnnouncementDto } from '../../../lib/dto';
import { ListAnnouncementsQueryDto } from '../../../lib/dto/query';
import { PlatformGuard, AdminRoles } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Announcements')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/announcements')
export class PlatformAnnouncementsController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List announcements' })
  async list(@Query() query: ListAnnouncementsQueryDto) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ANNOUNCEMENT_LIST, query);

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':announcementId')
  @ApiOperation({ summary: 'Get announcement detail' })
  async get(@Param('announcementId') announcementId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ANNOUNCEMENT_GET, { announcementId });

    if (result.status === 'ERROR') {
      throw new NotFoundException(result.error);
    }

    return result;
  }

  @Post()
  @AdminRoles('SUPER_ADMIN', 'CONTENT')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create announcement' })
  async create(
    @Body() dto: CreateAnnouncementDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ANNOUNCEMENT_CREATE, {
      createdBy: userId,
      data:      dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Announcement created', announcement: result.announcement ?? result };
  }

  @Patch(':announcementId')
  @AdminRoles('SUPER_ADMIN', 'CONTENT')
  @ApiOperation({ summary: 'Update announcement' })
  async update(
    @Param('announcementId') announcementId: string,
    @Body() dto: UpdateAnnouncementDto,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ANNOUNCEMENT_UPDATE, {
      announcementId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Announcement updated', announcement: result.announcement ?? result };
  }

  @Delete(':announcementId')
  @AdminRoles('SUPER_ADMIN', 'CONTENT')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete announcement' })
  async delete(@Param('announcementId') announcementId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ANNOUNCEMENT_DELETE, { announcementId });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Announcement deleted' };
  }
}