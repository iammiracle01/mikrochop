// app/dashboard/categories/_components/category-primitives.tsx
"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CategoryChild {
  id: string;
  name?: string | null;
  description?: string | null;
  slug?: string | null;
  icon?: string | null;
  isActive?: boolean;
  sortOrder?: number | null;
  createdAt?: string | null;
  _count?: { products?: number | null } | null;
}

export interface Category {
  id?: string;
  name?: string | null;
  description?: string | null;
  icon?: string | null;
  slug?: string | null;
  isActive?: boolean;
  sortOrder?: number | null;
  parentId?: string | null;
  parent?: { id?: string; name?: string | null; slug?: string | null } | null;
  children?: CategoryChild[] | null;
  _count?: { products?: number | null } | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface CategoryDetail extends Category {
  id: string;
  products?: CategoryProduct[];
}

export interface CategoryProduct {
  id: string;
  name?: string | null;
  price?: number | string | null;
  status?: string | null;
  isAvailable?: boolean;
  isFeatured?: boolean;
  images?: { url?: string | null }[];
  _count?: { orderItems?: number | null } | null;
}

// ─── Status badge ─────────────────────────────────────────────────────────────

export function CategoryStatusBadge({ active }: { active: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 text-[10px] font-bold rounded-full px-2.5 py-1",
        active
          ? "text-growth bg-growth/8 border-growth/20"
          : "text-text-disabled bg-sunken border-border-subtle",
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          active ? "bg-growth" : "bg-text-disabled",
        )}
      />
      {active ? "Active" : "Inactive"}
    </Badge>
  );
}

// ─── Icon display ─────────────────────────────────────────────────────────────

export function CategoryIcon({
  icon,
  size = "md",
  className,
}: {
  icon?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeMap = {
    sm: "w-9 h-9 text-lg",
    md: "w-12 h-12 text-xl",
    lg: "w-16 h-16 text-2xl",
  };
  return (
    <div
      className={cn(
        "rounded-2xl bg-sunken border border-border-subtle flex items-center justify-center shrink-0",
        sizeMap[size],
        className,
      )}
    >
      {icon || "🗂️"}
    </div>
  );
}

// ─── Icon suggestions ─────────────────────────────────────────────────────────

export const ICON_SUGGESTIONS = [
  "🍽️",
  "🍕",
  "🍔",
  "🥗",
  "🍰",
  "☕",
  "🥤",
  "🍺",
  "🍣",
  "🌮",
  "🥩",
  "🍜",
  "🥘",
  "🫕",
  "🧆",
  "🥙",
  "🌯",
  "🥪",
  "🧁",
  "🍩",
  "🍦",
  "🥞",
  "🧇",
  "🫔",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function formatDate(iso?: string | null): string {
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

export function fmtRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  if (m < 1) return "Just now";
  if (h < 1) return `${m}m ago`;
  if (d < 1) return `${h}h ago`;
  if (d === 1) return "Yesterday";
  if (d < 30) return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}
