import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';
import { randomBytes }   from 'crypto';
import * as argon2       from 'argon2';

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─────────────────────────────────────────────
  // STATS
  // ─────────────────────────────────────────────

  async getStats() {
    const [
      totalTenants,
      activeTenants,
      suspendedTenants,
      totalUsers,
      totalInquiries,
      openTickets,
    ] = await Promise.all([
      this.prisma.tenant.count(),
      this.prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      this.prisma.tenant.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.user.count(),
      this.prisma.inquiry.count(),
      this.prisma.supportTicket.count({
        where: { status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER'] } },
      }),
    ]);

    return {
      totalTenants,
      activeTenants,
      suspendedTenants,
      totalUsers,
      totalInquiries,
      openTickets,
    };
  }

  // ─────────────────────────────────────────────
  // GROWTH
  // ─────────────────────────────────────────────

  async getGrowth(months = 7) {
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

    // All 4 queries (monthly breakdowns + totals) run in parallel — was 2 round-trips
    const [tenantRows, userRows, totalTenants, totalUsers] = await Promise.all([
      this.prisma.$queryRaw<{ month: string; count: bigint }[]>`
        SELECT TO_CHAR(DATE_TRUNC('month', "createdAt"), 'Mon') AS month,
               COUNT(*)::bigint AS count
        FROM "Tenant"
        WHERE "createdAt" >= ${start}
        GROUP BY DATE_TRUNC('month', "createdAt")
        ORDER BY DATE_TRUNC('month', "createdAt")
      `,
      this.prisma.$queryRaw<{ month: string; count: bigint }[]>`
        SELECT TO_CHAR(DATE_TRUNC('month', "createdAt"), 'Mon') AS month,
               COUNT(*)::bigint AS count
        FROM "User"
        WHERE "createdAt" >= ${start}
        GROUP BY DATE_TRUNC('month', "createdAt")
        ORDER BY DATE_TRUNC('month', "createdAt")
      `,
      this.prisma.tenant.count(),
      this.prisma.user.count(),
    ]);

    // Build month labels for last N months
    const labels: string[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(d.toLocaleString('en-US', { month: 'short' }));
    }

    const toMap = (rows: { month: string; count: bigint }[]) =>
      Object.fromEntries(rows.map((r) => [r.month, Number(r.count)]));

    const tenantMap = toMap(tenantRows);
    const userMap   = toMap(userRows);

    // Build arrays — new signups per month
    const tenants = labels.map((m) => tenantMap[m] ?? 0);
    const users   = labels.map((m) => userMap[m]   ?? 0);

    return { labels, tenants, users, totalTenants, totalUsers };
  }

  // ─────────────────────────────────────────────
  // REVENUE
  // ─────────────────────────────────────────────

  async getRevenue(months = 7) {
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

    const rows = await this.prisma.$queryRaw<{ month: string; revenue: number; orders: bigint }[]>`
      SELECT TO_CHAR(DATE_TRUNC('month', "createdAt"), 'Mon') AS month,
             COALESCE(SUM(total), 0)::float                   AS revenue,
             COUNT(*)::bigint                                  AS orders
      FROM "Order"
      WHERE "createdAt" >= ${start}
        AND status NOT IN ('CANCELLED', 'REFUNDED')
      GROUP BY DATE_TRUNC('month', "createdAt")
      ORDER BY DATE_TRUNC('month', "createdAt")
    `;

    const labels: string[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(d.toLocaleString('en-US', { month: 'short' }));
    }

    const revenueMap = Object.fromEntries(rows.map((r) => [r.month, r.revenue]));
    const ordersMap  = Object.fromEntries(rows.map((r) => [r.month, Number(r.orders)]));

    return {
      labels,
      revenue: labels.map((m) => revenueMap[m] ?? 0),
      orders:  labels.map((m) => ordersMap[m]  ?? 0),
    };
  }

  // ─────────────────────────────────────────────
  // ALERTS
  // ─────────────────────────────────────────────

  async getAlerts() {
    const [
      pendingSetup,
      criticalTickets,
      unrespondedInquiries,
      suspendedTenants,
    ] = await Promise.all([
      this.prisma.tenant.count({ where: { status: 'PENDING_SETUP' } }),
      this.prisma.supportTicket.count({ where: { priority: 'URGENT', status: { notIn: ['RESOLVED', 'CLOSED'] } } }),
      this.prisma.inquiry.count({ where: { status: 'NEW', response: null } }),
      this.prisma.tenant.count({ where: { status: 'SUSPENDED' } }),
    ]);

    const alerts: { id: string; severity: 'critical' | 'warning' | 'info'; title: string; description: string; action: string }[] = [];

    if (criticalTickets > 0) alerts.push({
      id: 'urgent-tickets',
      severity: 'critical',
      title: `${criticalTickets} urgent ticket${criticalTickets > 1 ? 's' : ''} need attention`,
      description: 'Critical support tickets require immediate admin response',
      action: 'View tickets',
    });

    if (pendingSetup > 0) alerts.push({
      id: 'pending-setup',
      severity: 'warning',
      title: `${pendingSetup} tenant${pendingSetup > 1 ? 's' : ''} pending setup`,
      description: 'New tenants awaiting onboarding completion before going live',
      action: 'Review tenants',
    });

    if (unrespondedInquiries > 0) alerts.push({
      id: 'open-inquiries',
      severity: 'warning',
      title: `${unrespondedInquiries} unanswered inquiry${unrespondedInquiries > 1 ? 's' : ''}`,
      description: 'Contact form submissions with no admin response yet',
      action: 'Review inquiries',
    });

    if (suspendedTenants > 0) alerts.push({
      id: 'suspended',
      severity: 'info',
      title: `${suspendedTenants} suspended tenant${suspendedTenants > 1 ? 's' : ''}`,
      description: 'Tenants currently suspended and unable to accept orders',
      action: 'View tenants',
    });

    return { alerts };
  }

  // ─────────────────────────────────────────────
  // HEALTH  (lightweight DB ping — gateway adds service-level info)
  // ─────────────────────────────────────────────

  async getHealth() {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const latency = Date.now() - start;
      return { db: { status: 'operational', latency: `${latency}ms` } };
    } catch {
      return { db: { status: 'down', latency: null } };
    }
  }

  // ─────────────────────────────────────────────
  // ORDERS
  // ─────────────────────────────────────────────

  async listOrders(query?: {
    page?: number; limit?: number; search?: string;
    status?: string; tenantId?: string; type?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.status)   where.status   = query.status;
    if (query?.tenantId) where.tenantId = query.tenantId;
    if (query?.type)     where.type     = query.type;
    if (query?.search) {
      where.OR = [
        { orderNumber:    { contains: query.search, mode: 'insensitive' } },
        { customerName:   { contains: query.search, mode: 'insensitive' } },
        { customerEmail:  { contains: query.search, mode: 'insensitive' } },
        { tenant: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tenant:   { select: { id: true, name: true, slug: true } },
          payments: { select: { id: true, status: true, method: true, amount: true } },
          _count:   { select: { items: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where:   { id: orderId },
      include: {
        tenant:   { select: { id: true, name: true, slug: true } },
        items:    {
          include: { product: { select: { id: true, name: true } } },
        },
        payments: true,
        receipt:  { select: { id: true, createdAt: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  // ─────────────────────────────────────────────
  // PAYMENTS / TRANSACTIONS
  // ─────────────────────────────────────────────

  async listPayments(query?: {
    page?: number; limit?: number; search?: string;
    status?: string; tenantId?: string; method?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.status)   where.status = query.status;
    if (query?.method)   where.method = query.method;
    if (query?.tenantId) where.order  = { tenantId: query.tenantId };
    if (query?.search) {
      where.OR = [
        { transactionId: { contains: query.search, mode: 'insensitive' } },
        { provider:      { contains: query.search, mode: 'insensitive' } },
        { order: { orderNumber:  { contains: query.search, mode: 'insensitive' } } },
        { order: { customerName: { contains: query.search, mode: 'insensitive' } } },
        { order: { tenant: { name: { contains: query.search, mode: 'insensitive' } } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.payment.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            select: {
              id: true, orderNumber: true,
              customerName: true, customerEmail: true,
              tenant: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getPayment(paymentId: string) {
    const payment = await this.prisma.payment.findUnique({
      where:   { id: paymentId },
      include: {
        order: {
          include: {
            tenant: { select: { id: true, name: true, slug: true } },
            items:  { select: { id: true, productName: true, quantity: true, subtotal: true } },
          },
        },
      },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  // ─────────────────────────────────────────────
  // PRODUCTS (cross-tenant)
  // ─────────────────────────────────────────────

  async listProducts(query?: {
    page?: number; limit?: number; search?: string; status?: string;
    tenantId?: string; categoryId?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 50);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.search) {
      where.OR = [
        { name:        { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query?.status)     where.status     = query.status;
    if (query?.tenantId)   where.tenantId   = query.tenantId;
    if (query?.categoryId) where.categoryId = query.categoryId;

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tenant:   { select: { id: true, name: true, slug: true } },
          category: { select: { id: true, name: true } },
          images:   { take: 1, select: { url: true } },
          _count:   { select: { orderItems: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getProduct(productId: string) {
    const product = await this.prisma.product.findUnique({
      where:   { id: productId },
      include: {
        tenant:   { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true } },
        images:   true,
        variants: true,
        _count:   { select: { orderItems: true } },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  // ─────────────────────────────────────────────
  // REVIEWS (cross-tenant)
  // ─────────────────────────────────────────────

  async listReviews(query?: {
    page?: number; limit?: number; search?: string;
    tenantId?: string; status?: string; rating?: number;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 50);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.tenantId) where.tenantId = query.tenantId;
    if (query?.rating)   where.rating   = Number(query.rating);
    if (query?.status === 'hidden')    where.isVisible = false;
    else if (query?.status === 'visible') where.isVisible = true;
    else if (query?.status === 'flagged') where.reportCount = { gt: 0 };

    if (query?.search) {
      where.OR = [
        { comment: { contains: query.search, mode: 'insensitive' } },
        { user:    { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.review.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tenant: { select: { id: true, name: true, slug: true } },
          user:   { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
          order:  { select: { id: true, orderNumber: true } },
          images: { take: 1, select: { url: true } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getReview(reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where:   { id: reviewId },
      include: {
        tenant: { select: { id: true, name: true, slug: true } },
        user:   { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
        order:  { select: { id: true, orderNumber: true } },
        images: true,
      },
    });
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }

  async updateReview(reviewId: string, data: { isVisible?: boolean; reply?: string }) {
    return this.prisma.review.update({
      where: { id: reviewId },
      data,
    });
  }

  // ─────────────────────────────────────────────
  // SUPPLIERS (cross-tenant)
  // ─────────────────────────────────────────────

  async listSuppliers(query?: {
    page?: number; limit?: number; search?: string;
    tenantId?: string; status?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 50);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.tenantId)           where.tenantId = query.tenantId;
    if (query?.status === 'ACTIVE') where.isActive = true;
    if (query?.status === 'INACTIVE') where.isActive = false;

    if (query?.search) {
      where.OR = [
        { name:          { contains: query.search, mode: 'insensitive' } },
        { contactPerson: { contains: query.search, mode: 'insensitive' } },
        { email:         { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where, skip, take: limit,
        orderBy: { name: 'asc' },
        include: {
          tenant:      { select: { id: true, name: true, slug: true } },
          ingredients: { select: { id: true, name: true }, take: 5 },
          _count:      { select: { ingredients: true } },
        },
      }),
      this.prisma.supplier.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getSupplier(supplierId: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where:   { id: supplierId },
      include: {
        tenant:      { select: { id: true, name: true, slug: true } },
        ingredients: { select: { id: true, name: true, unit: true, currentStock: true } },
        _count:      { select: { ingredients: true } },
      },
    });
    if (!supplier) throw new NotFoundException('Supplier not found');
    return supplier;
  }

  // ─────────────────────────────────────────────
  // CATEGORIES (cross-tenant)
  // ─────────────────────────────────────────────

  async listCategories(query?: {
    page?: number; limit?: number; search?: string; tenantId?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 100);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.search) {
      where.OR = [
        { name:        { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query?.tenantId) where.tenantId = query.tenantId;

    const [data, total] = await Promise.all([
      this.prisma.category.findMany({
        where, skip, take: limit,
        orderBy: { sortOrder: 'asc' },
        include: {
          tenant: { select: { id: true, name: true, slug: true } },
          _count:  { select: { products: true } },
        },
      }),
      this.prisma.category.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getCategory(categoryId: string) {
    const category = await this.prisma.category.findUnique({
      where:   { id: categoryId },
      include: {
        tenant:   { select: { id: true, name: true, slug: true } },
        products: { take: 10, select: { id: true, name: true, price: true, status: true } },
        _count:   { select: { products: true } },
      },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  // ─────────────────────────────────────────────
  // INGREDIENTS (cross-tenant)
  // ─────────────────────────────────────────────

  async listIngredients(query?: {
    page?: number; limit?: number; search?: string; tenantId?: string; supplierId?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 100);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.search) {
      where.name = { contains: query.search, mode: 'insensitive' };
    }
    if (query?.tenantId)    where.tenantId    = query.tenantId;
    if (query?.supplierId)  where.supplierId  = query.supplierId;

    const [data, total] = await Promise.all([
      this.prisma.ingredient.findMany({
        where, skip, take: limit,
        orderBy: { name: 'asc' },
        include: {
          tenant:   { select: { id: true, name: true, slug: true } },
          supplier: { select: { id: true, name: true } },
          _count:   { select: { products: true } },
        },
      }),
      this.prisma.ingredient.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getIngredient(ingredientId: string) {
    const ingredient = await this.prisma.ingredient.findUnique({
      where:   { id: ingredientId },
      include: {
        tenant:   { select: { id: true, name: true, slug: true } },
        supplier: { select: { id: true, name: true } },
        products: { take: 10, include: { product: { select: { id: true, name: true } } } },
        _count:   { select: { products: true } },
      },
    });
    if (!ingredient) throw new NotFoundException('Ingredient not found');
    return ingredient;
  }

  // ─────────────────────────────────────────────
  // TENANTS
  // ─────────────────────────────────────────────

  async createTenant(data: {
    name: string; slug: string; ownerId?: string; ownerEmail?: string;
    description?: string; businessType?: string;
    email?: string; phone?: string; website?: string;
    street?: string; city?: string; state?: string; country?: string;
    timezone?: string; currency?: string; locale?: string;
    latitude?: number; longitude?: number;
    enableDineIn?: boolean; enableTakeaway?: boolean;
    enableDelivery?: boolean; enablePickup?: boolean;
    deliveryRadius?: number; deliveryFee?: number; minOrderAmount?: number;
    avgPrepMinutes?: number; taxId?: string; status?: string;
    createdBy?: string;
  }) {
    // Validate slug is unique
    const slugExists = await this.prisma.tenant.findUnique({ where: { slug: data.slug } });
    if (slugExists) throw new ConflictException(`Slug "${data.slug}" is already in use`);

    // Resolve ownerId — if not provided, find or create a user by ownerEmail
    let ownerId = data.ownerId;
    if (!ownerId && data.ownerEmail) {
      const existing = await this.prisma.user.findUnique({ where: { email: data.ownerEmail } });
      if (existing) {
        ownerId = existing.id;
      } else {
        // Create a placeholder user — they'll set password via invite flow later
        const newUser = await this.prisma.user.create({
          data: {
            email:     data.ownerEmail,
            firstName: data.name,
            status:    'ACTIVE',
            role:      'USER',
          },
        });
        ownerId = newUser.id;
      }
    }
    if (!ownerId) throw new BadRequestException('Either ownerId or ownerEmail is required');

    const tenant = await this.prisma.tenant.create({
      data: {
        name:           data.name,
        slug:           data.slug,
        ownerId,
        description:    data.description    ?? null,
        businessType:   (data.businessType as any) ?? 'RESTAURANT',
        email:          data.email          ?? null,
        phone:          data.phone          ?? null,
        website:        data.website        ?? null,
        street:         data.street         ?? null,
        city:           data.city           ?? null,
        state:          data.state          ?? null,
        country:        data.country        ?? 'NG',
        timezone:       data.timezone       ?? 'Africa/Lagos',
        currency:       data.currency       ?? 'NGN',
        latitude:       data.latitude       ?? null,
        longitude:      data.longitude      ?? null,
        enableDineIn:   data.enableDineIn   ?? true,
        enableTakeaway: data.enableTakeaway ?? true,
        minOrderAmount: data.minOrderAmount ?? null,
        avgPrepMinutes: data.avgPrepMinutes ?? null,
        status:         (data.status as any) ?? 'PENDING_SETUP',
      },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    await this.auditLog({
      tenantId: tenant.id, userId: data.createdBy,
      action: 'CREATE', entity: 'Tenant', entityId: tenant.id,
      after: { name: tenant.name, slug: tenant.slug },
    });

    this.logger.log(`Tenant created: ${tenant.slug} by ${data.createdBy}`);
    return { message: 'Tenant created successfully', tenant };
  }

  async listTenants(query?: {
    page?: number; limit?: number; search?: string; status?: string;
    businessType?: string; city?: string;
    enableDineIn?: boolean; enableTakeaway?: boolean;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.search) {
      where.OR = [
        { name:  { contains: query.search, mode: 'insensitive' } },
        { slug:  { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { city:  { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query?.status)         where.status         = query.status;
    if (query?.businessType)   where.businessType   = query.businessType;
    if (query?.city)           where.city           = { contains: query.city, mode: 'insensitive' };
    if (query?.enableDineIn)   where.enableDineIn   = true;
    if (query?.enableTakeaway) where.enableTakeaway = true;

    const [data, total] = await Promise.all([
      this.prisma.tenant.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          owner: {
            select: { id: true, firstName: true, lastName: true, email: true, phone: true },
          },
          _count: {
            select: { members: true, products: true, orders: true, reviews: true, customers: true },
          },
        },
      }),
      this.prisma.tenant.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getTenant(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where:   { id: tenantId },
      include: {
        owner: {
          select: {
            id: true, firstName: true, lastName: true,
            email: true, phone: true, avatar: true,
          },
        },
        _count: {
          select: {
            members: true, products: true, orders: true, reviews: true,
            customers: true, suppliers: true, expenses: true, receipts: true,
          },
        },
      },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async updateTenant(tenantId: string, data: any, updatedBy?: string) {
    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data,
    });

    await this.auditLog({
      tenantId, userId: updatedBy,
      action: 'UPDATE', entity: 'Tenant', entityId: tenantId,
      after: data,
    });

    return { message: 'Tenant updated', tenant };
  }

  async suspendTenant(tenantId: string, reason?: string, suspendedBy?: string) {
    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data:  { status: 'SUSPENDED' },
    });

    await this.auditLog({
      tenantId, userId: suspendedBy,
      action: 'SUSPEND', entity: 'Tenant', entityId: tenantId,
      after: { status: 'SUSPENDED', reason: reason ?? null },
    });

    this.logger.log(`Tenant suspended: ${tenantId} by ${suspendedBy}`);
    return { message: 'Tenant suspended successfully', tenant };
  }

  async reactivateTenant(tenantId: string, reactivatedBy?: string) {
    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data:  { status: 'ACTIVE' },
    });

    await this.auditLog({
      tenantId, userId: reactivatedBy,
      action: 'REACTIVATE', entity: 'Tenant', entityId: tenantId,
      after: { status: 'ACTIVE' },
    });

    this.logger.log(`Tenant reactivated: ${tenantId} by ${reactivatedBy}`);
    return { message: 'Tenant reactivated successfully', tenant };
  }

  async deleteTenant(tenantId: string, deletedBy?: string) {
    // Soft delete — set status to DELETED
    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data:  { status: 'DELETED' as any },
    });

    await this.auditLog({
      tenantId, userId: deletedBy,
      action: 'DELETE', entity: 'Tenant', entityId: tenantId,
      after: { status: 'DELETED' },
    });

    this.logger.warn(`Tenant deleted: ${tenantId} by ${deletedBy}`);
    return { message: 'Tenant deleted', tenant };
  }

  // ─────────────────────────────────────────────
  // ADMIN TEAM
  // ─────────────────────────────────────────────

  async listTeam(query?: { page?: number; limit?: number; adminRole?: string; isActive?: boolean }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.adminRole !== undefined) where.adminRole = query.adminRole;
    if (query?.isActive  !== undefined) where.isActive  = query.isActive;

    const [data, total] = await Promise.all([
      this.prisma.adminProfile.findMany({
        where, skip, take: limit,
        orderBy: { joinedAt: 'desc' },
        include: {
          user: {
            select: {
              id: true, firstName: true, lastName: true,
              email: true, phone: true, avatar: true,
            },
          },
        },
      }),
      this.prisma.adminProfile.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getTeamMember(memberId: string) {
    const member = await this.prisma.adminProfile.findUnique({
      where:   { id: memberId },
      include: {
        user: {
          select: {
            id: true, firstName: true, lastName: true,
            email: true, phone: true, avatar: true, createdAt: true,
          },
        },
      },
    });
    if (!member) throw new NotFoundException('Team member not found');
    return member;
  }

  async inviteTeamMember(
    invitedBy: string,
    data: { email: string; adminRole: string; title?: string },
  ) {
    const existing = await this.prisma.adminInvite.findFirst({
      where: { email: data.email, status: 'PENDING' },
    });
    if (existing) throw new ConflictException('Active invite already exists for this email');

    const token     = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours

    const invite = await this.prisma.adminInvite.create({
      data: {
        email:     data.email,
        adminRole: data.adminRole as any,
        title:     data.title ?? null,
        token,
        invitedBy,
        expiresAt,
      },
    });

    this.logger.log(`Admin invite sent: ${data.email} by ${invitedBy}`);
    return { message: 'Invite sent', invite };
  }

  async acceptTeamInvite(token: string, password: string) {
    const invite = await this.prisma.adminInvite.findUnique({ where: { token } });
    if (!invite)                       throw new NotFoundException('Invite not found');
    if (invite.status !== 'PENDING')   throw new BadRequestException('Invite is no longer valid');
    if (invite.expiresAt < new Date()) throw new BadRequestException('Invite has expired');

    const existingUser = await this.prisma.user.findUnique({ where: { email: invite.email } });
    if (existingUser) throw new ConflictException('User already exists');

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4,
    });

    await this.prisma.$transaction([
      this.prisma.user.create({
        data: {
          email:         invite.email,
          passwordHash,
          firstName:     'Admin',
          lastName:      'User',
          emailVerified: true,
          role:          'ADMIN',
          adminProfile: {
            create: {
              adminRole: invite.adminRole,
              title:     invite.title ?? null,
              invitedBy: invite.invitedBy,
            },
          },
        },
      }),
      this.prisma.adminInvite.update({
        where: { id: invite.id },
        data:  { status: 'ACCEPTED', acceptedAt: new Date() },
      }),
    ]);

    this.logger.log(`Admin invite accepted: ${invite.email}`);
    return { message: 'Account created successfully' };
  }
  async revokeTeamInvite(inviteId: string, revokedBy: string) {
    const invite = await this.prisma.adminInvite.findUnique({ where: { id: inviteId } });
    if (!invite) throw new NotFoundException('Invite not found');

    await this.prisma.adminInvite.update({
      where: { id: inviteId },
      data:  { status: 'REVOKED' as any },
    });

    this.logger.warn(`Admin invite revoked: ${inviteId} by ${revokedBy}`);
    return { message: 'Invite revoked' };
  }

  async updateTeamMember(memberId: string, data: any, updatedBy: string) {
    const member = await this.prisma.adminProfile.findUnique({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Team member not found');

    this.logger.log(`Admin member updated: ${memberId} by ${updatedBy}`);
    return this.prisma.adminProfile.update({
      where: { id: memberId },
      data,
    });
  }

  async deactivateTeamMember(memberId: string, deactivatedBy: string) {
    const member = await this.prisma.adminProfile.findUnique({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Team member not found');

    await this.prisma.adminProfile.update({
      where: { id: memberId },
      data:  { isActive: false },
    });

    this.logger.warn(`Admin deactivated: ${memberId} by ${deactivatedBy}`);
    return { message: 'Team member deactivated' };
  }

  // ─────────────────────────────────────────────
  // INQUIRIES
  // ─────────────────────────────────────────────

  async createInquiry(data: {
    type:      string;
    name:      string;
    email:     string;
    phone?:    string;
    company?:  string;
    subject?:  string;
    message:   string;
    tenantId?: string;
  }) {
    const inquiry = await this.prisma.inquiry.create({
      data: {
        type:     data.type as any,
        name:     data.name,
        email:    data.email,
        phone:    data.phone     ?? null,
        company:  data.company   ?? null,
        subject:  data.subject   ?? null,
        message:  data.message,
        tenantId: data.tenantId  ?? null,
      },
    });

    this.logger.log(`Inquiry created: ${inquiry.id} from ${data.email}`);
    return { message: 'Inquiry submitted', inquiry };
  }

  async listInquiries(query?: {
    page?: number; limit?: number; type?: string;
    status?: string; search?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.type)   where.type   = query.type;
    if (query?.status) where.status = query.status;
    if (query?.search) {
      where.OR = [
        { name:    { contains: query.search, mode: 'insensitive' } },
        { email:   { contains: query.search, mode: 'insensitive' } },
        { company: { contains: query.search, mode: 'insensitive' } },
        { subject: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.inquiry.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.inquiry.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getInquiry(inquiryId: string) {
    const inquiry = await this.prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!inquiry) throw new NotFoundException('Inquiry not found');
    return inquiry;
  }

  async assignInquiry(inquiryId: string, assignedTo: string) {
    const inquiry = await this.prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!inquiry) throw new NotFoundException('Inquiry not found');

    return this.prisma.inquiry.update({
      where: { id: inquiryId },
      data:  { assignedTo },
    });
  }

  async respondToInquiry(inquiryId: string, response: string, respondedBy: string) {
    const inquiry = await this.prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!inquiry) throw new NotFoundException('Inquiry not found');

    const updated = await this.prisma.inquiry.update({
      where: { id: inquiryId },
      data:  { response, status: 'RESPONDED' as any, resolvedAt: new Date() },
    });

    return { message: 'Response sent', inquiry: updated };
  }

  async updateInquiryStatus(inquiryId: string, status: string) {
    const inquiry = await this.prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!inquiry) throw new NotFoundException('Inquiry not found');

    return this.prisma.inquiry.update({
      where: { id: inquiryId },
      data:  { status: status as any },
    });
  }

  // ─────────────────────────────────────────────
  // SUPPORT TICKETS
  // ─────────────────────────────────────────────

  async createTicket(data: {
    userId:    string;
    tenantId?: string;
    subject:   string;
    message:   string;
    category?: string;
    priority?: string;
  }) {
    const count        = await this.prisma.supportTicket.count();
    const ticketNumber = `TKT-${String(count + 1).padStart(5, '0')}`;

    const ticket = await this.prisma.supportTicket.create({
      data: {
        ticketNumber,
        userId:   data.userId,
        tenantId: data.tenantId ?? null,
        subject:  data.subject,
        category: data.category ?? null,
        priority: (data.priority as any) ?? 'NORMAL',
        messages: {
          create: {
            authorId:   data.userId,
            body:       data.message,
            isInternal: false,
          },
        },
      },
      include: { messages: true },
    });

    this.logger.log(`Ticket created: ${ticket.ticketNumber} by ${data.userId}`);
    return { message: 'Ticket created', ticket };
  }

  async listTickets(payload: {
    scope?:    'admin' | 'tenant';
    tenantId?: string;
    userId?:   string;
    query?:    any;
  }) {
    const page  = Number(payload.query?.page  ?? 1);
    const limit = Number(payload.query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (payload.scope === 'tenant') {
      // Tenant sees only their tickets
      where.tenantId = payload.tenantId;
      where.userId   = payload.userId;
    } else {
      // Admin can filter freely
      if (payload.query?.status)   where.status   = payload.query.status;
      if (payload.query?.priority) where.priority  = payload.query.priority;
      if (payload.query?.tenantId) where.tenantId  = payload.query.tenantId;
      if (payload.query?.assignedTo) where.assignedTo = payload.query.assignedTo;
    }

    const [data, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { messages: true } },
        },
      }),
      this.prisma.supportTicket.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getTicket(payload: {
    ticketId:  string;
    scope?:    'admin' | 'tenant';
    tenantId?: string;
    userId?:   string;
  }) {
    const where: any = { id: payload.ticketId };

    // Enforce tenant ownership
    if (payload.scope === 'tenant') {
      where.tenantId = payload.tenantId;
      where.userId   = payload.userId;
    }

    const ticket = await this.prisma.supportTicket.findFirst({
      where,
      include: {
        messages: {
          where:   payload.scope === 'tenant' ? { isInternal: false } : {},
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }

  async assignTicket(ticketId: string, assignedTo: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data:  { assignedTo, status: 'IN_PROGRESS' as any },
    });

    return { message: 'Ticket assigned', ticket: updated };
  }

  async updateTicketStatus(ticketId: string, status: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data:  { status: status as any },
    });
  }

  async updateTicketPriority(ticketId: string, priority: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data:  { priority: priority as any },
    });
  }

  async closeTicket(ticketId: string, closedBy: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    this.logger.log(`Ticket closed: ${ticketId} by ${closedBy}`);
    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data:  { status: 'CLOSED' as any, closedAt: new Date() },
    });
  }

  async listTicketMessages(payload: {
    ticketId:  string;
    scope?:    'admin' | 'tenant';
    tenantId?: string;
    userId?:   string;
  }) {
    // Verify access
    const ticketWhere: any = { id: payload.ticketId };
    if (payload.scope === 'tenant') {
      ticketWhere.tenantId = payload.tenantId;
      ticketWhere.userId   = payload.userId;
    }

    const ticket = await this.prisma.supportTicket.findFirst({ where: ticketWhere });
    if (!ticket) throw new NotFoundException('Ticket not found');

    return this.prisma.supportMessage.findMany({
      where: {
        ticketId:   payload.ticketId,
        // Tenant scope: hide internal notes
        ...(payload.scope === 'tenant' && { isInternal: false }),
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addTicketMessage(payload: {
    ticketId:   string;
    authorId:   string;
    body:       string;
    isInternal: boolean;
    tenantId?:  string;
    scope?:     'admin' | 'tenant';
  }) {
    // Verify access if tenant scope
    if (payload.scope === 'tenant') {
      const ticket = await this.prisma.supportTicket.findFirst({
        where: { id: payload.ticketId, tenantId: payload.tenantId },
      });
      if (!ticket) throw new NotFoundException('Ticket not found');
    }

    const message = await this.prisma.supportMessage.create({
      data: {
        ticketId:   payload.ticketId,
        authorId:   payload.authorId,
        body:       payload.body,
        isInternal: payload.isInternal,
      },
    });

    // A tenant reply puts the ball back in the support team's court.
    // SupportTicketStatus has no WAITING_ON_SUPPORT value, so use IN_PROGRESS
    // (the ticket is active and needs the team to look again).
    if (payload.scope === 'tenant') {
      await this.prisma.supportTicket.update({
        where: { id: payload.ticketId },
        data:  { status: 'IN_PROGRESS', updatedAt: new Date() },
      });
    }

    return { message: 'Message added', supportMessage: message };
  }

  // ─────────────────────────────────────────────
  // ANNOUNCEMENTS
  // ─────────────────────────────────────────────

  async listAnnouncements(query?: {
    page?: number; limit?: number; status?: string; target?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.status) where.status = query.status;
    if (query?.target) where.target = query.target;

    const [data, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { reads: true } } },
      }),
      this.prisma.announcement.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getAnnouncement(announcementId: string) {
    const a = await this.prisma.announcement.findUnique({
      where:   { id: announcementId },
      include: { _count: { select: { reads: true } } },
    });
    if (!a) throw new NotFoundException('Announcement not found');
    return a;
  }

  async createAnnouncement(createdBy: string, data: {
    title:      string;
    body:       string;
    target?:    string;
    publishAt?: string;
    expiresAt?: string;
  }) {
    return this.prisma.announcement.create({
      data: {
        title:     data.title,
        body:      data.body,
        target:    (data.target as any) ?? 'ALL',
        status:    'DRAFT',
        createdBy,
        publishAt: data.publishAt ? new Date(data.publishAt) : null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      },
    });
  }

  async updateAnnouncement(announcementId: string, data: any) {
    const a = await this.prisma.announcement.findUnique({ where: { id: announcementId } });
    if (!a) throw new NotFoundException('Announcement not found');

    return this.prisma.announcement.update({
      where: { id: announcementId },
      data:  {
        ...data,
        ...(data.publishAt && { publishAt: new Date(data.publishAt) }),
        ...(data.expiresAt && { expiresAt: new Date(data.expiresAt) }),
      },
    });
  }

  async deleteAnnouncement(announcementId: string) {
    const a = await this.prisma.announcement.findUnique({ where: { id: announcementId } });
    if (!a) throw new NotFoundException('Announcement not found');

    await this.prisma.announcement.delete({ where: { id: announcementId } });
    return { message: 'Announcement deleted' };
  }

  async markAnnouncementRead(announcementId: string, tenantId: string) {
    await this.prisma.tenantAnnouncementRead.upsert({
      where:  { announcementId_tenantId: { announcementId, tenantId } },
      create: { announcementId, tenantId },
      update: { readAt: new Date() },
    });
    return { message: 'Marked as read' };
  }

  // ─────────────────────────────────────────────
  // AUDIT LOGS
  // ─────────────────────────────────────────────

  async listAuditLogs(query?: {
    page?: number; limit?: number; tenantId?: string;
    userId?: string; entity?: string; action?: string;
    from?: string; to?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 50);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.tenantId) where.tenantId = query.tenantId;
    if (query?.userId)   where.userId   = query.userId;
    if (query?.entity)   where.entity   = query.entity;
    if (query?.action)   where.action   = query.action;
    if (query?.from || query?.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(query.from);
      if (query.to)   where.createdAt.lte = new Date(query.to);
    }

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getAuditLog(auditId: string) {
    const log = await this.prisma.auditLog.findUnique({
      where:   { id: auditId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
    if (!log) throw new NotFoundException('Audit log not found');
    return log;
  }

  // ─────────────────────────────────────────────
  // PLATFORM USER MANAGEMENT
  // ─────────────────────────────────────────────

  async createUser(data: {
    firstName: string; lastName?: string; email?: string; phone?: string;
    username?: string; role?: string; status?: string;
    street?: string; city?: string; state?: string; country?: string; postalCode?: string;
    tenantId?: string; tenantRole?: string; position?: string;
    sendInvite?: boolean; welcomeMessage?: string;
    createdBy?: string;
  }) {
    if (!data.email && !data.phone) throw new BadRequestException('Email or phone is required');

    if (data.email) {
      const exists = await this.prisma.user.findUnique({ where: { email: data.email } });
      if (exists) throw new ConflictException(`User with email "${data.email}" already exists`);
    }

    const user = await this.prisma.user.create({
      data: {
        firstName: data.firstName,
        lastName:  data.lastName  ?? null,
        email:     data.email     ?? null,
        phone:     data.phone     ?? null,
        username:  data.username  ?? null,
        role:      (data.role as any)   ?? 'USER',
        status:    (data.status as any) ?? 'ACTIVE',
      },
    });

    // Optional: add address
    if (data.city || data.street) {
      await this.prisma.address.create({
        data: {
          userId:     user.id,
          street:     data.street  ?? '',
          city:       data.city    ?? '',
          state:      data.state   ?? null,
          country:    data.country ?? 'NG',
          postalCode: data.postalCode ?? null,
          isDefault:  true,
        },
      });
    }

    // Optional: add to tenant
    if (data.tenantId && data.tenantRole) {
      await this.prisma.tenantMember.create({
        data: {
          tenantId: data.tenantId,
          userId:   user.id,
          role:     (data.tenantRole as any) ?? 'STAFF',
          position: data.position ?? null,
          status:   'ACTIVE',
        },
      });
    }

    await this.auditLog({
      userId: data.createdBy,
      action: 'CREATE', entity: 'User', entityId: user.id,
      after: { email: user.email, role: user.role },
    });

    this.logger.log(`User created: ${user.email ?? user.phone} by ${data.createdBy}`);
    return { message: 'User created successfully', user };
  }

  async listUsers(query?: {
    page?: number; limit?: number; search?: string;
    role?: string; status?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.role)   where.role   = query.role;
    if (query?.status) where.status = query.status;
    if (query?.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName:  { contains: query.search, mode: 'insensitive' } },
        { email:     { contains: query.search, mode: 'insensitive' } },
        { phone:     { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, firstName: true, lastName: true,
          email: true, phone: true, avatar: true,
          role: true, status: true, provider: true,
          emailVerified: true, phoneVerified: true,
          lastLoginAt: true, createdAt: true,
          memberships: {
            take: 1,
            orderBy: { joinedAt: 'desc' },
            select: {
              role: true, position: true, status: true,
              tenant: { select: { id: true, name: true, slug: true } },
            },
          },
          _count: { select: { memberships: true, orders: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where:  { id: userId },
      select: {
        id: true, firstName: true, lastName: true,
        email: true, phone: true, avatar: true,
        role: true, status: true, provider: true,
        emailVerified: true, phoneVerified: true,
        lastLoginAt: true, lastLoginIp: true, createdAt: true,
        adminProfile: true,
        memberships: {
          include: {
            tenant: { select: { id: true, name: true, slug: true } },
          },
        },
        _count: { select: { orders: true, reviews: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async suspendUser(userId: string, reason?: string, suspendedBy?: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data:  { status: 'SUSPENDED' },
    });

    await this.auditLog({
      userId: suspendedBy,
      action: 'SUSPEND', entity: 'User', entityId: userId,
      after: { status: 'SUSPENDED', reason: reason ?? null },
    });

    return { message: 'User suspended', user };
  }

  async banUser(userId: string, reason?: string, bannedBy?: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data:  { status: 'BANNED' },
    });

    await this.auditLog({
      userId: bannedBy,
      action: 'BAN', entity: 'User', entityId: userId,
      after: { status: 'BANNED', reason: reason ?? null },
    });

    return { message: 'User banned', user };
  }

  async reactivateUser(userId: string, reactivatedBy?: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data:  { status: 'ACTIVE' },
    });

    await this.auditLog({
      userId: reactivatedBy,
      action: 'REACTIVATE', entity: 'User', entityId: userId,
      after: { status: 'ACTIVE' },
    });

    return { message: 'User reactivated', user };
  }

  // ─────────────────────────────────────────────
  // RECEIPTS (cross-tenant)
  // ─────────────────────────────────────────────

  async listReceipts(query?: {
    page?: number; limit?: number; search?: string;
    tenantId?: string; status?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = {};

    if (query?.tenantId) where.tenantId = query.tenantId;
    if (query?.status)   where.status   = query.status;
    if (query?.search) {
      where.OR = [
        { receiptNumber:  { contains: query.search, mode: 'insensitive' } },
        { customerName:   { contains: query.search, mode: 'insensitive' } },
        { customerEmail:  { contains: query.search, mode: 'insensitive' } },
        { order: { orderNumber: { contains: query.search, mode: 'insensitive' } } },
        { tenant: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.receipt.findMany({
        where, skip, take: limit,
        orderBy: { issuedAt: 'desc' },
        include: {
          tenant: { select: { id: true, name: true, slug: true } },
          order:  { select: { id: true, orderNumber: true, type: true, source: true } },
        },
      }),
      this.prisma.receipt.count({ where }),
    ]);

    return {
      data,
      meta: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async getReceipt(receiptId: string) {
    const receipt = await this.prisma.receipt.findUnique({
      where:   { id: receiptId },
      include: {
        tenant:  { select: { id: true, name: true, slug: true, logo: true } },
        order:   { select: { id: true, orderNumber: true, type: true, source: true, createdAt: true } },
        items:   { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }

  // ─────────────────────────────────────────────
  // PRIVATE HELPERS
  // ─────────────────────────────────────────────

  private async auditLog(data: {
    userId?:   string | null;
    tenantId?: string | null;
    action:    string;
    entity:    string;
    entityId?: string;
    before?:   any;
    after?:    any;
  }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId:   data.userId   ?? null,
          tenantId: data.tenantId ?? null,
          action:   data.action   as any,
          entity:   data.entity,
          entityId: data.entityId ?? null,
          before:   data.before   ?? undefined,
          after:    data.after    ?? undefined,
        },
      });
    } catch (error) {
      // Audit log failure should never break the main operation
      this.logger.error('Failed to write audit log', error);
    }
  }
}