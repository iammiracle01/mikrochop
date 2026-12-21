// app/dashboard/products/_components/product-primitives.tsx
"use client";

import { useState } from "react";
import { X, ImageOff, Leaf, Wheat, Moon, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { SavedMedia } from "@/lib/api/media";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ProductStatus = "ACTIVE" | "INACTIVE" | "OUT_OF_STOCK" | "SEASONAL";
export type AvailableDay =
  | "MON"
  | "TUE"
  | "WED"
  | "THU"
  | "FRI"
  | "SAT"
  | "SUN";
export type StatusFilter = "all" | ProductStatus | "featured";
export type ViewMode = "grid" | "list";
export type SortOption =
  | "name-asc"
  | "name-desc"
  | "price-asc"
  | "price-desc"
  | "newest"
  | "oldest"
  | "orders"
  | "featured";

export interface ProductVariant {
  id?: string;
  name?: string | null;
  price?: number | string | null;
}

export interface ProductIngredient {
  id?: string;
}

export interface Product {
  id?: string;
  name?: string | null;
  description?: string | null;
  category?: { id?: string; name?: string | null; slug?: string | null } | null;
  categoryId?: string | null;
  categoryName?: string | null;
  price?: number | string | null;
  compareAtPrice?: number | string | null;
  costPrice?: number | string | null;
  status?: string | null;
  isAvailable?: boolean;
  isFeatured?: boolean;
  prepTime?: number | null;
  calories?: number | null;
  spiceLevel?: number | null;
  availableFrom?: string | null;
  availableUntil?: string | null;
  availableDays?: AvailableDay[] | null;
  sortOrder?: number | null;
  isVegetarian?: boolean;
  isVegan?: boolean;
  isGlutenFree?: boolean;
  isHalal?: boolean;
  isKosher?: boolean;
  allergens?: string[] | null;
  /** Legacy single image URL — kept for backwards compat */
  imageUrl?: string | null;
  /** Typed media records from the media service */
  images?: SavedMedia[];
  variants?: ProductVariant[] | null;
  ingredients?: ProductIngredient[] | null;
  _count?: { orderItems?: number | null } | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

// ─── Status config ────────────────────────────────────────────────────────────

export interface StatusConfig {
  label: string;
  badgeCls: string;
  dotCls: string;
}

export const STATUS_MAP: Record<ProductStatus, StatusConfig> = {
  ACTIVE: {
    label: "Active",
    badgeCls: "text-growth bg-growth/8 border-growth/20",
    dotCls: "bg-growth",
  },
  INACTIVE: {
    label: "Inactive",
    badgeCls: "text-text-disabled bg-sunken border-border-subtle",
    dotCls: "bg-text-disabled",
  },
  OUT_OF_STOCK: {
    label: "Out of stock",
    badgeCls: "text-critical bg-critical/8 border-critical/20",
    dotCls: "bg-critical",
  },
  SEASONAL: {
    label: "Seasonal",
    badgeCls:
      "text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/20",
    dotCls: "bg-violet-500",
  },
};

const VALID_STATUSES = Object.keys(STATUS_MAP) as ProductStatus[];

export function isValidStatus(
  s: string | null | undefined,
): s is ProductStatus {
  return VALID_STATUSES.includes(s as ProductStatus);
}

export function getProductStatus(product: Product): ProductStatus {
  return isValidStatus(product.status) ? product.status : "ACTIVE";
}

export function isProductActive(product: Product): boolean {
  return (
    getProductStatus(product) === "ACTIVE" && product.isAvailable !== false
  );
}

// ─── Spice data ───────────────────────────────────────────────────────────────

export const SPICE_LABEL: string[] = [
  "",
  "Mild",
  "Medium",
  "Hot",
  "Very Hot",
  "Extreme",
];
export const SPICE_CLS: string[] = [
  "",
  "text-growth bg-growth/8 border-growth/20",
  "text-attention bg-attention/8 border-attention/20",
  "text-critical bg-critical/8 border-critical/20",
  "text-critical bg-critical/12 border-critical/25",
  "text-critical bg-critical/15 border-critical/30",
];

// ─── Dietary data ─────────────────────────────────────────────────────────────

export interface DietaryFlag {
  key: keyof Pick<
    Product,
    "isVegetarian" | "isVegan" | "isGlutenFree" | "isHalal" | "isKosher"
  >;
  label: string;
  short: string;
  Icon: LucideIcon;
  cls: string;
}

export const DIETARY_FLAGS: DietaryFlag[] = [
  {
    key: "isVegetarian",
    label: "Vegetarian",
    short: "Veg",
    Icon: Leaf,
    cls: "text-growth bg-growth/8 border-growth/20",
  },
  {
    key: "isVegan",
    label: "Vegan",
    short: "Vgn",
    Icon: Leaf,
    cls: "text-growth bg-growth/8 border-growth/20",
  },
  {
    key: "isGlutenFree",
    label: "Gluten-Free",
    short: "GF",
    Icon: Wheat,
    cls: "text-info bg-info/8 border-info/20",
  },
  {
    key: "isHalal",
    label: "Halal",
    short: "Halal",
    Icon: Moon,
    cls: "text-premium bg-premium/8 border-premium/20",
  },
  {
    key: "isKosher",
    label: "Kosher",
    short: "Koshr",
    Icon: Shield,
    cls: "text-premium bg-premium/8 border-premium/20",
  },
];

export function getActiveDietary(product: Product): DietaryFlag[] {
  return DIETARY_FLAGS.filter((d) => product[d.key]);
}

// ─── Sort ─────────────────────────────────────────────────────────────────────

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "name-asc", label: "Name A → Z" },
  { value: "name-desc", label: "Name Z → A" },
  { value: "price-asc", label: "Price: Low → High" },
  { value: "price-desc", label: "Price: High → Low" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "orders", label: "Most ordered" },
  { value: "featured", label: "Featured first" },
];

