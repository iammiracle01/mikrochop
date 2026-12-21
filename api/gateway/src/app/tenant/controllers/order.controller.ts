// orders.controller.ts

import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import { CurrentUser }   from '../../../lib/decorators/current-user.decorator';
import {
  CreateOrderDto, UpdateOrderStatusDto, CancelOrderDto,
  AddOrderItemDto, UpdateOrderItemDto, AssignTableDto,
} from '../../../lib/dto';
import { ListOrdersQueryDto } from '../../../lib/dto/query';
import { rpc } from '../../../lib/helpers/rpc-helper';
import { OrdersGateway } from '../../realtime/orders.gateway';

@ApiTags('Tenant — Orders')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId/orders')
export class TenantOrderController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
    private readonly orders: OrdersGateway,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List orders' })
  async list(
    @Param('tenantId') tenantId: string,
    @Query() query: ListOrdersQueryDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_LIST, { tenantId, query });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':orderId')
  @ApiOperation({ summary: 'Get order detail' })
  async get(
    @Param('tenantId') tenantId: string,
    @Param('orderId')  orderId:  string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_GET, { tenantId, orderId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Order not found');
    }

    return result;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create an order' })
  async create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateOrderDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_CREATE, {
      tenantId,
      // The signed-in id here is the staff member who creates the POS order —
      // the order's creator, not its customer. The customer comes from the dto
      // (customerId or guest name/phone).
      data: { ...dto, createdByUserId: userId },
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    const order = result.order ?? result;
    this.orders.emitOrder(tenantId, { type: 'created', orderId: order?.id });
    return { message: 'Order created', order };
  }

  @Patch(':orderId/status')
  @ApiOperation({ summary: 'Update order status' })
  async updateStatus(
    @Param('tenantId') tenantId: string,
    @Param('orderId')  orderId:  string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_UPDATE_STATUS, {
      tenantId,
      orderId,
      status: dto.status,
      by:     userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    this.orders.emitOrder(tenantId, { type: 'status', orderId, status: dto.status });
    return { message: 'Order status updated', order: result.order ?? result };
  }

  @Patch(':orderId/cancel')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN', 'MANAGER', 'CASHIER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an order' })
  async cancel(
    @Param('tenantId') tenantId: string,
    @Param('orderId')  orderId:  string,
    @Body() dto: CancelOrderDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_CANCEL, {
      tenantId,
      orderId,
      reason:      dto.reason,
      cancelledBy: userId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    this.orders.emitOrder(tenantId, { type: 'cancelled', orderId });
    return { message: 'Order cancelled' };
  }

  @Patch(':orderId/table')
  @ApiOperation({ summary: 'Assign order to a table' })
  async assignTable(
    @Param('tenantId') tenantId: string,
    @Param('orderId')  orderId:  string,
    @Body() dto: AssignTableDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_ASSIGN_TABLE, {
      tenantId,
      orderId,
      tableId: dto.tableId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Table assigned', order: result.order ?? result };
  }

  @Post(':orderId/items')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add item to order' })
  async addItem(
    @Param('tenantId') tenantId: string,
    @Param('orderId')  orderId:  string,
    @Body() dto: AddOrderItemDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_ADD_ITEM, {
      tenantId,
      orderId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Item added to order', order: result.order ?? result };
  }

  @Patch(':orderId/items/:itemId')
  @ApiOperation({ summary: 'Update order item (quantity, notes)' })
  async updateItem(
    @Param('tenantId') tenantId: string,
    @Param('orderId')  orderId:  string,
    @Param('itemId')   itemId:   string,
    @Body() dto: UpdateOrderItemDto,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_UPDATE_ITEM, {
      tenantId,
      orderId,
      itemId,
      data: dto,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Order item updated' };
  }

  @Delete(':orderId/items/:itemId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove item from order' })
  async removeItem(
    @Param('tenantId') tenantId: string,
    @Param('orderId')  orderId:  string,
    @Param('itemId')   itemId:   string,
  ) {
    const result = await rpc(this.client, TENANT_PATTERNS.ORDER_REMOVE_ITEM, {
      tenantId,
      orderId,
      itemId,
    });

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Item removed from order' };
  }
}