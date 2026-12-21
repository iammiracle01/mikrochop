import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';
import { TenantService } from '../tenant/tenant.service';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma:        PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private async uniqueSlug(
    tenantId:   string,
    base:       string,
    excludeId?: string,
  ): Promise<string> {
    let slug  = this.slugify(base);
    let count = 0;
    while (true) {
      const candidate = count === 0 ? slug : `${slug}-${count}`;
      const existing  = await this.prisma.category.findFirst({
        where: {
          tenantId,
          slug: candidate,
          ...(excludeId && { id: { not: excludeId } }),
        },
      });
      if (!existing) return candidate;
      count++;
    }
  }

  // ─── List ──────────────────────────────────────────────────────────────────
  // Returns root-level categories with children and product counts.
  // Used by the list page and the bootstrap cache.

  async list(tenantIdOrSlug: string) {
    const tenantId = await this.tenantService.resolveTenantId(tenantIdOrSlug);

    return this.prisma.category.findMany({
      where:   { tenantId, parentId: null },
      include: {
        children: {
          include: {
            _count: { select: { products: true } },
          },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        },
        _count: { select: { products: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  // ─── Get ───────────────────────────────────────────────────────────────────
  // Full category detail including products with all fields the UI needs.

  async get(tenantId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, tenantId },
      include: {
        parent: {
          select: { id: true, name: true, slug: true },
        },
        children: {
          select: {
            id:        true,
            name:      true,
            slug:      true,
            icon:      true,
            isActive:  true,
            sortOrder: true,
            _count:    { select: { products: true } },
          },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        },
        // ── Products — all fields the detail page renders ──────────────────
        products: {
  orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  select: {
    id:          true,
    name:        true,
    price:       true,
    status:      true,
    isAvailable: true,
    isFeatured:  true,
    images: {                        
      select: { url: true },
      take: 1,
      orderBy: { sortOrder: 'asc' },
    },
    _count: { select: { orderItems: true } },
  },
},
      },
    });

    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  // ─── Create ────────────────────────────────────────────────────────────────

  async create(
    tenantId: string,
    data: {
      name:         string;
      description?: string;
      icon?:        string;
      parentId?:    string;
      sortOrder?:   number;
      isActive?:    boolean;
    },
  ) {
    const slug = await this.uniqueSlug(tenantId, data.name);

    return this.prisma.category.create({
      data: {
        tenantId,
        name:        data.name,
        slug,
        description: data.description ?? null,
        icon:        data.icon        ?? null,
        parentId:    data.parentId    ?? null,
        sortOrder:   data.sortOrder   ?? 0,
        isActive:    data.isActive    ?? true,
      },
    });
  }

  // ─── Update ────────────────────────────────────────────────────────────────

  async update(tenantId: string, categoryId: string, data: any) {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, tenantId },
    });
    if (!category) throw new NotFoundException('Category not found');

    const slug = data.name
      ? await this.uniqueSlug(tenantId, data.name, categoryId)
      : undefined;

    return this.prisma.category.update({
      where: { id: categoryId },
      data:  { ...data, ...(slug && { slug }) },
    });
  }

  // ─── Delete ────────────────────────────────────────────────────────────────
  // Soft-unassigns products (sets categoryId to null) then deletes the category.
  // This matches what the frontend dialog tells users:
  // "Products will not be deleted — they will become uncategorised."

  async delete(tenantId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({
      where:   { id: categoryId, tenantId },
      include: { products: { select: { id: true } } },
    });
    if (!category) throw new NotFoundException('Category not found');

    // Unassign all products from this category first
    if (category.products.length > 0) {
      await this.prisma.product.updateMany({
        where: { categoryId, tenantId },
        data:  { categoryId: null },
      });
    }

    // Then delete the category itself
    await this.prisma.category.delete({ where: { id: categoryId } });

    return {
      message:         'Category deleted',
      unassigned:      category.products.length,
    };
  }

  // ─── Reorder ───────────────────────────────────────────────────────────────

  async reorder(
    tenantId: string,
    items:    { id: string; sortOrder: number }[],
  ) {
    await this.prisma.$transaction(
      items.map(({ id, sortOrder }) =>
        this.prisma.category.updateMany({
          where: { id, tenantId },
          data:  { sortOrder },
        }),
      ),
    );
    return { message: 'Categories reordered' };
  }
}