export function sortProducts(products: Product[], sort: SortOption): Product[] {
  const list = [...products];
  switch (sort) {
    case "name-asc":
      return list.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    case "name-desc":
      return list.sort((a, b) => (b.name ?? "").localeCompare(a.name ?? ""));
    case "price-asc":
      return list.sort((a, b) => getProductPrice(a) - getProductPrice(b));
    case "price-desc":
      return list.sort((a, b) => getProductPrice(b) - getProductPrice(a));
    case "newest":
      return list.sort(
        (a, b) =>
          new Date(b.createdAt ?? 0).getTime() -
          new Date(a.createdAt ?? 0).getTime(),
      );
    case "oldest":
      return list.sort(
        (a, b) =>
          new Date(a.createdAt ?? 0).getTime() -
          new Date(b.createdAt ?? 0).getTime(),
      );
    case "orders":
      return list.sort(
        (a, b) => (b._count?.orderItems ?? 0) - (a._count?.orderItems ?? 0),
      );
    case "featured":
      return list.sort((a, b) =>
        a.isFeatured === b.isFeatured ? 0 : a.isFeatured ? -1 : 1,
      );
    default:
      return list;
  }
}

// ─── Price / discount / margin helpers ───────────────────────────────────────

export function getProductPrice(p: Product): number {
  return Number(p.price ?? 0);
}

export function getProductCategory(p: Product): string {
  return p.category?.name ?? p.categoryName ?? "Uncategorized";
}

export function getDiscount(
  p: Product,
): { compareAt: number; pct: number } | null {
  const price = getProductPrice(p);
  const compareAt = p.compareAtPrice ? Number(p.compareAtPrice) : null;
  if (!compareAt || compareAt <= price) return null;
  return { compareAt, pct: Math.round((1 - price / compareAt) * 100) };
}

export function getMargin(
  p: Product,
): { margin: number; profit: number } | null {
  const price = getProductPrice(p);
  const cost = p.costPrice ? Number(p.costPrice) : null;
  if (!price || !cost || isNaN(price) || isNaN(cost) || price <= 0) return null;
  return { margin: Math.round((1 - cost / price) * 100), profit: price - cost };
}

export function isRecentlyCreated(p: Product, days = 7): boolean {
  if (!p.createdAt) return false;
  return new Date(p.createdAt).getTime() > Date.now() - days * 86_400_000;
}

// ─── Image helpers ────────────────────────────────────────────────────────────

