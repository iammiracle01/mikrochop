import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Suppliers ──────────────────────────────────────────────────────────────

  async listSuppliers(tenantId: string) {
    return this.prisma.supplier.findMany({
      where:   { tenantId, isActive: true },
      include: { _count: { select: { ingredients: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async getSupplier(tenantId: string, supplierId: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where:   { id: supplierId, tenantId },
      include: { ingredients: { where: { isActive: true } } },
    });
    if (!supplier) throw new NotFoundException('Supplier not found');
    return supplier;
  }

  async createSupplier(tenantId: string, data: {
    name:          string;
    contactPerson?: string;
    email?:        string;
    phone?:        string;
    address?:      string;
    paymentTerms?: string;
    notes?:        string;
  }) {
    return this.prisma.supplier.create({
      data: { tenantId, ...data },
    });
  }

  async updateSupplier(tenantId: string, supplierId: string, data: any) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: supplierId, tenantId },
    });
    if (!supplier) throw new NotFoundException('Supplier not found');

    return this.prisma.supplier.update({
      where: { id: supplierId },
      data,
    });
  }

  async deleteSupplier(tenantId: string, supplierId: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: supplierId, tenantId },
    });
    if (!supplier) throw new NotFoundException('Supplier not found');

    return this.prisma.supplier.update({
      where: { id: supplierId },
      data:  { isActive: false },
    });
  }

  // ── Ingredients ────────────────────────────────────────────────────────────

  async listIngredients(tenantId: string, query?: {
    search?: string; supplierId?: string;
  }) {
    const where: any = { tenantId, isActive: true };

    if (query?.search) {
      where.name = { contains: query.search, mode: 'insensitive' };
    }
    if (query?.supplierId) {
      where.supplierId = query.supplierId;
    }

    return this.prisma.ingredient.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true } },
        _count:   { select: { products: true, movements: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getIngredient(tenantId: string, ingredientId: string) {
    const ingredient = await this.prisma.ingredient.findFirst({
      where:   { id: ingredientId, tenantId },
      include: {
        supplier:  { select: { id: true, name: true } },
        products:  { include: { product: { select: { id: true, name: true } } } },
        movements: { take: 20, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!ingredient) throw new NotFoundException('Ingredient not found');
    return ingredient;
  }

  async createIngredient(tenantId: string, data: {
    name:         string;
    unit?:        string;
    currentStock?: number;
    minStock?:    number;
    costPerUnit?: number;
    supplierId?:  string;
  }) {
    return this.prisma.ingredient.create({
      data: {
        tenantId,
        name:         data.name,
        unit:         (data.unit as any) ?? 'UNIT',
        currentStock: data.currentStock ?? 0,
        minStock:     data.minStock     ?? 0,
        costPerUnit:  data.costPerUnit  ?? 0,
        supplierId:   data.supplierId   ?? null,
      },
    });
  }

  async updateIngredient(tenantId: string, ingredientId: string, data: any) {
    const ingredient = await this.prisma.ingredient.findFirst({
      where: { id: ingredientId, tenantId },
    });
    if (!ingredient) throw new NotFoundException('Ingredient not found');

    const updateData = { ...data };
      if (data.unit) updateData.unit = data.unit as any;

    return this.prisma.ingredient.update({
      where: { id: ingredientId },
      data:  updateData,
    });
  }

  async deleteIngredient(tenantId: string, ingredientId: string) {
    const ingredient = await this.prisma.ingredient.findFirst({
      where: { id: ingredientId, tenantId },
    });
    if (!ingredient) throw new NotFoundException('Ingredient not found');

    return this.prisma.ingredient.update({
      where: { id: ingredientId },
      data:  { isActive: false },
    });
  }

  async getLowStock(tenantId: string) {
    return this.prisma.$queryRaw<any[]>`
      SELECT
        i.*,
        s.name AS "supplierName"
      FROM "Ingredient" i
      LEFT JOIN "Supplier" s ON s.id = i."supplierId"
      WHERE i."tenantId" = ${tenantId}
        AND i."isActive" = true
        AND i."currentStock" <= i."minStock"
      ORDER BY (i."currentStock" - i."minStock") ASC
    `;
  }

  // ── Recipes ────────────────────────────────────────────────────────────────

  async getRecipe(tenantId: string, ingredientId: string) {
    const ingredient = await this.prisma.ingredient.findFirst({
      where: { id: ingredientId, tenantId },
    });
    if (!ingredient) throw new NotFoundException('Ingredient not found');

    return this.prisma.productIngredient.findMany({
      where:   { ingredientId },
      include: { product: { select: { id: true, name: true, slug: true } } },
    });
  }

  async updateRecipe(tenantId: string, ingredientId: string, data: {
    ingredients: { ingredientId: string; quantity: number }[];
  }) {
    // This is product-scoped in the schema — treat ingredientId as productId here
    // The gateway sends productId as ingredientId for this operation
    const product = await this.prisma.product.findFirst({
      where: { id: ingredientId, tenantId },
    });
    if (!product) throw new NotFoundException('Product not found');

    // Replace all ingredients for this product
    await this.prisma.$transaction([
      this.prisma.productIngredient.deleteMany({
        where: { productId: ingredientId },
      }),
      ...data.ingredients.map(item =>
        this.prisma.productIngredient.create({
          data: {
            productId:    ingredientId,
            ingredientId: item.ingredientId,
            quantity:     item.quantity,
          },
        }),
      ),
    ]);

    return this.prisma.productIngredient.findMany({
      where:   { productId: ingredientId },
      include: { ingredient: true },
    });
  }

  // ── Stock movements ────────────────────────────────────────────────────────

  async listMovements(tenantId: string, query?: {
    ingredientId?: string; type?: string;
    from?: string; to?: string; page?: string; limit?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 50);
    const skip  = (page - 1) * limit;
    const where: any = { tenantId };

    if (query?.ingredientId) where.ingredientId = query.ingredientId;
    if (query?.type)         where.type         = query.type;

    if (query?.from || query?.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(query.from);
      if (query.to)   where.createdAt.lte = new Date(query.to);
    }

    const [data, total] = await Promise.all([
      this.prisma.stockMovement.findMany({
        where,
        skip,
        take:    limit,
        orderBy: { createdAt: 'desc' },
        include: {
          ingredient: { select: { id: true, name: true, unit: true } },
        },
      }),
      this.prisma.stockMovement.count({ where }),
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

  async createMovement(tenantId: string, data: {
    ingredientId:      string;
    type:              string;
    quantity:          number;
    reason?:           string;
    reference?:        string;
    createdByMemberId?: string;
  }) {
    const ingredient = await this.prisma.ingredient.findFirst({
      where: { id: data.ingredientId, tenantId },
    });
    if (!ingredient) throw new NotFoundException('Ingredient not found');

    // Validate sufficient stock for outbound movements
    const qty = Number(data.quantity);
    if (qty < 0) {
      const newStock = Number(ingredient.currentStock) + qty;
      if (newStock < 0) {
        throw new BadRequestException(
          `Insufficient stock. Current: ${ingredient.currentStock}, requested: ${Math.abs(qty)}`,
        );
      }
    }

    const [movement] = await this.prisma.$transaction([
      this.prisma.stockMovement.create({
        data: {
          tenantId,
          ingredientId:      data.ingredientId,
          type:              data.type as any,
          quantity:          qty,
          reason:            data.reason    ?? null,
          reference:         data.reference ?? null,
          createdByMemberId: data.createdByMemberId ?? null,
        },
      }),
      this.prisma.ingredient.update({
        where: { id: data.ingredientId },
        data:  { currentStock: { increment: qty } },
      }),
    ]);

    return movement;
  }
}