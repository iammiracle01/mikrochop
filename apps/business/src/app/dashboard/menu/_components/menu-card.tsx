"use client";

import { useRouter } from "next/navigation";
import {
  Star,
  EyeOff,
  Eye,
  Pencil,
  MoreHorizontal,
  Clock3,
  Flame,
  Package,
  Snowflake,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  type Product,
  type ProductStatus,
  ProductImage,
  DietaryBadges,
  isRecentlyCreated,
  getProductStatus,
  getProductPrice,
  getDiscount,
  SPICE_LABEL,
  STATUS_MAP,
} from "../../products/_components/product-primitives";

interface MenuCardProps {
  item: Product;
  onToggleAvailability: (id: string, v: boolean) => void;
  onToggleFeatured: (id: string, v: boolean) => void;
  onChangeStatus: (id: string, s: ProductStatus) => void;
  onEdit: (id: string) => void;
}

const ACCENT: Record<string, string> = {
  featured: "bg-gradient-to-r from-primary/70 via-primary to-accent/60",
  out_of_stock: "bg-gradient-to-r from-destructive/60 to-destructive/30",
  seasonal: "bg-gradient-to-r from-violet-500 via-purple-400 to-violet-500",
};

export function MenuCard({
  item,
  onToggleAvailability,
  onToggleFeatured,
  onChangeStatus,
  onEdit,
}: MenuCardProps) {
  const router = useRouter();
  const status = getProductStatus(item);
  const isAvailable = item.isAvailable !== false;
  const isFeatured = item.isFeatured === true;
  const isNew = isRecentlyCreated(item);
  const price = getProductPrice(item);
  const discount = getDiscount(item);
  const isOutOfStock = status === "OUT_OF_STOCK";
  const isSeasonal = status === "SEASONAL";

  const accentKey = isFeatured
    ? "featured"
    : isOutOfStock
      ? "out_of_stock"
      : isSeasonal
        ? "seasonal"
        : null;

  const categoryLabel =
    item.category?.name ?? (item as any).categoryName ?? null;

  return (
    <article
      onClick={() => item.id && router.push(`/dashboard/products/${item.id}`)}
      className={cn(
        "group relative flex flex-col rounded-[20px] bg-card border overflow-hidden cursor-pointer",
        "transition-all duration-300 ease-[cubic-bezier(.22,.68,0,1.2)]",
        "hover:shadow-[0_12px_36px_-8px_rgba(0,0,0,0.13)] hover:-translate-y-0.5",
        isFeatured
          ? "border-primary/40 shadow-[0_0_0_1px] shadow-primary/10"
          : "border-border hover:border-border",
        isSeasonal && !isFeatured && "ring-1 ring-violet-500/30",
        isOutOfStock && "opacity-80 saturate-[0.8]",
      )}
    >
      {/* ── Accent bar */}
      {accentKey && (
        <div className={cn("h-0.5 w-full shrink-0", ACCENT[accentKey])} />
      )}

      {/* ── Image — inset with padding, inner rounded */}
      <div className="relative p-2.5 pb-0">
        <div className="relative aspect-video overflow-hidden rounded-[14px] bg-muted">
          {/* Image with zoom */}
          <div
            className={cn(
              "absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.06]",
              isOutOfStock && "grayscale",
            )}
          >
            <ProductImage product={item} />
          </div>

          {/* Bottom vignette */}
          <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/40 pointer-events-none z-1" />

          {/* Hover dark wash */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 pointer-events-none z-1" />

          {/* ── Status badges — bottom-left */}
          <div className="absolute bottom-2 left-2 flex items-center gap-1 z-10">
            {isFeatured && (
              <Badge className="gap-1 text-[9px] font-bold px-1.5 py-0.5 bg-primary/90 text-primary-foreground border-0 shadow-sm uppercase tracking-wide">
                <Star className="size-2.5 fill-current" /> Featured
              </Badge>
            )}
            {isNew && (
              <Badge className="text-[9px] font-bold px-1.5 py-0.5 bg-emerald-500/90 text-white border-0 shadow-sm uppercase tracking-wide">
                New
              </Badge>
            )}
            {isSeasonal && (
              <Badge className="gap-1 text-[9px] font-bold px-1.5 py-0.5 bg-violet-500/90 text-white border-0 shadow-sm uppercase tracking-wide">
                <Snowflake className="size-2.5" /> Seasonal
              </Badge>
            )}
          </div>

          {/* ── Discount ribbon — top-left */}
          {discount && !isOutOfStock && (
            <div className="absolute top-0 left-0 z-10">
              <div className="bg-destructive text-destructive-foreground text-[9px] font-black px-2.5 py-1 rounded-br-xl shadow-sm">
                -{discount.pct}% OFF
              </div>
            </div>
          )}

          {/* ── Hover action — top-right (single dropdown) */}
          <div
            className={cn(
              "absolute top-2 right-2 z-20",
              "opacity-0 -translate-y-0.5 transition-all duration-200",
              "group-hover:opacity-100 group-hover:translate-y-0",
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <button
                      className={cn(
                        "size-7.5 rounded-full flex items-center justify-center",
                        "bg-white/90 dark:bg-black/70 backdrop-blur-md shadow-md",
                        "border border-white/20 dark:border-white/10",
                        "transition-transform duration-150 hover:scale-110 active:scale-95",
                      )}
                      aria-label="More options"
                    >
                      <MoreHorizontal className="size-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Actions
                </TooltipContent>
              </Tooltip>

              <DropdownMenuContent align="end" className="w-48 rounded-xl">
                <DropdownMenuItem
                  onClick={() => onEdit(item.id!)}
                  className="cursor-pointer gap-2"
                >
                  <Pencil className="size-4" /> Edit product
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() => onToggleAvailability(item.id!, !isAvailable)}
                  className="cursor-pointer gap-2"
                >
                  {isAvailable ? (
                    <>
                      <EyeOff className="size-4" /> Hide from menu
                    </>
                  ) : (
                    <>
                      <Eye className="size-4" /> Show on menu
                    </>
                  )}
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => onToggleFeatured(item.id!, !isFeatured)}
                  className="cursor-pointer gap-2"
                >
                  <Star
                    className={cn(
                      "size-4",
                      isFeatured && "fill-primary text-primary",
                    )}
                  />
                  {isFeatured ? "Remove featured" : "Mark featured"}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2">
                    <div
                      className={cn(
                        "size-2 rounded-full",
                        STATUS_MAP[status]?.dotCls,
                      )}
                    />
                    Change status
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="rounded-xl w-44">
                    {(
                      [
                        {
                          value: "ACTIVE",
                          label: "Active",
                          dot: "bg-emerald-500",
                        },
                        {
                          value: "OUT_OF_STOCK",
                          label: "Out of stock",
                          dot: "bg-destructive",
                        },
                        {
                          value: "SEASONAL",
                          label: "Seasonal",
                          dot: "bg-violet-500",
                        },
                      ] as const
                    ).map(({ value, label, dot }) => (
                      <DropdownMenuItem
                        key={value}
                        onClick={() => onChangeStatus(item.id!, value)}
                        className={cn(
                          "cursor-pointer gap-2",
                          status === value && "bg-muted font-medium",
                        )}
                      >
                        <div className={cn("size-2 rounded-full", dot)} />
                        {label}
                        {status === value && (
                          <span className="ml-auto text-[10px] text-muted-foreground">
                            ✓
                          </span>
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* ── Out of stock overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-black/42 z-5 flex items-center justify-center">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-black shadow-lg">
                <Package className="size-3.5 text-destructive" />
                <span className="text-[11px] font-bold">Out of Stock</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Card Body */}
      <div className="flex flex-col flex-1 px-3 pt-2.5 pb-3">
        {/* Category breadcrumb */}
        {categoryLabel && (
          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">
            {categoryLabel}
          </span>
        )}

        {/* Name */}
        <h3 className="text-[13px] font-bold leading-snug line-clamp-2 text-foreground group-hover:text-primary transition-colors duration-200 mb-1">
          {item.name ?? "Untitled"}
        </h3>

        {/* Description */}
        {item.description && (
          <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed mb-2">
            {item.description}
          </p>
        )}

        {/* Meta row */}
        {(item.prepTime != null && item.prepTime > 0) ||
        (item.spiceLevel != null && item.spiceLevel > 0) ||
        (item.calories != null && item.calories > 0) ? (
          <div className="flex items-center gap-2.5 text-[10px] text-muted-foreground mb-2">
            {item.prepTime != null && item.prepTime > 0 && (
              <span className="flex items-center gap-0.5">
                <Clock3 className="size-3" /> {item.prepTime}m
              </span>
            )}
            {item.spiceLevel != null && item.spiceLevel > 0 && (
              <span className="flex items-center gap-0.5 text-critical">
                <Flame className="size-3" />{" "}
                {SPICE_LABEL[item.spiceLevel] ?? `L${item.spiceLevel}`}
              </span>
            )}
            {item.calories != null && item.calories > 0 && (
              <span>{item.calories} cal</span>
            )}
          </div>
        ) : null}

        {/* Spacer pushes footer to bottom */}
        <div className="flex-1" />

        {/* Divider */}
        <div className="h-px bg-border mb-2.5" />

        {/* Footer: dietary badges + price */}
        <div className="flex items-center justify-between gap-2">
          <DietaryBadges product={item} max={3} compact />

          <div className="flex items-baseline gap-1 shrink-0">
            {isOutOfStock ? (
              <span className="text-[12px] font-bold tabular-nums text-muted-foreground line-through">
                {formatCurrency(price)}
              </span>
            ) : discount ? (
              <>
                <span className="text-[12px] font-bold tabular-nums text-destructive">
                  {formatCurrency(price)}
                </span>
                <span className="text-[10px] tabular-nums text-muted-foreground line-through">
                  {formatCurrency(discount.compareAt)}
                </span>
              </>
            ) : (
              <span className="text-[13px] font-bold tabular-nums text-foreground">
                {formatCurrency(price)}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
