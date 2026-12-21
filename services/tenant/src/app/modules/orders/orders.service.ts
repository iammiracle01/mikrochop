import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';
import { TenantService } from '../tenant/tenant.service';
import { notifyTenant } from '../../common/notify';

const STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING:   ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY:     ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  REFUNDED:  [],
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma:        PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  async list(tenantId: string | null, query?: {
    page?: string; limit?: string; status?: string; type?: string;
    source?: string; tableId?: string; customerId?: string; userId?: string;
    from?: string; to?: string; search?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = tenantId ? { tenantId } : {};

    if (query?.status)     where.status     = query.status;
    if (query?.type)       where.type       = query.type;
    if (query?.source)     where.source     = query.source;
    if (query?.tableId)    where.tableId    = query.tableId;
    if (query?.customerId) where.customerId = query.customerId;
    if (query?.userId)     where.userId     = query.userId;

    if (query?.from || query?.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(query.from);
      if (query.to)   where.createdAt.lte = new Date(query.to);
    }

    if (query?.search) {
      where.OR = [
        { orderNumber:  { contains: query.search, mode: 'insensitive' } },
        { customerName: { contains: query.search, mode: 'insensitive' } },
        { customerPhone:{ contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [rawData, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take:    limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tenant:          { select: { id: true, name: true, slug: true, logo: true, coverImage: true } },
          customer:        { select: { id: true, fullName: true, phone: true } },
          table:           { select: { id: true, name: true } },
          items: {
            include: {
              product: {
                select: { id: true, name: true, images: { take: 1, select: { url: true } } },
              },
            },
          },
          payments:        { select: { id: true, status: true, method: true, amount: true } },
          createdByMember: {
            include: { user: { select: { id: true, firstName: true, lastName: true } } },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    const data = rawData.map(order => ({
      ...order,
      items: order.items.map(item => ({
        ...item,
        product: item.product ? {
          ...item.product,
          images: (item.product.images as { url: string }[]).map(img => img.url).filter(Boolean),
        } : null,
      })),
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async get(tenantId: string | null, orderId: string) {
    // Accept either UUID id or orderNumber (e.g. "20260620-0050")
    const isOrderNumber = /^\d{8}-\d+$/.test(orderId);
    const idFilter = isOrderNumber
      ? { orderNumber: orderId }
      : { id: orderId };
    const where = tenantId ? { ...idFilter, tenantId } : idFilter;
    const order = await this.prisma.order.findFirst({
      where,
      include: {
        tenant:          { select: { id: true, name: true, slug: true, logo: true, coverImage: true } },
        customer:        true,
        table:           { select: { id: true, name: true, section: true } },
        createdByMember: {
          include: { user: { select: { id: true, firstName: true, lastName: true } } },
        },
        items: {
          include: {
            product: {
              select: { id: true, name: true, images: { take: 1, select: { url: true } } },
            },
            variant: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        payments: true,
        receipt:  { include: { items: { orderBy: { sortOrder: 'asc' } } } },
        review:   true,
      },
    });
    if (!order) throw new NotFoundException('Order not found');

    // Flatten product images from Image objects to URL strings
    return {
      ...order,
      items: order.items.map(item => ({
        ...item,
        product: item.product ? {
          ...item.product,
          images: (item.product.images as { url: string }[]).map(img => img.url).filter(Boolean),
        } : null,
      })),
    };
  }

  async create(tenantIdOrSlug: string, data: {
    source:             string;
    type:               string;
    customerId?:        string;
    userId?:            string;  // the customer's platform account (online orders)
    createdByMemberId?: string;
    createdByUserId?:   string;  // the staff member who created the order (POS)
    tableId?:           string;
    guestCount?:        number;
    scheduledAt?:       string;
    customerNotes?:     string;
    customerName?:      string;
    customerEmail?:     string;
    customerPhone?:     string;
    tax?:               number;
    discount?:          number;
    tip?:               number;
    items: {
      productId:  string;
      variantId?: string;
      quantity:   number;
      notes?:     string;
      modifiers?: any;
    }[];
  }) {

    const tenantId   = await this.tenantService.resolveTenantId(tenantIdOrSlug);
    const productIds = [...new Set(data.items.map(i => i.productId))];

    // Fetch tenant, products, optional user profile, and optional member id in parallel
    const [tenant, products, userRecord, memberRecord] = await Promise.all([
      this.prisma.tenant.findUnique({ where: { id: tenantId } }),
      this.prisma.product.findMany({
        where:   { id: { in: productIds }, tenantId, status: 'ACTIVE' },
        include: { variants: true },
      }),
      (!data.customerId && data.userId)
        ? this.prisma.user.findUnique({
            where:  { id: data.userId },
            select: { firstName: true, lastName: true, email: true, phone: true },
          })
        : Promise.resolve(null),
      (!data.createdByMemberId && data.createdByUserId)
        ? this.prisma.tenantMember.findFirst({
            where:  { tenantId, userId: data.createdByUserId },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);

    if (!tenant) throw new NotFoundException('Tenant not found');

    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products are unavailable');
    }

    const productMap = new Map(products.map(p => [p.id, p]));

    let subtotal   = 0;
    const itemsData = data.items.map(item => {
      const product    = productMap.get(item.productId)!;
      let unitPrice    = Number(product.price);
      let variantName: string | null = null;

      if (item.variantId) {
        const variant = product.variants.find(v => v.id === item.variantId);
        if (!variant?.isActive) {
          throw new BadRequestException(`Variant ${item.variantId} is not available`);
        }
        unitPrice   = Number(variant.price);
        variantName = variant.name;
      }

      const lineSubtotal = unitPrice * item.quantity;
      subtotal += lineSubtotal;

      return {
        productId:   item.productId,
        variantId:   item.variantId   ?? null,
        productName: product.name,
        variantName,
        unitPrice,
        quantity:    item.quantity,
        subtotal:    lineSubtotal,
        notes:       item.notes       ?? null,
        modifiers:   item.modifiers   ?? null,
      };
    });

    const tax      = Number(data.tax      ?? 0);
    const discount = Number(data.discount ?? 0);
    const tip      = Number(data.tip      ?? 0);
    const total    = subtotal + tax + tip - discount;

    const userFullName     = [userRecord?.firstName, userRecord?.lastName].filter(Boolean).join(' ').trim();
    const snapName         = data.customerName  ?? (userFullName || null);
    const snapEmail        = data.customerEmail ?? userRecord?.email  ?? null;
    const snapPhone        = data.customerPhone ?? userRecord?.phone  ?? null;
    const createdByMemberId = data.createdByMemberId ?? memberRecord?.id ?? null;

    // Atomically: bump order counter, ensure a CRM customer, create order, and
    // update the customer's lifetime metrics — all in one transaction.
    const order = await this.prisma.$transaction(async tx => {
      // Daily counter reset: if the stored date is before today (UTC), reset to 1.
      const todayUtc = new Date();
      todayUtc.setUTCHours(0, 0, 0, 0);

      const current = await tx.tenant.findUnique({
        where:  { id: tenantId },
        select: { orderCounter: true, orderCounterDate: true },
      });

      const storedDate = current!.orderCounterDate;
      const isNewDay   = storedDate < todayUtc;

      const updated = await tx.tenant.update({
        where: { id: tenantId },
        data:  isNewDay
          ? { orderCounter: 1, orderCounterDate: todayUtc }
          : { orderCounter: { increment: 1 } },
      });

      const dateTag     = todayUtc.toISOString().slice(0, 10).replace(/-/g, ''); // "20260620"
      const orderNumber = `${dateTag}-${String(updated.orderCounter).padStart(4, '0')}`;

      const customerId = await this.resolveCustomerId(tx, tenantId, {
        customerId:    data.customerId,
        userId:        data.userId,
        customerName:  snapName,
        customerEmail: snapEmail,
        customerPhone: snapPhone,
      });

      const created = await tx.order.create({
        data: {
          tenantId,
          orderNumber,
          source:             data.source as any,
          type:               data.type   as any,
          customerId,
          userId:             data.userId             ?? null,
          createdByMemberId,
          tableId:            data.tableId            ?? null,
          guestCount:         data.guestCount         ?? null,
          customerName:       snapName,
          customerEmail:      snapEmail,
          customerPhone:      snapPhone,
          customerNotes:      data.customerNotes      ?? null,
          scheduledAt:        data.scheduledAt ? new Date(data.scheduledAt) : null,
          subtotal,
          tax,
          discount,
          tip,
          total,
          currency: tenant.currency,
          items:    { create: itemsData },
        },
        include: { items: true },
      });

      if (customerId) {
        await tx.tenantCustomer.update({
          where: { id: customerId },
          data:  {
            totalOrders: { increment: 1 },
            totalSpent:  { increment: total },
            lastOrderAt: new Date(),
          },
        });
      }

      return created;
    });

    // Notify the team (best-effort, non-blocking).
    notifyTenant(this.prisma, tenantId, {
      type: 'ORDER',
      title: 'New order',
      message: `${order.orderNumber} · ${tenant.currency} ${total.toLocaleString()}`,
      data: { orderId: order.id, orderNumber: order.orderNumber },
      excludeUserId: data.createdByUserId ?? null,
    });

    return order;
  }

  /**
   * Resolves the TenantCustomer for an order, creating one when needed so that
   * every order is attributed to a CRM record:
   *   - an explicit customerId (POS staff picked one) is used as-is;
   *   - a registered user (userId) is matched within this tenant, or a new CRM
   *     record is created for them — the same user can thus belong to many
   *     tenants, one record per tenant;
   *   - a guest with a phone is matched/created as a guest record.
   * Returns null only when there's nothing to attribute the order to.
   */
  private async resolveCustomerId(
    tx: any,
    tenantId: string,
    data: { customerId?: string; userId?: string; customerName?: string | null; customerEmail?: string | null; customerPhone?: string | null },
  ): Promise<string | null> {
    if (data.customerId) return data.customerId;

    // Registered user ordering online → find-or-create their CRM record.
    if (data.userId) {
      const existing = await tx.tenantCustomer.findFirst({
        where:  { tenantId, userId: data.userId },
        select: { id: true },
      });
      if (existing) return existing.id;

      const created = await tx.tenantCustomer.create({
        data: {
          tenantId,
          userId:   data.userId,
          fullName: data.customerName?.trim() || 'Клиент',
          email:    data.customerEmail ?? null,
          phone:    data.customerPhone ?? null,
          isGuest:  false,
        },
        select: { id: true },
      });
      return created.id;
    }

    // Guest with a phone number → find-or-create a guest CRM record.
    if (data.customerPhone) {
      const existing = await tx.tenantCustomer.findFirst({
        where:  { tenantId, phone: data.customerPhone, userId: null },
        select: { id: true },
      });
      if (existing) return existing.id;

      const created = await tx.tenantCustomer.create({
        data: {
          tenantId,
          fullName: data.customerName?.trim() || 'Гость',
          email:    data.customerEmail ?? null,
          phone:    data.customerPhone,
          isGuest:  true,
        },
        select: { id: true },
      });
      return created.id;
    }

    return null;
  }

  async updateStatus(
    tenantId: string,
    orderId:  string,
    status:   string,
    by?:      string,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId }, select: { id: true, status: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    const allowed = STATUS_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(status)) {
      throw new BadRequestException(
        `Cannot transition order from ${order.status} → ${status}`,
      );
    }

    const now        = new Date();
    const timestamps: any = {};
    if (status === 'CONFIRMED') timestamps.confirmedAt = now;
    if (status === 'PREPARING') timestamps.preparingAt = now;
    if (status === 'READY')     timestamps.readyAt     = now;
    if (status === 'COMPLETED') timestamps.completedAt = now;

    return this.prisma.order.update({
      where: { id: orderId },
      data:  { status: status as any, ...timestamps },
    });
  }

  async cancel(
    tenantId:     string,
    orderId:      string,
    reason?:      string,
    cancelledBy?: string,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId }, select: { id: true, status: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (!(STATUS_TRANSITIONS[order.status] ?? []).includes('CANCELLED')) {
      throw new BadRequestException(
        `Order in ${order.status} cannot be cancelled`,
      );
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data:  {
        status:       'CANCELLED',
        cancelledAt:  new Date(),
        cancelReason: reason      ?? null,
        cancelledBy:  cancelledBy ?? null,
      },
    });
  }

  async addItem(tenantId: string, orderId: string, data: {
    productId:  string;
    variantId?: string;
    quantity:   number;
    notes?:     string;
    modifiers?: any;
  }) {
    // Fetch order (status check) and product (price lookup) in parallel
    const [order, product] = await Promise.all([
      this.prisma.order.findFirst({
        where: { id: orderId, tenantId }, select: { id: true, status: true },
      }),
      this.prisma.product.findFirst({
        where:  { id: data.productId, tenantId, status: 'ACTIVE' },
        select: { id: true, name: true, price: true, variants: { select: { id: true, name: true, price: true } } },
      }),
    ]);
    if (!order)   throw new NotFoundException('Order not found');
    if (!product) throw new NotFoundException('Product not found');

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException('Cannot modify an order in progress');
    }

    let unitPrice   = Number(product.price);
    let variantName: string | null = null;

    if (data.variantId) {
      const variant = product.variants.find(v => v.id === data.variantId);
      if (!variant) throw new BadRequestException('Variant not found');
      unitPrice   = Number(variant.price);
      variantName = variant.name;
    }

    const lineSubtotal = unitPrice * data.quantity;

    await this.prisma.$transaction([
      this.prisma.orderItem.create({
        data: {
          orderId:     orderId,
          productId:   data.productId,
          variantId:   data.variantId ?? null,
          productName: product.name,
          variantName,
          unitPrice,
          quantity:    data.quantity,
          subtotal:    lineSubtotal,
          notes:       data.notes     ?? null,
          modifiers:   data.modifiers ?? null,
        },
      }),
      this.prisma.order.update({
        where: { id: orderId },
        data:  {
          subtotal: { increment: lineSubtotal },
          total:    { increment: lineSubtotal },
        },
      }),
    ]);

    return this.get(tenantId, orderId);
  }

  async updateItem(tenantId: string, orderId: string, itemId: string, data: {
    quantity?: number; notes?: string; modifiers?: any;
  }) {
    const order = await this.prisma.order.findFirst({
      where:  { id: orderId, tenantId },
      select: { id: true, status: true, items: { where: { id: itemId }, select: { id: true, unitPrice: true, subtotal: true, notes: true, modifiers: true } } },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException('Cannot modify an order in progress');
    }

    const item = order.items[0];
    if (!item) throw new NotFoundException('Order item not found');

    if (data.quantity !== undefined) {
      const newSubtotal = Number(item.unitPrice) * data.quantity;
      const diff        = newSubtotal - Number(item.subtotal);

      await this.prisma.$transaction([
        this.prisma.orderItem.update({
          where: { id: itemId },
          data:  {
            quantity:  data.quantity,
            subtotal:  newSubtotal,
            notes:     data.notes     ?? item.notes,
            modifiers: data.modifiers ?? item.modifiers,
          },
        }),
        this.prisma.order.update({
          where: { id: orderId },
          data:  {
            subtotal: { increment: diff },
            total:    { increment: diff },
          },
        }),
      ]);
    } else {
      await this.prisma.orderItem.update({
        where: { id: itemId },
        data:  {
          notes:     data.notes     ?? undefined,
          modifiers: data.modifiers ?? undefined,
        },
      });
    }

    return this.get(tenantId, orderId);
  }

  async removeItem(tenantId: string, orderId: string, itemId: string) {
    const order = await this.prisma.order.findFirst({
      where:  { id: orderId, tenantId },
      select: { id: true, status: true, items: { where: { id: itemId }, select: { id: true, subtotal: true } } },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException('Cannot modify an order in progress');
    }

    const item = order.items[0];
    if (!item) throw new NotFoundException('Order item not found');

    await this.prisma.$transaction([
      this.prisma.orderItem.delete({ where: { id: itemId } }),
      this.prisma.order.update({
        where: { id: orderId },
        data:  {
          subtotal: { decrement: item.subtotal },
          total:    { decrement: item.subtotal },
        },
      }),
    ]);

    return this.get(tenantId, orderId);
  }

  async assignTable(tenantId: string, orderId: string, tableId: string) {
    const [order, table] = await Promise.all([
      this.prisma.order.findFirst({ where: { id: orderId, tenantId }, select: { id: true } }),
      this.prisma.table.findFirst({ where: { id: tableId, tenantId }, select: { id: true } }),
    ]);
    if (!order) throw new NotFoundException('Order not found');
    if (!table) throw new NotFoundException('Table not found');

    return this.prisma.order.update({
      where: { id: orderId },
      data:  { tableId },
    });
  }
}