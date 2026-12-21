import {
  Controller, Get, Patch, Param, Query, Body, Inject, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiQuery, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PlatformGuard } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Reviews')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/reviews')
export class PlatformReviewsController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiQuery({ name: 'page',     required: false, type: Number })
  @ApiQuery({ name: 'limit',    required: false, type: Number })
  @ApiQuery({ name: 'search',   required: false, type: String })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @ApiQuery({ name: 'status',   required: false, type: String })
  @ApiQuery({ name: 'rating',   required: false, type: Number })
  @ApiOperation({ summary: 'List all reviews across platform' })
  async listReviews(@Query() query: any) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.REVIEW_LIST, query);
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get review detail' })
  async getReview(@Param('id') id: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.REVIEW_GET, { reviewId: id });
    if (result.status === 'ERROR') throw new NotFoundException(result.error);
    return result;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update review (hide/show, add reply)' })
  async updateReview(@Param('id') id: string, @Body() body: { isVisible?: boolean; reply?: string }) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.REVIEW_UPDATE, { reviewId: id, ...body });
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }
}
