// app/dashboard/products/[id]/page.tsx
"use client";

/**
 * Product detail page — 3-column editorial layout.
 *
 * Left column   (photos)    : main photo aspect 4:5, gallery thumbs below
 * Middle column (content)   : variants, ingredients, sales sections
 * Right column  (meta)      : price, status, specs, dietary, audit
 *
 * On mobile collapses to single column. Top dock + header span all three.
 */

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Pencil,
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
  Trash2,
  Eye,
  EyeOff,
  Star,
  ChevronDown,
  Clock,
  Flame,
  Activity,
  Loader2,
  ImageIcon,
  Layers3,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useProduct,
  useUpdateProduct,
  useDeleteProduct,
  useToggleFeatured,
  useToggleAvailability,
} from "@/lib/hooks/use-dashboard";
import { useProductImages } from "@/lib/hooks/use-product-images";

import type { Product, ProductStatus } from "../_components/product-primitives";
import {
  getProductStatus,
  getProductPrice,
  getDiscount,
  getMargin,
  isProductActive,
} from "../_components/product-primitives";

import { DetailSkeleton } from "./_components/detail-skeleton";

const STATUS_LABEL: Record<ProductStatus, string> = {
  ACTIVE:       "Active",
  OUT_OF_STOCK: "Out of stock",
  SEASONAL:     "Seasonal",
  INACTIVE:     "Archived",
};

const STATUS_DESCRIPTION: Record<ProductStatus, string> = {
  ACTIVE:       "Customers can order this immediately.",
  OUT_OF_STOCK: "Shown on the menu but cannot be ordered.",
  SEASONAL:     "Available only during certain periods.",
  INACTIVE:     "Hidden from the marketplace.",
};

