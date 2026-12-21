import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@mikrochop/database";
import { TenantService } from "../tenant/tenant.service";
import { recordActivity } from "../../common/activity";

interface ImagePayload {
  fileId: string;
  purpose?: "MAIN" | "GALLERY";
  sortOrder?: number;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  // ─── Helpers ────────────────────────────────────────────────────────────────

  private slugify(text: string) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  private async uniqueSlug(
    tenantId: string,
    base: string,
    excludeId?: string,
  ): Promise<string> {
    const slug = this.slugify(base);

    // Fetch all existing slugs with this base in ONE query instead of looping
    const taken = await this.prisma.product.findMany({
      where: {
        tenantId,
        slug: { startsWith: slug },
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { slug: true },
    });

    const takenSet = new Set(taken.map((p) => p.slug));
    if (!takenSet.has(slug)) return slug;

    let count = 1;
    while (takenSet.has(`${slug}-${count}`)) count++;
    return `${slug}-${count}`;
  }

  private get fullInclude() {
    return {
      category: { select: { id: true, name: true, slug: true } },
      variants: { orderBy: { sortOrder: "asc" as const } },
      ingredients: { include: { ingredient: true } },
      images: {
        orderBy: [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }],
      },
      _count: { select: { orderItems: true } },
    };
  }

  /**
   * Attaches orphaned Image rows (productId = null) to a product.
   * Called after the product is created — no transaction needed.
   * If this fails, images stay orphaned but the product is fine.
   */
  private async attachImages(
    productId: string,
    uploadedBy: string | null,
    images: ImagePayload[],
  ) {
    if (!images.length) return;

    const hasExplicitMain = images.some((img) => img.purpose === "MAIN");

    // Demote any existing MAIN on this product before promoting a new one
    const willHaveMain = hasExplicitMain || images.length > 0; // first image becomes MAIN if none explicit

    if (willHaveMain) {
      await this.prisma.image.updateMany({
        where: { productId, purpose: "MAIN" },
        data: { purpose: "GALLERY" },
      });
    }

    // Run all per-image updates concurrently — avoids N sequential round trips
    await Promise.all(
      images.map((img, i) => {
        const purpose: "MAIN" | "GALLERY" =
          img.purpose === "MAIN"
            ? "MAIN"
            : !hasExplicitMain && i === 0
              ? "MAIN"
              : "GALLERY";

        return this.prisma.image.updateMany({
          where: {
            fileId: img.fileId,
            productId: null,
            ...(uploadedBy ? { uploadedBy } : {}),
          },
          data: {
            productId,
            purpose,
            sortOrder: img.sortOrder ?? i,
          },
        });
      }),
    );
  }

  /**
   * Reorders / repurposes already-attached images.
   * Called on product update when images[] is sent.
   */
  private async reorderImages(productId: string, images: ImagePayload[]) {
    if (!images.length) return;

    const hasExplicitMain = images.some((img) => img.purpose === "MAIN");

    // Demote all existing MAINs first so we get a clean slate
    await this.prisma.image.updateMany({
      where: { productId, purpose: "MAIN" },
      data: { purpose: "GALLERY" },
    });

    // Run all per-image updates concurrently — avoids N sequential round trips
    await Promise.all(
      images.map((img, i) => {
        const purpose: "MAIN" | "GALLERY" =
          img.purpose === "MAIN"
            ? "MAIN"
            : !hasExplicitMain && i === 0
              ? "MAIN"
              : "GALLERY";

        return this.prisma.image.updateMany({
          where: { fileId: img.fileId, productId },
          data: { purpose, sortOrder: img.sortOrder ?? i },
        });
      }),
    );
  }

  // ─── List ──────────────────────────────────────────────────────────────────