/**
 * Returns SavedMedia[] for a product, deduped by fileId,
 * sorted MAIN first then by sortOrder.
 */
export function getProductImages(p: Product): SavedMedia[] {
  const seen = new Set<string>();
  const out: SavedMedia[] = [];
  (p.images ?? []).forEach((img: any) => {
    if (img.fileId && !seen.has(img.fileId)) {
      seen.add(img.fileId);
      out.push(img as SavedMedia);
    }
  });
  return out.sort((a, b) => {
    if (a.purpose === "MAIN" && b.purpose !== "MAIN") return -1;
    if (b.purpose === "MAIN" && a.purpose !== "MAIN") return 1;
    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  });
}

/**
 * Returns the primary display URL for a product card/thumbnail.
 * Priority: MAIN image → first image → legacy imageUrl → null
 */
export function getProductThumbnailUrl(p: Product): string | null {
  const images = getProductImages(p);
  if (images.length > 0) return images[0].url;
  return p.imageUrl ?? null;
}

export function ProductImage({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const [errored, setErrored] = useState(false);
  const src = getProductThumbnailUrl(product);

  if (!src || errored) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-sunken",
          className,
        )}
      >
        <ImageOff size={22} className="text-text-disabled/40" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={product.name ?? "Product image"}
      onError={() => setErrored(true)}
      className={cn(
        "block h-full w-full object-cover transition-transform duration-500 group-hover:scale-105",
        className,
      )}
      loading="lazy"
    />
  );
}

export function ProductThumb({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden bg-sunken border border-border-subtle shrink-0",
        className,
      )}
    >
      <ProductImage product={product} />
    </div>
  );
}

// ─── Badge components ─────────────────────────────────────────────────────────

export function StatusBadge({
  status,
  isAvailable,
}: {
  status: ProductStatus;
  isAvailable?: boolean;
}) {
  if (isAvailable === false) {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 text-[10px] font-bold rounded-full px-2.5 py-1 text-text-disabled bg-sunken border-border-subtle"
      >
        <X size={10} /> Hidden
      </Badge>
    );
  }
  const cfg = STATUS_MAP[status];
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 text-[10px] font-bold rounded-full px-2.5 py-1",
        cfg.badgeCls,
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full", cfg.dotCls)} />
      {cfg.label}
    </Badge>
  );
}

export function FeaturedTag({ className }: { className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-[10px] font-bold text-primary bg-primary/8 border-primary/20 rounded-full gap-1 px-2.5 py-1",
        className,
      )}
    >
      ★ Featured
    </Badge>
  );
}

export function NewBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-action px-2.5 py-1.25 text-[9px] font-black uppercase tracking-[0.13em] text-action-foreground shadow-md">
      New
    </span>
  );
}

export function DietaryBadges({
  product,
  max = 3,
  compact = false,
  className,
}: {
  product: Product;
  max?: number;
  compact?: boolean;
  className?: string;
}) {
  const active = getActiveDietary(product);
  if (active.length === 0) return null;
  const shown = active.slice(0, max);
  const overflow = active.length - max;

  return (
    <div className={cn("flex items-center gap-1 flex-wrap", className)}>
      {shown.map((d) => (
        <span
          key={d.key}
          className={cn(
            "inline-flex items-center gap-1 text-[9px] font-bold rounded-full border px-1.5 py-0.5",
            d.cls,
          )}
        >
          <d.Icon size={8} />
          {compact ? d.short : d.label}
        </span>
      ))}
      {overflow > 0 && (
        <span className="text-[9px] font-bold text-text-disabled bg-sunken border border-border-subtle rounded-full px-1.5 py-0.5">
          +{overflow}
        </span>
      )}
    </div>
  );
}

export function FilterPill({
  children,
  onClear,
}: {
  children: React.ReactNode;
  onClear: () => void;
}) {
  return (
    <Badge
      variant="secondary"
      className="gap-1.5 pr-1.5 pl-2.5 h-7 bg-action/8 border border-action/20 text-action text-[10px] font-bold rounded-full hover:bg-action/12 transition-colors"
    >
      {children}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClear();
        }}
        className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-action/20 transition-colors"
      >
        <X size={9} />
      </button>
    </Badge>
  );
}
