import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';

@Injectable()
export class TenantService {
  private readonly logger = new Logger(TenantService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─── Default dashboard ────────────────────────────────────────

  private _emptyDashboard() {
    return {
      today:               { orders: 0, revenue: 0 },
      month:               { orders: 0, revenue: 0 },
      pendingOrders:       0,
      totalProducts:       0,
      totalCustomers:      0,
      lowStockIngredients: 0,
      recentOrders:        [],
    };
  }

  // ─── Resolve helpers ──────────────────────────────────────────

  async resolveTenantId(tenantIdOrSlug: string): Promise<string> {
    const isId = tenantIdOrSlug.length > 20;
    if (isId) return tenantIdOrSlug;

    const tenant = await this.prisma.tenant.findUnique({
      where:  { slug: tenantIdOrSlug },
      select: { id: true, status: true },
    });

    if (!tenant) {
      throw new NotFoundException(
        `Tenant with slug "${tenantIdOrSlug}" not found`,
      );
    }
    if (tenant.status === 'SUSPENDED') {
      throw new NotFoundException('This store is currently unavailable');
    }

    return tenant.id;
  }

  async resolveTenant(tenantIdOrSlug: string) {
    const isId = tenantIdOrSlug.length > 20;

    const tenant = await this.prisma.tenant.findUnique({
      where: isId
        ? { id:   tenantIdOrSlug }
        : { slug: tenantIdOrSlug },
    });

    if (!tenant) {
      throw new NotFoundException(
        isId ? 'Tenant not found' : `Store "${tenantIdOrSlug}" not found`,
      );
    }

    return tenant;
  }

  // ─── Profile ──────────────────────────────────────────────────

  async getProfile(tenantIdOrSlug: string) {
    const isId = tenantIdOrSlug.length > 20;

    const tenant = await this.prisma.tenant.findUnique({
      where: isId
        ? { id:   tenantIdOrSlug }
        : { slug: tenantIdOrSlug },
      include: {
        owner: {
          select: {
            id:        true,
            firstName: true,
            lastName:  true,
            email:     true,
            phone:     true,
            avatar:    true,
          },
        },
        _count: {
          select: {
            members:   true,
            products:  true,
            orders:    true,
            customers: true,
            reviews:   true,
          },
        },
      },
    });

    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async updateProfile(
    tenantId: string,
    data: {
      name?:        string;
      description?: string;
      email?:       string;
      phone?:       string;
      website?:     string;
      whatsapp?:    string;
      instagram?:   string;
      street?:      string;
      landmark?:    string;
      city?:        string;
      state?:       string;
      country?:     string;
      timezone?:    string;
      latitude?:    number;
      longitude?:   number;
      businessRegNumber?: string;
      taxId?:             string;
    },
  ) {
    return this.prisma.tenant.update({ where: { id: tenantId }, data });
  }

  async updateBranding(
    tenantId: string,
    data: { logo?: string; coverImage?: string },
  ) {
    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...(data.logo       !== undefined && { logo:       data.logo }),
        ...(data.coverImage !== undefined && { coverImage: data.coverImage }),
      },
    });
  }

  async getSettings(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where:  { id: tenantId },
      select: {
        id:                       true,
        currency:                 true,
        timezone:                 true,
        enableDineIn:             true,
        enableTakeaway:           true,
        openingHours:             true,
        isAcceptingOrders:        true,
        minOrderAmount:           true,
        avgPrepMinutes:           true,
        taxRate:                  true,
        serviceChargeRate:        true,
        packagingFee:             true,
        announcement:             true,
      },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async updateSettings(
    tenantId: string,
    data: {
      currency?:       string;
      enableDineIn?:   boolean;
      enableTakeaway?: boolean;
      openingHours?:      unknown;
      isAcceptingOrders?: boolean;
      minOrderAmount?:    number;
      avgPrepMinutes?:    number;
      taxRate?:                  number;
      serviceChargeRate?:        number;
      packagingFee?:             number;
      announcement?:             string;
      status?:                   'ACTIVE' | 'INACTIVE';
    },
  ) {
    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: data as any,
    });
  }

  // ─── Dashboard ────────────────────────────────────────────────

  async getDashboard(tenantId: string) {
    return this._buildDashboard(tenantId);
  }

  // ─── Activity feed ────────────────────────────────────────────

  async listActivity(tenantId: string, limit = 25) {
    return this.prisma.auditLog.findMany({
      where:   { tenantId },
      orderBy: { createdAt: 'desc' },
      take:    Math.min(limit, 50),
      include: {
        user: { select: { firstName: true, lastName: true, avatar: true } },
      },
    });
  }

  // ─── Analytics ────────────────────────────────────────────────

  async getAnalytics(tenantId: string, days = 30) {
    const span = Math.min(Math.max(days, 1), 90);
    const to   = new Date();
    const from = new Date();

    // For 1-day span: today only (from midnight)
    if (span === 1) {
      from.setHours(0, 0, 0, 0);
    } else {
      from.setDate(from.getDate() - (span - 1));
      from.setHours(0, 0, 0, 0);
    }

    const orderWhere: any = {
      tenantId,
      status:    { not: 'CANCELLED' },
      createdAt: { gte: from, lte: to },
    };

    // Fetch: full orders list (for daily/hourly/weekday breakdown),
    //        type groups, top products — all in parallel
    const [orders, byTypeRaw, topRaw, tenant] = await Promise.all([
      this.prisma.order.findMany({
        where:  orderWhere,
        select: { total: true, createdAt: true, type: true },
      }),
      this.prisma.order.groupBy({
        by:     ['type'],
        where:  orderWhere,
        _count: { _all: true },
        _sum:   { total: true },
      }),
      this.prisma.orderItem.groupBy({
        by:      ['productName'],
        where:   { order: orderWhere },
        _sum:    { subtotal: true, quantity: true },
        orderBy: { _sum: { subtotal: 'desc' } },
        take:    10,
      }),
      this.prisma.tenant.findUnique({
        where:  { id: tenantId },
        select: { openingHours: true },
      }),
    ]);

    // ── Daily buckets (skip for today-only view) ──────────────────
    const dayMap = new Map<string, { revenue: number; orders: number }>();
    if (span > 1) {
      for (let i = 0; i < span; i++) {
        const d = new Date(from);
        d.setDate(from.getDate() + i);
        dayMap.set(d.toISOString().slice(0, 10), { revenue: 0, orders: 0 });
      }
    }

    // ── Hourly buckets (all 24h — filter to business hours on frontend) ──
    const hourMap = new Map<number, { revenue: number; orders: number }>();
    for (let h = 0; h < 24; h++) hourMap.set(h, { revenue: 0, orders: 0 });

    // ── Weekday buckets (0 = Sun … 6 = Sat) ──────────────────────
    const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekdayMap = new Map<number, { revenue: number; orders: number }>();
    for (let d = 0; d < 7; d++) weekdayMap.set(d, { revenue: 0, orders: 0 });

    // ── Weekly buckets (ISO week key YYYY-Www) ────────────────────
    const weekMap = new Map<string, { revenue: number; orders: number; label: string }>();

    let totalRevenue = 0;
    let totalOrders  = 0;

    for (const o of orders) {
      const d  = new Date(o.createdAt);
      const t  = Number(o.total) || 0;
      totalRevenue += t;
      totalOrders  += 1;

      // Daily
      if (span > 1) {
        const key = d.toISOString().slice(0, 10);
        const b   = dayMap.get(key);
        if (b) { b.revenue += t; b.orders += 1; }
      }

      // Hourly (local hour — server is UTC, frontend converts if needed)
      const hr = d.getUTCHours();
      const hb = hourMap.get(hr)!;
      hb.revenue += t;
      hb.orders  += 1;

      // Weekday
      const wd = d.getUTCDay();
      const wb = weekdayMap.get(wd)!;
      wb.revenue += t;
      wb.orders  += 1;

      // Weekly (ISO week: YYYY-W##)
      const weekYear = d.getUTCFullYear();
      const jan1     = new Date(Date.UTC(weekYear, 0, 1));
      const weekNum  = Math.ceil(((d.getTime() - jan1.getTime()) / 86_400_000 + jan1.getUTCDay() + 1) / 7);
      const weekKey  = `${weekYear}-W${String(weekNum).padStart(2, '0')}`;
      if (!weekMap.has(weekKey)) {
        // Label = Mon of that week
        const dayOfWeek = d.getUTCDay();
        const mon = new Date(d);
        mon.setUTCDate(d.getUTCDate() - ((dayOfWeek + 6) % 7));
        weekMap.set(weekKey, {
          revenue: 0, orders: 0,
          label: mon.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        });
      }
      const wk = weekMap.get(weekKey)!;
      wk.revenue += t;
      wk.orders  += 1;
    }

    // ── Build opening-hours range from tenant setting ─────────────
    const oh = tenant?.openingHours as Record<string, { open: string; close: string }[]> | null;
    const todayKey = ['sun','mon','tue','wed','thu','fri','sat'][new Date().getUTCDay()];
    const todaySlots = oh?.[todayKey] ?? [];
    const openHour  = todaySlots.length ? parseInt(todaySlots[0].open.split(':')[0], 10)  : 8;
    const closeHour = todaySlots.length ? parseInt(todaySlots[todaySlots.length - 1].close.split(':')[0], 10) : 22;

    return {
      range:   { days: span, from: from.toISOString(), to: to.toISOString() },
      totals: {
        revenue:  totalRevenue,
        orders:   totalOrders,
        avgOrder: totalOrders ? totalRevenue / totalOrders : 0,
      },
      openingHours: { openHour, closeHour, slots: todaySlots },
      daily:    [...dayMap.entries()].map(([date, v]) => ({ date, ...v })),
      byHour:   [...hourMap.entries()]
        .map(([hour, v]) => ({ hour, label: `${String(hour).padStart(2,'0')}:00`, ...v }))
        .sort((a, b) => a.hour - b.hour),
      byWeekday: [...weekdayMap.entries()]
        .map(([day, v]) => ({ day, label: DAYS_SHORT[day], ...v })),
      weekly:   [...weekMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([week, v]) => ({ week, ...v })),
      byType: byTypeRaw.map((t) => ({
        type:    t.type,
        orders:  t._count._all,
        revenue: Number(t._sum.total) || 0,
      })),
      topProducts: topRaw.map((p) => ({
        name:     p.productName,
        revenue:  Number(p._sum.subtotal) || 0,
        quantity: Number(p._sum.quantity) || 0,
      })),
    };
  }

  // ─── Bootstrap ────────────────────────────────────────────────

  async getBootstrap(tenantId: string) {
    // Single query fetches both profile and settings fields — eliminates a redundant second tenant.findUnique
    const raw = await this.prisma.tenant.findUnique({
      where:  { id: tenantId },
      select: {
        id:             true,
        name:           true,
        slug:           true,
        businessType:   true,
        description:    true,
        status:         true,
        currency:       true,
        country:        true,
        timezone:       true,
        email:          true,
        phone:          true,
        website:        true,
        whatsapp:       true,
        instagram:      true,
        street:         true,
        landmark:       true,
        city:           true,
        state:          true,
        latitude:       true,
        longitude:      true,
        logo:           true,
        coverImage:     true,
        enableDineIn:   true,
        enableTakeaway: true,
        businessRegNumber:  true,
        taxId:              true,
        avgRating:          true,
        totalReviews:       true,
        createdAt:          true,
        updatedAt:          true,
        // settings-only fields merged in
        openingHours:       true,
        isAcceptingOrders:  true,
        minOrderAmount:     true,
        avgPrepMinutes:     true,
        taxRate:            true,
        serviceChargeRate:  true,
        packagingFee:       true,
        announcement:       true,
        _count: {
          select: {
            members:   true,
            products:  true,
            orders:    true,
            customers: true,
            reviews:   true,
          },
        },
      },
    });

    if (!raw) throw new NotFoundException('Tenant not found');

    // Split the merged row back into profile + settings shapes the clients expect
    const { openingHours, isAcceptingOrders, minOrderAmount, avgPrepMinutes,
            taxRate, serviceChargeRate, packagingFee, announcement, ...profile } = raw;

    const settings = {
      currency: raw.currency, timezone: raw.timezone,
      enableDineIn: raw.enableDineIn, enableTakeaway: raw.enableTakeaway,
      openingHours, isAcceptingOrders, minOrderAmount, avgPrepMinutes,
      taxRate, serviceChargeRate, packagingFee, announcement,
    };

    const isNewTenant = raw._count.orders === 0;

    const [dashboard, categories, tables] = await Promise.all([
      isNewTenant
        ? this._buildNewTenantDashboard(tenantId)
        : this._buildDashboard(tenantId),

      this.prisma.category.findMany({
        where:   { tenantId, isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: {
          id:          true,
          name:        true,
          description: true,
          icon:        true,
          sortOrder:   true,
          isActive:    true,
          parentId:    true,
          _count: { select: { products: true } },
        },
      }),

      this.prisma.table.findMany({
        where:   { tenantId, isActive: true },
        orderBy: { createdAt: 'asc' },
        select: {
          id:       true,
          name:     true,
          capacity: true,
          status:   true,
          isActive: true,
        },
      }),
    ]);

    return { profile, settings, dashboard, categories, tables };
  }

  // ─── Dashboard helper ─────────────────────────────────────────

  private async _buildDashboard(tenantId: string) {
    const now        = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // ✅ Reduced from 8s to 5s — if indexes are in place, 5s is generous
    const QUERY_TIMEOUT_MS = 5_000;

    const withTimeout = <T>(promise: Promise<T>, fallback: T): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((resolve) =>
          setTimeout(() => {
            this.logger.warn(
              `[Dashboard] Query timed out for tenant ${tenantId} — using fallback`,
            );
            resolve(fallback);
          }, QUERY_TIMEOUT_MS),
        ),
      ]);

    try {
      const [
        todayOrders,
        todayRevenue,
        monthOrders,
        monthRevenue,
        pendingOrders,
        totalProducts,
        totalCustomers,
        lowStockCount,
        recentOrders,
      ] = await Promise.all([

        withTimeout(
          this.prisma.order.count({
            where: {
              tenantId,
              createdAt: { gte: todayStart, lte: todayEnd },
              status:    { not: 'CANCELLED' },
            },
          }),
          0,
        ),

        withTimeout(
          this.prisma.order.aggregate({
            where: {
              tenantId,
              createdAt: { gte: todayStart, lte: todayEnd },
              status:    'COMPLETED',
            },
            _sum: { total: true },
          }),
          { _sum: { total: null } },
        ),

        withTimeout(
          this.prisma.order.count({
            where: {
              tenantId,
              createdAt: { gte: monthStart, lte: monthEnd },
              status:    { not: 'CANCELLED' },
            },
          }),
          0,
        ),

        withTimeout(
          this.prisma.order.aggregate({
            where: {
              tenantId,
              createdAt: { gte: monthStart, lte: monthEnd },
              status:    'COMPLETED',
            },
            _sum: { total: true },
          }),
          { _sum: { total: null } },
        ),

        withTimeout(
          this.prisma.order.count({
            where: {
              tenantId,
              status: { in: ['PENDING', 'CONFIRMED', 'PREPARING'] },
            },
          }),
          0,
        ),

        withTimeout(
          this.prisma.product.count({
            where: { tenantId },
          }),
          0,
        ),

        withTimeout(
          this.prisma.tenantCustomer.count({
            where: { tenantId },
          }),
          0,
        ),

        withTimeout(
          this.prisma.$queryRaw<[{ count: bigint }]>`
            SELECT COUNT(*) as count FROM "Ingredient"
            WHERE "tenantId" = ${tenantId}
              AND "isActive" = true
              AND "currentStock" <= "minStock"
          `.then((r) => Number(r[0].count)),
          0,
        ),

        withTimeout(
          this.prisma.order.findMany({
            where:   { tenantId },
            take:    10,
            orderBy: { createdAt: 'desc' },
            select: {
              id:          true,
              orderNumber: true,
              status:      true,
              type:        true,
              total:       true,
              createdAt:   true,
              customer: { select: { fullName: true } },
            },
          }),
          [],
        ),
      ]);

      return {
        today:               { orders: todayOrders, revenue: todayRevenue._sum.total ?? 0 },
        month:               { orders: monthOrders, revenue: monthRevenue._sum.total ?? 0 },
        pendingOrders,
        totalProducts,
        totalCustomers,
        lowStockIngredients: lowStockCount,
        recentOrders,
      };

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `[Dashboard] Failed to build dashboard for tenant ${tenantId}: ${message}`,
      );
      return this._emptyDashboard();
    }
  }

  private async _buildNewTenantDashboard(tenantId: string) {
    const [totalProducts, totalCustomers, lowStockCount] = await Promise.all([
      this.prisma.product.count({ where: { tenantId } }),
      this.prisma.tenantCustomer.count({ where: { tenantId } }),
      this.prisma.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*) as count FROM "Ingredient"
        WHERE "tenantId" = ${tenantId}
          AND "isActive" = true
          AND "currentStock" <= "minStock"
      `.then((r) => Number(r[0].count)),
    ]);

    return {
      today:               { orders: 0, revenue: 0 },
      month:               { orders: 0, revenue: 0 },
      pendingOrders:       0,
      totalProducts,
      totalCustomers,
      lowStockIngredients: lowStockCount,
      recentOrders:        [],
    };
  }

  // ─── Internal ─────────────────────────────────────────────────

  async create(
    ownerId: string,
    data: {
      name:          string;
      slug:          string;
      businessType?: string;
      description?:  string;
      email?:        string;
      phone?:        string;
      website?:      string;
      country?:      string;
      timezone?:     string;
      currency?:     string;
    },
  ) {
    const existing = await this.prisma.tenant.findUnique({
      where: { slug: data.slug },
    });
    if (existing) throw new ConflictException('Slug is already taken');

    // ── Atomic create: tenant + owner membership ───────────────────────
    // Previously the tenant was created outside the transaction and the
    // membership was created separately. If the membership write failed,
    // the tenant existed but `/auth/me` would return empty tenants (no
    // ACTIVE TenantMember row), and the user would be re-prompted to
    // onboard a new store on next login. $transaction rolls everything
    // back if any write fails.
    const tenant = await this.prisma.$transaction(async (tx) => {
      const t = await tx.tenant.create({
        data: {
          ownerId,
          name:         data.name,
          slug:         data.slug,
          businessType: (data.businessType as any) ?? 'RESTAURANT',
          description:  data.description,
          email:        data.email,
          phone:        data.phone,
          website:      data.website,
          country:      data.country  ?? 'NG',
          timezone:     data.timezone ?? 'Africa/Lagos',
          currency:     data.currency ?? 'NGN',
          // Go live immediately so the store appears in the marketplace. Owners
          // can hide it again via Settings → Storefront (status INACTIVE).
          status:       'ACTIVE',
        },
      });

      await tx.tenantMember.create({
        data: {
          tenantId: t.id,
          userId:   ownerId,
          role:     'OWNER',
        },
      });

      return t;
    });

    this.logger.log(`Tenant created: ${tenant.slug} by ${ownerId}`);
    return tenant;
  }

  async findBySlug(slug: string, checkOnly?: boolean) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug },
    });

    if (checkOnly) return { available: !tenant };
    if (!tenant)   throw new NotFoundException('Tenant not found');

    return tenant;
  }

  async health(): Promise<{ status: 'operational' | 'down'; latency: string | null }> {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'operational', latency: `${Date.now() - start}ms` };
    } catch {
      return { status: 'down', latency: null };
    }
  }
}