  async list(
    tenantIdOrSlug: string,
    query?: {
      page?: string;
      limit?: string;
      categoryId?: string;
      search?: string;
      status?: string;
      featured?: boolean;
      available?: string;
    },
  ) {
    const tenantId = await this.tenantService.resolveTenantId(tenantIdOrSlug);

    const page = Number(query?.page ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip = (page - 1) * limit;

    const where: any = { tenantId };

    if (query?.categoryId) where.categoryId = query.categoryId;
    if (query?.status) where.status = query.status;
    if (query?.featured) where.isFeatured = true;
    if (query?.available === "true") where.isAvailable = true;
    if (query?.available === "false") where.isAvailable = false;

    if (query?.search) {
      where.OR = [
        { name: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          category: { select: { id: true, name: true } },
          variants: {
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
          },
          // Only fetch the MAIN image for list view — avoids over-fetching
          images: {
            where: { purpose: "MAIN" },
            take: 1,
            orderBy: { sortOrder: "asc" },
          },
          _count: { select: { orderItems: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: skip + data.length < total,
        hasPrev: page > 1,
      },
    };
  }

  // ─── Get ───────────────────────────────────────────────────────────────────

  async get(tenantId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId },
      include: this.fullInclude,
    });
    if (!product) throw new NotFoundException("Product not found");
    return product;
  }

  // ─── Create ────────────────────────────────────────────────────────────────

  async create(
    tenantId: string,
    userId: string | null,
    data: {
      id?: string;
      name: string;
      categoryId?: string;
      description?: string;
      price: number;
      compareAtPrice?: number;
      costPrice?: number;
      status?: string;
      prepTime?: number;
      calories?: number;
      spiceLevel?: number;
      isVegetarian?: boolean;
      isVegan?: boolean;
      isGlutenFree?: boolean;
      isHalal?: boolean;
      isKosher?: boolean;
      allergens?: string[];
      availableFrom?: string;
      availableUntil?: string;
      availableDays?: string[];
      isFeatured?: boolean;
      isAvailable?: boolean;
      sortOrder?: number;
      variants?: {
        name: string;
        price: number;
        sortOrder?: number;
        sku?: string;
        calories?: number;
        prepTime?: number;
      }[];
      ingredients?: {
        ingredientId: string;
        quantity: number;
      }[];
      images?: ImagePayload[];
    },
  ) {
    const { variants, ingredients, images, ...productData } = data;

    const slug = await this.uniqueSlug(tenantId, data.name);

    // ── 1. Create product ────────────────────────────────────────────────────

    const product = await this.prisma.product.create({
      data: {
        // Honour a client-reserved id (new-product image-folder flow). Falls
        // back to Prisma's cuid default when not supplied.
        ...(productData.id ? { id: productData.id } : {}),
        tenantId,
        slug,
        name: productData.name,
        categoryId: productData.categoryId ?? null,
        description: productData.description ?? null,
        price: productData.price,
        compareAtPrice: productData.compareAtPrice ?? null,
        costPrice: productData.costPrice ?? null,
        status: (productData.status ?? "ACTIVE") as any,
        prepTime: productData.prepTime ?? null,
        calories: productData.calories ?? null,
        spiceLevel: productData.spiceLevel ?? null,
        isVegetarian: productData.isVegetarian ?? false,
        isVegan: productData.isVegan ?? false,
        isGlutenFree: productData.isGlutenFree ?? false,
        isHalal: productData.isHalal ?? false,
        isKosher: productData.isKosher ?? false,
        allergens: productData.allergens ?? [],
        availableFrom: productData.availableFrom ?? null,
        availableUntil: productData.availableUntil ?? null,
        availableDays: productData.availableDays ?? [],
        isFeatured: productData.isFeatured ?? false,
        isAvailable: productData.isAvailable ?? true,
        sortOrder: productData.sortOrder ?? 0,
      },
    });

    // ── 2. Variants ──────────────────────────────────────────────────────────

    if (variants?.length) {
      await this.prisma.productVariant.createMany({
        data: variants.map((v) => ({
          productId: product.id,
          name: v.name,
          price: v.price,
          sortOrder: v.sortOrder ?? 0,
          sku: v.sku ?? null,
          calories: v.calories ?? null,
          prepTime: v.prepTime ?? null,
        })),
      });
    }

    // ── 3. Ingredients ───────────────────────────────────────────────────────

    if (ingredients?.length) {
      await this.prisma.productIngredient.createMany({
        data: ingredients.map((ing) => ({
          productId: product.id,
          ingredientId: ing.ingredientId,
          quantity: ing.quantity,
        })),
        skipDuplicates: true,
      });
    }

    // ── 4. Attach uploaded images ────────────────────────────────────────────
    // Images were uploaded before the product existed so productId was null.
    // We set productId now. If this fails, product still exists — images just
    // stay orphaned and can be re-attached on the next edit.

    if (images?.length) {
      await this.attachImages(product.id, userId, images);
    }

    recordActivity(this.prisma, {
      tenantId, userId, action: 'CREATE', entity: 'Product',
      entityId: product.id, label: product.name,
    });

    // ── 5. Return with full include ──────────────────────────────────────────

    return this.prisma.product.findFirst({
      where: { id: product.id },
      include: this.fullInclude,
    });
  }

  // ─── Update ────────────────────────────────────────────────────────────────

  async update(tenantId: string, productId: string, data: any) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId },
      select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    const {
      variants,
      deletedVariantIds,
      ingredients,
      deletedIngredientIds,
      images,
      removedImageIds,
      ...productFields
    } = data;

    // ── 1. Update flat fields ────────────────────────────────────────────────

    const updateData: any = { ...productFields };

    if (productFields.name) {
      updateData.slug = await this.uniqueSlug(
        tenantId,
        productFields.name,
        productId,
      );
    }

    await this.prisma.product.update({
      where: { id: productId },
      data: updateData,
    });

    // ── 2. Delete removed variants ───────────────────────────────────────────

    if (deletedVariantIds?.length) {
      await this.prisma.productVariant.deleteMany({
        where: { id: { in: deletedVariantIds }, productId },
      });
    }

    // ── 3. Upsert variants ───────────────────────────────────────────────────

    if (variants?.length) {
      await Promise.all(
        variants.map((v: any) => {
          const { id: variantId, ...variantData } = v;
          return variantId
            ? this.prisma.productVariant.updateMany({ where: { id: variantId, productId }, data: variantData })
            : this.prisma.productVariant.create({
                data: {
                  ...variantData, productId,
                  sortOrder: variantData.sortOrder ?? 0,
                  sku:       variantData.sku       ?? null,
                  calories:  variantData.calories  ?? null,
                  prepTime:  variantData.prepTime  ?? null,
                },
              });
        }),
      );
    }

