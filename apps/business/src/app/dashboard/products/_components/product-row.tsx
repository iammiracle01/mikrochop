// app/dashboard/products/_components/product-row.tsx
"use client";

import { ChevronRight, Layers3, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils/format";
import {
  type Product,
  ProductThumb,
  StatusBadge,
  getProductCategory,
  getProductPrice,
  getProductStatus,
  getDiscount,
  isProductActive,
} from "./product-primitives";

// ─── Date helpers ─────────────────────────────────────────────────────────────

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

function formatDateShort(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
}

function timeAgo(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;

  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60_000);
  const hrs = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);

  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days < 30) return `${days}d ago`;
  return null;
}

// ─── Desktop row ──────────────────────────────────────────────────────────────

export function DesktopProductRow({
  product,
  onNavigate,
}: {
  product: Product;
  onNavigate: (id: string) => void;
}) {
  const status = getProductStatus(product);
  const active = isProductActive(product);
  const catName = getProductCategory(product);
  const price = getProductPrice(product);
  const discount = getDiscount(product);
  const relative = timeAgo(product.createdAt);

  return (
    <TableRow
      onClick={() => product.id && onNavigate(product.id)}
      className="cursor-pointer group transition-colors hover:bg-hover/50"
    >
      {/* Product */}
      <TableCell className="py-3">
        <div className="flex items-center gap-3 min-w-0">
          <ProductThumb product={product} className="h-9 w-9 rounded-xl" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p
                className={cn(
                  "text-[13px] font-bold truncate max-w-50 transition-colors",
                  active
                    ? "text-text-primary group-hover:text-action"
                    : "text-text-disabled",
                )}
              >
                {product.name ?? "Untitled"}
              </p>
              {product.isFeatured && (
                <Sparkles
                  size={12}
                  className="text-premium fill-premium/30 shrink-0"
                />
              )}
            </div>
            {product.description && (
              <p className="text-[11px] text-text-disabled truncate max-w-50 mt-0.5">
                {product.description}
              </p>
            )}
          </div>
        </div>
      </TableCell>

      {/* Category */}
      <TableCell className="py-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers3 size={11} className="text-text-disabled shrink-0" />
          <span className="text-[12px] text-text-secondary font-medium truncate">
            {catName}
          </span>
        </div>
      </TableCell>

      {/* Price */}
      <TableCell className="py-3 text-right">
        <p className="text-[13px] font-bold text-text-primary tabular-nums">
          {formatCurrency(price)}
        </p>
        {discount && (
          <p className="text-[10px] mt-0.5 leading-none">
            <span className="text-text-disabled line-through tabular-nums">
              {formatCurrency(discount.compareAt)}
            </span>
            <span className="ml-1.5 font-semibold text-critical">
              {discount.pct}% off
            </span>
          </p>
        )}
      </TableCell>

      {/* Status */}
      <TableCell className="py-3 text-center">
        <StatusBadge status={status} isAvailable={product.isAvailable} />
      </TableCell>

      {/* Date added */}
      <TableCell className="py-3">
        <p className="text-[11px] text-text-secondary tabular-nums">
          {formatDate(product.createdAt)}
        </p>
        {relative && (
          <p className="text-[10px] text-text-disabled mt-0.5">{relative}</p>
        )}
      </TableCell>

      {/* Chevron */}
      <TableCell className="py-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center text-text-disabled group-hover:text-action group-hover:bg-action/8 transition-all">
          <ChevronRight size={14} />
        </div>
      </TableCell>
    </TableRow>
  );
}

// ─── Mobile row ───────────────────────────────────────────────────────────────

export function MobileProductRow({
  product,
  onNavigate,
}: {
  product: Product;
  onNavigate: (id: string) => void;
}) {
  const status = getProductStatus(product);
  const active = isProductActive(product);
  const catName = getProductCategory(product);
  const price = getProductPrice(product);
  const discount = getDiscount(product);

  return (
    <div
      onClick={() => product.id && onNavigate(product.id)}
      className="px-4 py-3.5 cursor-pointer transition-colors hover:bg-hover/50"
    >
      {/* Top row */}
      <div className="flex items-center gap-3">
        <ProductThumb product={product} className="h-11 w-11 rounded-xl" />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p
              className={cn(
                "text-[13px] font-bold truncate",
                active ? "text-text-primary" : "text-text-disabled",
              )}
            >
              {product.name ?? "Untitled"}
            </p>
            {product.isFeatured && (
              <Sparkles
                size={11}
                className="text-premium fill-premium/30 shrink-0"
              />
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Layers3 size={9} className="text-text-disabled shrink-0" />
            <span className="text-[11px] text-text-disabled truncate">
              {catName}
            </span>
            <span className="text-[10px] text-border-strong">·</span>
            <span className="text-[11px] text-text-disabled tabular-nums">
              {formatDateShort(product.createdAt)}
            </span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[14px] font-black text-text-primary tabular-nums">
            {formatCurrency(price)}
          </p>
          {discount && (
            <p className="text-[10px] mt-0.5 leading-none">
              <span className="text-text-disabled line-through tabular-nums">
                {formatCurrency(discount.compareAt)}
              </span>
              <span className="ml-1 font-semibold text-critical">
                {discount.pct}% off
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div className="flex items-center gap-2 mt-2.5 ml-14">
        <StatusBadge status={status} isAvailable={product.isAvailable} />
        <ChevronRight size={13} className="text-text-disabled ml-auto" />
      </div>
    </div>
  );
}
