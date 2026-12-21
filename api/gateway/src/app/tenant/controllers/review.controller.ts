// reviews.controller.ts

import {
  Controller, Get, Post, Patch,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import { Public }        from '../../../lib/decorators/public.decorator';
import { CurrentUser }   from '../../../lib/decorators/current-user.decorator';
import {
  CreateReviewDto, ReplyReviewDto, ToggleVisibilityDto, ReportReviewDto,
} from '../../../lib/dto';
import { ListReviewsQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Reviews')
@Controller('tenants/:tenantId/reviews')
export class TenantReviewController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'List reviews (public)' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListReviewsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.REVIEW_LIST, {
      tenantId,
      query: {
        ...query,
        rating:    query.rating    ? Number(query.rating)       : undefined,
        isVisible: query.isVisible ? query.isVisible === 'true' : undefined,
      },
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':reviewId')
  @Public()
  @ApiOperation({ summary: 'Get review detail (public)' })
  async get(
    @Param('tenantId') tenantId: string,
    @Param('reviewId') reviewId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.REVIEW_GET, {
      tenantId,
      reviewId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Review not found');
    }

    return result;
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a review (requires auth)' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateReviewDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.REVIEW_CREATE, {
      tenantId,
      data: { ...dto, userId },
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Review submitted', review: result.review ?? result };
  }

  @Post(':reviewId/reply')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reply to a review (tenant staff)' })
  async reply(
    @Param('tenantId') tenantId: string,
    @Param('reviewId') reviewId: string,
    @Body() dto: ReplyReviewDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.REVIEW_REPLY, {
      tenantId,
      reviewId,
      reply:             dto.reply,
      repliedByMemberId: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Reply posted' };
  }

  @Patch(':reviewId/visibility')
  @UseGuards(JwtAuthGuard, TenantGuard, TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Toggle review visibility (tenant staff)' })
  async toggleVisibility(
    @Param('tenantId') tenantId: string,
    @Param('reviewId') reviewId: string,
    @Body() dto: ToggleVisibilityDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.REVIEW_TOGGLE_VISIBILITY, {
      tenantId,
      reviewId,
      isVisible: dto.isVisible,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: `Review ${dto.isVisible ? 'shown' : 'hidden'}` };
  }

  @Post(':reviewId/report')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Report a review' })
  async report(
    @Param('tenantId') tenantId: string,
    @Param('reviewId') reviewId: string,
    @Body() dto: ReportReviewDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.REVIEW_REPORT, {
      tenantId,
      reviewId,
      reason:     dto.reason,
      reportedBy: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Review reported' };
  }
}