    // ── 4. Delete removed ingredient links ───────────────────────────────────

    if (deletedIngredientIds?.length) {
      await this.prisma.productIngredient.deleteMany({
        where: { id: { in: deletedIngredientIds }, productId },
      });
    }

    // ── 5. Upsert ingredients ────────────────────────────────────────────────

    if (ingredients?.length) {
      await Promise.all(
        ingredients.map((ing: any) =>
          this.prisma.productIngredient.upsert({
            where:  { productId_ingredientId: { productId, ingredientId: ing.ingredientId } },
            create: { productId, ingredientId: ing.ingredientId, quantity: ing.quantity },
            update: { quantity: ing.quantity },
          }),
        ),
      );
    }

    // ── 6. Detach removed images ─────────────────────────────────────────────
    // Null out productId rather than hard-delete.
    // The media service handles the actual ImageKit deletion
    // when DELETE /media/:fileId is called from the frontend.

    if (removedImageIds?.length) {
      await this.prisma.image.updateMany({
        where: {
          fileId: { in: removedImageIds },
          productId,
        },
        data: { productId: null, purpose: "GALLERY" },
      });
    }

    // ── 7. Reorder remaining images ──────────────────────────────────────────

    if (images?.length) {
      await this.reorderImages(productId, images);
    }

    // ── 8. Return ────────────────────────────────────────────────────────────

    return this.prisma.product.findFirst({
      where: { id: productId },
      include: this.fullInclude,
    });
  }

  // ─── Delete ────────────────────────────────────────────────────────────────

  async delete(tenantId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId }, select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    return this.prisma.product.update({
      where: { id: productId },
      data: { status: "ARCHIVED" as any, isAvailable: false, archivedAt: new Date() },
    });
  }

  async restore(tenantId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId }, select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    return this.prisma.product.update({
      where: { id: productId },
      data: { status: "ACTIVE", isAvailable: true, archivedAt: null },
    });
  }

  async updateStatus(tenantId: string, productId: string, status: string) {
    const valid = ["ACTIVE", "OUT_OF_STOCK", "SEASONAL", "ARCHIVED"];
    if (!valid.includes(status))
      throw new BadRequestException("Invalid status");

    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId }, select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    return this.prisma.product.update({
      where: { id: productId },
      data: {
        status:      status as any,
        isAvailable: status === "ACTIVE",
        archivedAt:  status === "ARCHIVED" ? new Date() : status === "ACTIVE" ? null : undefined,
      },
    });
  }
  // ─── Toggle availability ───────────────────────────────────────────────────

  async toggleAvailable(
    tenantId: string,
    productId: string,
    isAvailable: boolean,
  ) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId }, select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    return this.prisma.product.update({
      where: { id: productId },
      data: { isAvailable },
    });
  }

  // ─── Toggle featured ───────────────────────────────────────────────────────

  async toggleFeatured(
    tenantId: string,
    productId: string,
    isFeatured: boolean,
  ) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId }, select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    return this.prisma.product.update({
      where: { id: productId },
      data: { isFeatured },
    });
  }

  // ─── Reorder ───────────────────────────────────────────────────────────────

  async reorder(tenantId: string, items: { id: string; sortOrder: number }[]) {
    await Promise.all(
      items.map(({ id, sortOrder }) =>
        this.prisma.product.updateMany({
          where: { id, tenantId },
          data: { sortOrder },
        }),
      ),
    );
    return { message: "Products reordered" };
  }

  // ─── Variants ──────────────────────────────────────────────────────────────

  async listVariants(tenantId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId }, select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    return this.prisma.productVariant.findMany({
      where: { productId },
      orderBy: { sortOrder: "asc" },
    });
  }

  async createVariant(
    tenantId: string,
    productId: string,
    data: {
      name: string;
      price: number;
      sku?: string;
      calories?: number;
      prepTime?: number;
      sortOrder?: number;
    },
  ) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId }, select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    return this.prisma.productVariant.create({
      data: {
        productId,
        name: data.name,
        price: data.price,
        sku: data.sku ?? null,
        calories: data.calories ?? null,
        prepTime: data.prepTime ?? null,
        sortOrder: data.sortOrder ?? 0,
      },
    });
  }

  async updateVariant(tenantId: string, variantId: string, data: any) {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId },
      include: { product: { select: { tenantId: true } } },
    });
    if (!variant || variant.product.tenantId !== tenantId) {
      throw new NotFoundException("Variant not found");
    }

    return this.prisma.productVariant.update({
      where: { id: variantId },
      data,
    });
  }

  async deleteVariant(tenantId: string, variantId: string) {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId },
      include: { product: { select: { tenantId: true } } },
    });
    if (!variant || variant.product.tenantId !== tenantId) {
      throw new NotFoundException("Variant not found");
    }

    await this.prisma.productVariant.delete({ where: { id: variantId } });
    return { message: "Variant deleted" };
  }
}
