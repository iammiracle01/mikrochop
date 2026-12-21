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
import { ListReceiptsQueryDto } from '../../../lib/dto/query';
import { UpdateReceiptDto, GenerateReceiptDto } from '../../../lib/dto/util';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Receipts')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/receipts')
export class TenantReceiptController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List receipts' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListReceiptsQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RECEIPT_LIST, {
      tenantId,
      query,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':receiptId')
  @ApiOperation({ summary: 'Get receipt detail' })
  async get(
    @Param('tenantId')  tenantId:  string,
    @Param('receiptId') receiptId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RECEIPT_GET, {
      tenantId,
      receiptId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Receipt not found');
    }

    return result;
  }

  @Patch(':receiptId')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Update receipt notes or status' })
  async update(
    @Param('tenantId')  tenantId:  string,
    @Param('receiptId') receiptId: string,
    @Body() dto: UpdateReceiptDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RECEIPT_UPDATE, {
      tenantId,
      receiptId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Receipt updated', receipt: result.receipt ?? result };
  }

  @Post('generate')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER', 'CASHIER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Generate receipt from a completed order' })
  async generate(
    @Param('tenantId') tenantId: string,
    @Body() dto: GenerateReceiptDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.RECEIPT_GENERATE, {
      tenantId,
      orderId: dto.orderId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Receipt generated', receipt: result.receipt ?? result };
  }
}
