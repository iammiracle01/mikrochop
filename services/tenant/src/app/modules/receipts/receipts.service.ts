import {
  Injectable,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PrismaService } from '@mikrochop/database';
import { AUTH_SERVICE, AUTH_PATTERNS } from '@mikrochop/shared';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ReceiptsService {
  constructor(
    private readonly prisma:  PrismaService,
    private readonly config:  ConfigService,
    @Inject(AUTH_SERVICE) private readonly authClient: ClientProxy,
  ) {}

  async list(tenantId: string, query?: {
    page?: string; limit?: string; status?: string; customerId?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = { tenantId };

    if (query?.status)     where.status     = query.status;
    if (query?.customerId) where.customerId = query.customerId;

    const [data, total] = await Promise.all([
      this.prisma.receipt.findMany({
        where,
        skip,
        take:    limit,
        orderBy: { issuedAt: 'desc' },
        include: {
          customer: { select: { id: true, fullName: true } },
          order:    { select: { id: true, orderNumber: true } },
        },
      }),
      this.prisma.receipt.count({ where }),
    ]);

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

  async get(tenantId: string, receiptId: string) {
    const receipt = await this.prisma.receipt.findFirst({
      where:   { id: receiptId, tenantId },
      include: {
        customer: true,
        order:    { include: { payments: true } },
        items:    { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }

  async generate(tenantId: string, orderId: string) {
    // Idempotent — return existing if already generated
    const existing = await this.prisma.receipt.findUnique({
      where: { orderId },
    });
    if (existing) return existing;

    // Accept any paid/active order — not just COMPLETED ones, since receipt
    // should be issued at payment time, before the kitchen finishes.
    const order = await this.prisma.order.findFirst({
      where:   { id: orderId, tenantId },
      include: { items: true, customer: true, payments: { where: { status: 'COMPLETED' } } },
    });
    if (!order) throw new NotFoundException('Order not found');

    // Total actually paid (sum of completed payment rows)
    const amountPaid = order.payments.reduce(
      (sum, p) => sum + Number(p.amount), 0,
    );

    // Atomically increment receipt counter
    const updatedTenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data:  { receiptCounter: { increment: 1 } },
    });

    const receiptNumber = `REC-${String(updatedTenant.receiptCounter).padStart(5, '0')}`;
    const now = new Date();

    const customerEmail = order.customerEmail ?? order.customer?.email ?? null;
    const customerName  = order.customerName  ?? order.customer?.fullName ?? 'Guest';

    const receipt = await this.prisma.receipt.create({
      data: {
        tenantId,
        orderId,
        customerId:    order.customerId ?? null,
        receiptNumber,
        status:        'PAID',
        paidAt:        now,
        customerName,
        customerEmail,
        customerPhone: order.customerPhone ?? order.customer?.phone ?? null,
        subtotal:      order.subtotal,
        tax:           order.tax,
        discount:      order.discount,
        total:         order.total,
        amountPaid,
        currency:      order.currency,
        items: {
          create: order.items.map((item, i) => ({
            description: item.variantName
              ? `${item.productName} — ${item.variantName}`
              : item.productName,
            quantity:  item.quantity,
            unitPrice: item.unitPrice,
            total:     item.subtotal,
            sortOrder: i,
          })),
        },
      },
      include: { items: true },
    });

    // Send email receipt — fire-and-forget, never blocks the payment flow.
    if (customerEmail) {
      const tenant = await this.prisma.tenant.findUnique({
        where:  { id: tenantId },
        select: { name: true, logo: true },
      });
      const webUrl  = this.config.get<string>('WEB_URL', 'https://app.mikrochop.com');
      const orderUrl = `${webUrl}/orders/${orderId}`;
      const firstName = customerName.split(' ')[0] ?? customerName;

      this.authClient.emit(AUTH_PATTERNS.INTERNAL_SEND_RECEIPT_EMAIL, {
        to:            customerEmail,
        firstName,
        receiptNumber: receipt.receiptNumber,
        orderNumber:   order.orderNumber,
        tenantName:    tenant?.name ?? 'Mikrochop',
        tenantLogo:    tenant?.logo ?? null,
        items:         receipt.items.map((i: any) => ({
          description: i.description,
          quantity:    Number(i.quantity),
          unitPrice:   Number(i.unitPrice),
          total:       Number(i.total),
        })),
        subtotal:  Number(order.subtotal),
        tax:       Number(order.tax),
        total:     Number(order.total),
        currency:  order.currency,
        paidAt:    now.toISOString(),
        orderUrl,
      }).subscribe({ error: () => null });
    }

    return receipt;
  }

  async update(tenantId: string, receiptId: string, data: {
    notes?:  string;
    status?: string;
  }) {
    const receipt = await this.prisma.receipt.findFirst({
      where: { id: receiptId, tenantId },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');

    return this.prisma.receipt.update({
      where: { id: receiptId },
      data:  {
        ...(data.notes  !== undefined && { notes:  data.notes }),
        ...(data.status !== undefined && { status: data.status as any }),
        ...(data.status === 'PAID'    && { paidAt: new Date() }),
      },
    });
  }
}
