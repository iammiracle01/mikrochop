// transactions.controller.ts

import {
  Controller, Get, Param, Query, Inject, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiQuery, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PlatformGuard } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Transactions')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/transactions')
export class PlatformTransactionsController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiQuery({ name: 'page',     required: false, type: Number })
  @ApiQuery({ name: 'limit',    required: false, type: Number })
  @ApiQuery({ name: 'search',   required: false, type: String })
  @ApiQuery({ name: 'status',   required: false, type: String })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @ApiQuery({ name: 'method',   required: false, type: String })
  @ApiOperation({ summary: 'List all payments/transactions across platform' })
  async listTransactions(@Query() query: any) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.PAYMENT_LIST, query);
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get payment/transaction detail' })
  async getTransaction(@Param('id') id: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.PAYMENT_GET, { paymentId: id });
    if (result.status === 'ERROR') throw new NotFoundException(result.error);
    return result;
  }
}
