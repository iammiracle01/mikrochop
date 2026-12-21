// orders.controller.ts

import {
  Controller, Get, Param, Query, Inject, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiQuery, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PlatformGuard } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Orders')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/orders')
export class PlatformOrdersController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiQuery({ name: 'page',     required: false, type: Number })
  @ApiQuery({ name: 'limit',    required: false, type: Number })
  @ApiQuery({ name: 'search',   required: false, type: String })
  @ApiQuery({ name: 'status',   required: false, type: String })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @ApiQuery({ name: 'type',     required: false, type: String })
  @ApiOperation({ summary: 'List all orders across platform' })
  async listOrders(@Query() query: any) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ORDER_LIST, query);
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order detail' })
  async getOrder(@Param('id') id: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.ORDER_GET, { orderId: id });
    if (result.status === 'ERROR') throw new NotFoundException(result.error);
    return result;
  }
}
