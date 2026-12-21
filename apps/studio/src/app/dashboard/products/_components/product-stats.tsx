"use client";

import type { Product, Ingredient } from "../_data/products";
import {
  Package,
  AlertTriangle,
  XCircle,
  TrendingUp,
} from "lucide-react";

interface StatsProps {
  products: Product[];
  ingredients: Ingredient[];
}

export function ProductStats({ products, ingredients }: StatsProps) {
  const totalProducts = products.length;
  const availableProducts = products.filter((p) => p.status === "available").length;
  const lowStockProducts = products.filter(
    (p) => p.stockType === "tracked" && p.stock !== null && p.lowStockThreshold !== null && p.stock <= p.lowStockThreshold && p.stock > 0
  ).length;
  const outOfStockProducts = products.filter((p) => p.status === "out_of_stock" || (p.stockType === "tracked" && p.stock === 0)).length;

  const lowStockIngredients = ingredients.filter((i) => i.status === "low_stock").length;
  const outOfStockIngredients = ingredients.filter((i) => i.status === "out_of_stock").length;

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border/60">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-action/10">
              <Package className="h-3.5 w-3.5 text-action" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Products</span>
          </div>
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{totalProducts}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{availableProducts} available</p>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-warning/10">
              <AlertTriangle className="h-3.5 w-3.5 text-warning" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Low Stock</span>
          </div>
          <p className="text-2xl font-bold font-display text-warning tabular-nums">{lowStockProducts + lowStockIngredients}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{lowStockProducts} products · {lowStockIngredients} ingredients</p>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-critical/10">
              <XCircle className="h-3.5 w-3.5 text-critical" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Out of Stock</span>
          </div>
          <p className="text-2xl font-bold font-display text-critical tabular-nums">{outOfStockProducts + outOfStockIngredients}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{outOfStockProducts} products · {outOfStockIngredients} ingredients</p>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-growth/10">
              <TrendingUp className="h-3.5 w-3.5 text-growth" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Ingredients</span>
          </div>
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{ingredients.length}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{ingredients.filter((i) => i.status === "in_stock").length} in stock</p>
        </div>
      </div>
    </div>
  );
}