export default function ProductDetailPage() {
  const router    = useRouter();
  const params    = useParams();
  const productId = String(params?.id ?? "");

  const { data: product, isLoading, error, refetch } = useProduct(productId) as {
    data:      Product | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const { images, isLoading: imagesLoading } = useProductImages(
    product?.id,
    product?.imageUrl,
  );

  const updateProduct = useUpdateProduct();
  const deleteProd    = useDeleteProduct();
  const toggleAvail   = useToggleAvailability();
  const toggleFeat    = useToggleFeatured();

  const [statusOpen, setStatusOpen] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  if (isLoading) return <DetailSkeleton />;

  if (error || !product || !product.id) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Product not found
        </p>
        <p className="text-[12.5px] text-text-tertiary mt-2 max-w-xs mx-auto">
          This item may have been removed or the link is no longer valid.
        </p>
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <RefreshCw size={12} /> Try again
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard/products")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  // ── Derived ─────────────────────────────────────────────────────────────
  const pid       = product.id;
  const status    = getProductStatus(product);
  const active    = isProductActive(product);
  const price     = getProductPrice(product);
  const discount  = getDiscount(product);
  const margin    = getMargin(product);
  const orders    = product._count?.orderItems ?? 0;
  const cost      = product.costPrice ? Number(product.costPrice) : null;
  const compareAt = discount?.compareAt ?? null;
  const profit    = margin?.profit ?? null;
  const marginPct = margin?.margin ?? null;
  const isAvailable = product.isAvailable !== false;

  const variants    = ((product as any).variants ?? []) as any[];
  const ingredients = ((product as any).ingredients ?? []) as any[];

  // Order images so MAIN is first
  const sortedImages = [...images].sort((a: any, b: any) => {
    if (a.purpose === "MAIN") return -1;
    if (b.purpose === "MAIN") return 1;
    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  });
  const activeImage = sortedImages[activeImageIdx] ?? sortedImages[0];

  const dietary = [
    product.isVegetarian && "Vegetarian",
    product.isVegan       && "Vegan",
    product.isGlutenFree  && "Gluten-free",
    product.isHalal       && "Halal",
    product.isKosher      && "Kosher",
  ].filter(Boolean) as string[];

  const spiceLabel =
    product.spiceLevel != null
      ? ["None", "Mild", "Medium", "Hot", "Very hot"][product.spiceLevel] ??
        `Level ${product.spiceLevel}`
      : "—";

  // ── Handlers ───────────────────────────────────────────────────────────
  const handleChangeStatus = (newStatus: ProductStatus) => {
    updateProduct.mutate({ productId: pid, data: { status: newStatus } });
    setStatusOpen(false);
  };

  const handleToggleAvailability = () =>
    toggleAvail.mutate({ productId: pid, isAvailable: !isAvailable });

  const handleToggleFeatured = () =>
    toggleFeat.mutate({ productId: pid, isFeatured: !product.isFeatured });

  const handleDelete = () =>
    deleteProd.mutate({ productId: pid } as any, {
      onSuccess: () => router.push("/dashboard/products"),
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-16">
      {/* Top: back + dock with quick actions */}
      <div className="flex items-center justify-between mb-7">
        <button
          type="button"
          onClick={() => router.push("/dashboard/products")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All products
        </button>

        <div className="flex items-center gap-1.5">
          <IconButton
            title={isAvailable ? "Hide from menu" : "Show on menu"}
            onClick={handleToggleAvailability}
            loading={toggleAvail.isPending}
            icon={isAvailable ? Eye : EyeOff}
            active={isAvailable}
          />
          <IconButton
            title={product.isFeatured ? "Unfeature" : "Feature"}
            onClick={handleToggleFeatured}
            loading={toggleFeat.isPending}
            icon={Star}
            active={!!product.isFeatured}
          />
          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            title="Delete"
            className="flex h-9 w-9 items-center justify-center rounded-full text-text-disabled hover:text-critical hover:bg-critical/10 transition-colors"
          >
            <Trash2 size={13} strokeWidth={2} />
          </button>

          <div className="h-5 w-px bg-border-subtle mx-1.5" />

          <button
            type="button"
            onClick={() => router.push(`/dashboard/products/${pid}/edit`)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
          >
            <Pencil size={12} strokeWidth={2.25} />
            Edit
          </button>
        </div>
      </div>

      {/* ── Header (spans all columns) ─────────────────────────── */}
      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Catalog{product.category?.name ? ` · ${product.category.name}` : ""}
        </p>
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1
            className={cn(
              "font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-tight",
              active ? "text-text-primary" : "text-text-disabled",
            )}
          >
            {product.name ?? "Untitled product"}
          </h1>
          {product.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border-subtle px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              <Star size={9} strokeWidth={2.5} className="fill-text-secondary" />
              Featured
            </span>
          )}
        </div>
        {product.description && (
          <p className="mt-3 text-[14px] text-text-secondary leading-relaxed">
            {product.description}
          </p>
        )}
      </header>

      {/* ── 3-COLUMN BODY ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)_minmax(0,280px)] gap-8 items-start">

        {/* ── LEFT: photos ──────────────────────────────────── */}
        <div className="lg:sticky lg:top-20 space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-border-subtle bg-sunken aspect-[4/5]">
            {imagesLoading ? (
              <div className="h-full w-full flex items-center justify-center">
                <Loader2 size={20} className="animate-spin text-text-disabled" />
              </div>
            ) : activeImage ? (
              <img
                src={activeImage.url}
                alt={product.name ?? ""}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-text-disabled">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-border-default">
                  <ImageIcon size={14} />
                </div>
                <p className="text-[12px] font-semibold text-text-tertiary">No photo</p>
                <button
                  type="button"
                  onClick={() => router.push(`/dashboard/products/${pid}/edit`)}
                  className="text-[11px] underline underline-offset-2 hover:text-text-primary"
                >
                  Add one in edit →
                </button>
              </div>
            )}

            {/* Discount badge if present */}
            {discount && activeImage && (
              <div className="absolute right-2.5 top-2.5 rounded-full bg-critical px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-background">
                −{discount.pct}%
              </div>
            )}
          </div>

          {/* Gallery thumbs */}
          {sortedImages.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {sortedImages.map((img: any, idx) => (
                <button
                  key={img.id ?? idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={cn(
                    "aspect-square overflow-hidden rounded-lg border transition-all",
                    idx === activeImageIdx
                      ? "border-text-primary/40 ring-1 ring-text-primary/15"
                      : "border-border-subtle opacity-70 hover:opacity-100",
                  )}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── MIDDLE: content ───────────────────────────────── */}
        <div className="min-w-0 space-y-10">

          {/* Variants */}
          <Section
            number="01"
            title="Variants"
            count={variants.length}
            subtitle="Sizes or options, each with its own price."
          >
            {variants.length === 0 ? (
              <EmptyInline
                message="No variants set."
                cta="Add in edit"
                onCta={() => router.push(`/dashboard/products/${pid}/edit`)}
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                <div className="hidden sm:grid grid-cols-[1fr_110px_110px_110px] gap-3 border-b border-border-subtle bg-sunken/40 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
                  <div>Name</div>
                  <div className="text-right">Price</div>
                  <div className="text-right">Calories</div>
                  <div className="text-right">Prep time</div>
                </div>
                {variants.map((v: any, i: number) => (
                  <div
                    key={v.id ?? i}
                    className={cn(
                      "sm:grid sm:grid-cols-[1fr_110px_110px_110px] flex flex-col sm:items-center gap-3 px-4 py-3 text-[12.5px]",
                      i < variants.length - 1 && "border-b border-border-subtle",
                    )}
                  >
                    <div className="font-semibold text-text-primary">{v.name}</div>
                    <div className="sm:text-right text-text-secondary tabular-nums">
                      {formatCurrency(Number(v.price))}
                    </div>
                    <div className="sm:text-right text-text-tertiary tabular-nums">
                      {v.calories ? `${v.calories} kcal` : "—"}
                    </div>
                    <div className="sm:text-right text-text-tertiary tabular-nums">
                      {v.prepTime ? `${v.prepTime} min` : "—"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Ingredients */}
          <Section
            number="02"
            title="Ingredients"
            count={ingredients.length}
            subtitle="Tracked for stock and recipe-level cost."
          >
            {ingredients.length === 0 ? (
              <EmptyInline
                message="No ingredients tracked."
                cta="Add in edit"
                onCta={() => router.push(`/dashboard/products/${pid}/edit`)}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ingredients.map((g: any, i: number) => (
                  <div
                    key={g.id ?? i}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-card px-3.5 py-2.5"
                  >
                    <p className="text-[12.5px] font-semibold text-text-primary truncate">
                      {g.ingredient?.name ?? g.name ?? "—"}
                    </p>
                    <p className="text-[11.5px] text-text-tertiary tabular-nums shrink-0">
                      {g.quantity} {g.ingredient?.unit ?? g.unit ?? ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Sales */}
          <Section
            number="03"
            title="Sales"
            subtitle="Lifetime totals from completed orders."
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 -mx-3 -my-2">
              <Metric
                icon={ShoppingBag}
                label="Orders"
                value={orders.toString()}
                sub={orders === 0 ? "no orders yet" : "completed"}
              />
              <Metric
                icon={TrendingUp}
                label="Revenue"
                value={formatCurrency(price * orders)}
                sub={orders > 0 ? `@ ${formatCurrency(price)} avg` : "—"}
              />
              <Metric
                label="Cost"
                value={cost ? formatCurrency(cost * orders) : "—"}
                sub={cost ? `@ ${formatCurrency(cost)} ea.` : "no cost set"}
              />
              <Metric
                label="Profit"
                value={profit !== null ? formatCurrency(profit * orders) : "—"}
                sub={marginPct !== null ? `${marginPct}% margin` : "—"}
                tone={marginPct !== null && marginPct < 10 ? "warn" : "neutral"}
              />
            </div>
          </Section>

          {/* Audit */}
          <Section
            number="—"
            title="Audit"
            subtitle="When this product was last touched."
          >
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Created" value={formatDateLong(product.createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong(product.updatedAt)} />
              <AuditRow label="Sort order" value={String(product.sortOrder ?? 0)} />
              {product.category?.name && (
                <AuditRow label="Category" value={product.category.name} />
              )}
            </dl>
          </Section>
        </div>

        {/* ── RIGHT: meta sidebar ───────────────────────────── */}
        <aside className="lg:sticky lg:top-20 space-y-5">

          {/* Price */}
          <MetaBlock title="Price">
            <div className="flex items-baseline gap-2 flex-wrap">
              <p className="font-display text-[26px] font-extrabold tabular-nums tracking-tight text-text-primary">
                {formatCurrency(price)}
              </p>
              {compareAt && (
                <p className="text-[12px] text-text-disabled line-through tabular-nums">
                  {formatCurrency(compareAt)}
                </p>
              )}
            </div>
            {marginPct !== null && (
              <p className="mt-2 text-[11.5px] text-text-tertiary">
                Margin{" "}
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    marginPct >= 30
                      ? "text-growth"
                      : marginPct >= 10
                        ? "text-text-secondary"
                        : "text-critical",
                  )}
                >
                  {marginPct}%
                </span>
                {profit !== null && (
                  <span className="text-text-disabled">
                    {" "}
                    · {formatCurrency(profit)} ea.
                  </span>
                )}
              </p>
            )}
            {cost !== null && (
              <p className="mt-1 text-[10.5px] text-text-disabled">
                Cost {formatCurrency(cost)}
              </p>
            )}
          </MetaBlock>

          {/* Status */}
          <MetaBlock title="Status">
            <div className="relative">
              <button
                type="button"
                onClick={() => setStatusOpen((o) => !o)}
                disabled={updateProduct.isPending}
                className="flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 text-left hover:bg-hover transition-colors disabled:opacity-50"
              >
                <StatusDot status={status} isAvailable={isAvailable} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-text-primary">
                    {STATUS_LABEL[status]}
                  </p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5 line-clamp-1">
                    {isAvailable ? "Visible on menu" : "Hidden from menu"}
                  </p>
                </div>
                <ChevronDown
                  size={12}
                  strokeWidth={2.25}
                  className={cn(
                    "text-text-tertiary transition-transform",
                    statusOpen && "rotate-180",
                  )}
                />
              </button>
              {statusOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setStatusOpen(false)}
                  />
                  <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-xl border border-border-subtle bg-elevated p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
                    {(["ACTIVE", "OUT_OF_STOCK", "SEASONAL", "INACTIVE"] as ProductStatus[]).map(
                      (s) => {
                        const isActive = status === s;
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => handleChangeStatus(s)}
                            className={cn(
                              "w-full text-left rounded-lg px-2.5 py-2 transition-colors",
                              isActive ? "bg-sunken" : "hover:bg-hover",
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <StatusDot status={s} isAvailable={true} />
                              <span className="text-[12.5px] font-semibold text-text-primary">
                                {STATUS_LABEL[s]}
                              </span>
                            </div>
                            <p className="text-[10.5px] text-text-tertiary mt-0.5 ml-3.5">
                              {STATUS_DESCRIPTION[s]}
                            </p>
                          </button>
                        );
                      },
                    )}
                  </div>
                </>
              )}
            </div>
          </MetaBlock>

          {/* Specs */}
          <MetaBlock title="Specs">
            <dl className="space-y-2 text-[12px]">
              <SpecRow icon={Clock} label="Prep time" value={product.prepTime ? `${product.prepTime} min` : "—"} />
              <SpecRow icon={Activity} label="Calories" value={product.calories ? `${product.calories} kcal` : "—"} />
              <SpecRow icon={Flame} label="Spice" value={spiceLabel} />
              <SpecRow icon={Layers3} label="Sort order" value={String(product.sortOrder ?? 0)} />
            </dl>
          </MetaBlock>

          {/* Dietary */}
          {dietary.length > 0 && (
            <MetaBlock title="Diet">
              <div className="flex flex-wrap gap-1">
                {dietary.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center h-6 px-2.5 rounded-full bg-card border border-border-subtle text-[10.5px] font-semibold text-text-secondary"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </MetaBlock>
          )}

          {/* Allergens */}
          {product.allergens && product.allergens.length > 0 && (
            <MetaBlock title="Allergens">
              <div className="flex flex-wrap gap-1">
                {product.allergens.map((a) => (
                  <span
                    key={a}
                    className="inline-flex items-center h-6 px-2.5 rounded-full bg-critical/10 border border-critical/15 text-[10.5px] font-semibold text-critical"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </MetaBlock>
          )}
        </aside>
      </div>

      {/* Delete confirm overlay */}
      {deleteConfirmOpen && (
        <DeleteConfirm
          name={product.name ?? "this product"}
          isDeleting={deleteProd.isPending}
          onCancel={() => setDeleteConfirmOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// PRIMITIVES
// ═══════════════════════════════════════════════════════════════════════════

function Section({
  number,
  title,
  count,
  subtitle,
  children,
}: {
  number:    string;
  title:     string;
  count?:    number;
  subtitle?: string;
  children:  React.ReactNode;
}) {
  return (
    <section>
      <header className="flex items-baseline gap-4 mb-4">
        <span className="font-display text-[28px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-[16px] font-extrabold leading-tight tracking-tight text-text-primary">
              {title}
            </h2>
            {count !== undefined && (
              <span className="text-[11px] font-bold tabular-nums text-text-disabled">
                {count}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[11.5px] text-text-tertiary mt-1">{subtitle}</p>
          )}
        </div>
      </header>
      {children}
    </section>
  );
}

function MetaBlock({
  title,
  children,
}: {
  title:    string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border-subtle pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-3">
        {title}
      </h3>
      {children}
    </section>
  );
}

function EmptyInline({
  message,
  cta,
  onCta,
}: {
  message: string;
  cta?:    string;
  onCta?:  () => void;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-6 text-center">
      <p className="text-[12px] text-text-tertiary">
        {message}
        {cta && onCta && (
          <>
            {" "}
            <button
              type="button"
              onClick={onCta}
              className="underline underline-offset-2 hover:text-text-primary"
            >
              {cta}
            </button>
            .
          </>
        )}
      </p>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label: string;
  value: string;
  sub?:  string;
  tone?: "neutral" | "warn";
}) {
  return (
    <div className="px-3 py-2">
      <div className="flex items-center gap-1.5 mb-1">
        {Icon && <Icon size={10} strokeWidth={2} className="text-text-disabled" />}
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
          {label}
        </p>
      </div>
      <p
        className={cn(
          "font-display text-[20px] font-extrabold leading-none tracking-tight tabular-nums",
          tone === "warn" ? "text-critical" : "text-text-primary",
        )}
      >
        {value}
      </p>
      {sub && (
        <p className="mt-1 text-[10.5px] text-text-disabled truncate">{sub}</p>
      )}
    </div>
  );
}

function SpecRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={11} strokeWidth={2} className="text-text-disabled shrink-0" />
      <span className="text-text-tertiary">{label}</span>
      <span className="ml-auto text-text-primary tabular-nums">{value}</span>
    </div>
  );
}

function AuditRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-text-tertiary">{label}</dt>
      <dd className="text-text-primary tabular-nums">{value}</dd>
    </div>
  );
}

function StatusDot({
  status,
  isAvailable,
}: {
  status:      ProductStatus;
  isAvailable: boolean;
}) {
  let bg = "bg-text-disabled";
  if (status === "ACTIVE" && isAvailable) bg = "bg-growth";
  else if (status === "OUT_OF_STOCK") bg = "bg-critical";
  return <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", bg)} />;
}

function IconButton({
  icon: Icon,
  title,
  onClick,
  loading,
  active,
}: {
  icon:    React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  title:   string;
  onClick: () => void;
  loading: boolean;
  active:  boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={loading}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-50",
        active
          ? "text-text-primary hover:bg-hover"
          : "text-text-disabled hover:text-text-primary hover:bg-hover",
      )}
    >
      {loading ? (
        <Loader2 size={13} className="animate-spin" />
      ) : (
        <Icon size={13} strokeWidth={2} />
      )}
    </button>
  );
}

function DeleteConfirm({
  name,
  isDeleting,
  onCancel,
  onConfirm,
}: {
  name:       string;
  isDeleting: boolean;
  onCancel:   () => void;
  onConfirm:  () => void;
}) {
  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
        onClick={onCancel}
      />
      <div
        role="dialog"
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-critical/10">
            <Trash2 size={14} className="text-critical" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">
            Delete this product?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will be moved to
          trash. Existing orders for this item won't be affected, but customers
          will no longer be able to order it.
        </p>
        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-critical px-4 text-[12px] font-semibold text-background hover:bg-critical/90 transition-colors disabled:opacity-50"
          >
            {isDeleting ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Trash2 size={12} strokeWidth={2.25} />
            )}
            Delete product
          </button>
        </div>
      </div>
    </>
  );
}

function formatDateLong(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month:   "short",
    day:     "numeric",
    year:    "numeric",
  });
}
