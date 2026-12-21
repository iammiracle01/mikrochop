// inquiries.controller.ts

import {
  Controller, Get, Post, Patch,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Public }      from '../../../lib/decorators/public.decorator';
import { CurrentUser } from '../../../lib/decorators/current-user.decorator';
import { CreateInquiryDto } from '../../../lib/dto';
import { AssignInquiryDto, RespondInquiryDto, UpdateInquiryStatusDto } from '../../../lib/dto/util';
import { ListInquiriesQueryDto } from '../../../lib/dto/query';
import { PlatformGuard } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Inquiries')
@Controller('inquiries')
export class PlatformInquiriesController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a public inquiry (no auth required)' })
  async createInquiry(@Body() dto: CreateInquiryDto) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.INQUIRY_CREATE, { ...dto });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Inquiry submitted successfully', inquiry: result.inquiry ?? result };
  }

  @Get()
  @UseGuards(PlatformGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List inquiries (admin)' })
  async listInquiries(@Query() query: ListInquiriesQueryDto) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.INQUIRY_LIST, query);

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':inquiryId')
  @UseGuards(PlatformGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get inquiry detail (admin)' })
  async getInquiry(@Param('inquiryId') inquiryId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.INQUIRY_GET, { inquiryId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Inquiry not found');
    }

    return result;
  }

  @Patch(':inquiryId/assign')
  @UseGuards(PlatformGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Assign inquiry to admin' })
  async assignInquiry(
    @Param('inquiryId') inquiryId: string,
    @Body() dto: AssignInquiryDto,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.INQUIRY_ASSIGN, {
      inquiryId,
      assignedTo: dto.assignedTo,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Inquiry assigned successfully' };
  }

  @Post(':inquiryId/respond')
  @UseGuards(PlatformGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Respond to inquiry' })
  async respondToInquiry(
    @Param('inquiryId') inquiryId: string,
    @Body() dto: RespondInquiryDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.INQUIRY_RESPOND, {
      inquiryId,
      response:    dto.response,
      respondedBy: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Response sent successfully' };
  }

  @Patch(':inquiryId/status')
  @UseGuards(PlatformGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update inquiry status' })
  async updateStatus(
    @Param('inquiryId') inquiryId: string,
    @Body() dto: UpdateInquiryStatusDto,
  ) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.INQUIRY_UPDATE_STATUS, {
      inquiryId,
      status: dto.status,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Inquiry status updated' };
  }
}