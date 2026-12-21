"use client";

import { ProductTable } from "./_components/product-table";
import type { Product } from "./_data/products";
import { SearchableFilter } from "../_components/searchable-filter";
import { useState, useMemo, useEffect, useRef } from "react";
import {
  Package, Search, X, Download, ArrowUpDown, Check,
  Building2, Filter, Boxes, Tag,
} from "lucide-react";
import { Badge }   from "@/components/ui/badge";
import { Button }  from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProducts, useCategories, useIngredients } from "@/lib/hooks/use-platform";

// ── Helpers ───────────────────────────────────────────────────────

function fmtMoney(n: number) { return `₦${Number(n).toLocaleString()}`; }
function fmtDate(iso: string) {
  try { return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(iso)); }
  catch { return "—"; }
}

function mapApiProduct(p: any): Product {
  const status = (p.status ?? "ACTIVE").toLowerCase();
  return {
    id:               p.id,
    name:             p.name ?? "—",
    category:         p.category?.name ?? "Uncategorised",
    tenantId:         p.tenant?.id   ?? p.tenantId ?? "",
    tenantName:       p.tenant?.name ?? "—",
    price:            fmtMoney(Number(p.price ?? 0)),
    priceNum:         Number(p.price ?? 0),
    currency:         "NGN",
    status:           status === "active" ? "available"
                    : status === "inactive" || status === "draft" ? "hidden"
                    : status as Product["status"],
    stockType:        "unlimited",
    stock:            null,
    lowStockThreshold: null,
    totalOrders:      p._count?.orderItems ?? 0,
    rating:           0,
    reviewCount:      0,
    createdAt:        fmtDate(p.createdAt),
    createdDate:      p.createdAt,
    updatedAt:        fmtDate(p.updatedAt),
  };
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    timer.current = setTimeout(() => setDebounced(value), delay);
    return () => { if (timer.current !== null) clearTimeout(timer.current); };
  }, [value, delay]);
  return debounced;
}

// ── Filter dropdown ───────────────────────────────────────────────

const productStatusFilters = [
  { value: "all", label: "All" },
  { value: "ACTIVE",    label: "Available" },
  { value: "OUT_OF_STOCK", label: "Out of Stock" },
  { value: "DRAFT",    label: "Draft" },
];

const productSorts = [
  { value: "newest",     label: "Newest first" },
  { value: "price-high", label: "Price: high → low" },
  { value: "price-low",  label: "Price: low → high" },
  { value: "orders-high",label: "Most ordered" },
  { value: "name-az",    label: "Name: A → Z" },
];

function FilterDropdown({ label, icon: Icon, value, onChange, options }: {
  label: string; icon: React.ElementType; value: string;
  onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  const activeLabel = options.find((o) => o.value === value)?.label;
  const isFiltered  = value !== "all";
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`gap-1.5 rounded-lg h-9 px-3 text-xs font-medium focus-visible:ring-0 ${
          isFiltered ? "border-action/40 bg-action/5 text-action hover:bg-action/10" : "border-border/60 text-sidebar-foreground/70 hover:text-sidebar-foreground"
        }`}>
          <Icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{activeLabel}</span>
          <span className="sm:hidden">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-44 max-h-64 overflow-y-auto rounded-xl border-border/60 bg-card p-1 shadow-lg">
        <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">{label}</DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border/60" />
        {options.map((opt) => (
          <DropdownMenuItem key={opt.value} onClick={() => onChange(opt.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
            value === opt.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
          }`}>
            {opt.label}
            {value === opt.value && <Check className="h-3.5 w-3.5 text-action" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ── Stats ─────────────────────────────────────────────────────────

function ProductStatsLive({ products }: { products: Product[] }) {
  const total     = products.length;
  const available = products.filter((p) => p.status === "available").length;
  const outOfStock = products.filter((p) => p.status === "out_of_stock").length;

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border/60">
        {[
          { icon: Package,       color: "action",   label: "Products",     value: total,      sub: `${available} available` },
          { icon: Boxes,         color: "info",     label: "With Orders",  value: products.filter(p => p.totalOrders > 0).length, sub: "have been ordered" },
          { icon: Tag,           color: "warning",  label: "Out of Stock", value: outOfStock, sub: "need attention" },
          { icon: Package,       color: "growth",   label: "Hidden/Draft", value: products.filter(p => p.status === "hidden" || p.status === "draft").length, sub: "not visible" },
        ].map((s) => (
          <div key={s.label} className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg bg-${s.color}/10`}>
                <s.icon className={`h-3.5 w-3.5 text-${s.color}`} />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">{s.label}</span>
            </div>
            <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{s.value}</p>
            <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

export default function ProductsPage() {
  const [activeView, setActiveView]       = useState<"products" | "ingredients" | "categories">("products");
  const [search, setSearch]               = useState("");
  const [statusFilter, setStatusFilter]   = useState("all");
  const [tenantFilter, setTenantFilter]   = useState("all");
  const [sortBy, setSortBy]               = useState("newest");

  const debouncedSearch = useDebounce(search, 300);

  const { data: productsData, isLoading } = useProducts({
    search:   debouncedSearch || undefined,
    status:   statusFilter !== "all" ? statusFilter : undefined,
    tenantId: tenantFilter !== "all" ? tenantFilter : undefined,
    limit:    200,
  });

  const products: Product[] = useMemo(
    () => (productsData?.data ?? []).map(mapApiProduct),
    [productsData],
  );

  const tenantOptions = useMemo(() => {
    const seen = new Map<string, string>();
    products.forEach((p) => { if (p.tenantId) seen.set(p.tenantId, p.tenantName); });
    return [{ value: "all", label: "All Tenants" }, ...Array.from(seen.entries()).map(([id, name]) => ({ value: id, label: name }))];
  }, [products]);

  const filtered = useMemo(() => {
    return [...products].sort((a, b) => {
      switch (sortBy) {
        case "newest":     return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
        case "price-high": return b.priceNum - a.priceNum;
        case "price-low":  return a.priceNum - b.priceNum;
        case "orders-high":return b.totalOrders - a.totalOrders;
        case "name-az":    return a.name.localeCompare(b.name);
        default:           return 0;
      }
    });
  }, [products, sortBy]);

  const activeFiltersCount = [statusFilter, tenantFilter].filter((f) => f !== "all").length;

  const handleViewChange = (view: typeof activeView) => {
    setActiveView(view);
    setSearch("");
    setStatusFilter("all");
    setTenantFilter("all");
    setSortBy("newest");
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <Package className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Products</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">
          Manage products, ingredients, and categories across all Mikrochop tenants.
        </p>
      </div>

      <ProductStatsLive products={activeView === "products" ? products : []} />

      {/* Toolbar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center rounded-xl border border-border/60 bg-card p-1">
            {(["products", "ingredients", "categories"] as const).map((view) => {
              const Icon  = view === "products" ? Package : view === "ingredients" ? Boxes : Tag;
              const count = view === "products" ? (productsData?.meta.total ?? products.length) : 0;
              const isActive = activeView === view;
              return (
                <button key={view} onClick={() => handleViewChange(view)} className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-all capitalize ${
                  isActive ? "bg-action text-action-foreground shadow-sm" : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}>
                  <Icon className="h-3.5 w-3.5" />
                  {view.charAt(0).toUpperCase() + view.slice(1)}
                  {view === "products" && (
                    <Badge className={`h-4.5 min-w-4.5 rounded-full border-0 px-1 text-[10px] ${
                      isActive ? "bg-action-foreground/20 text-action-foreground" : "bg-sidebar-foreground/10 text-sidebar-foreground/50"
                    }`}>{count}</Badge>
                  )}
                </button>
              );
            })}
          </div>

          <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground">
            <Download className="h-3.5 w-3.5" /><span className="hidden sm:inline">Export</span>
          </Button>
        </div>

        {activeView === "products" && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <FilterDropdown label="Status" icon={Filter} value={statusFilter} onChange={setStatusFilter} options={productStatusFilters} />
              <SearchableFilter label="Tenant" icon={Building2} value={tenantFilter} onChange={setTenantFilter} options={tenantOptions} />

              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground focus-visible:ring-0">
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    <span className="hidden lg:inline">{productSorts.find((s) => s.value === sortBy)?.label ?? "Sort"}</span>
                    <span className="lg:hidden">Sort</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={4} className="w-48 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                  <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">Sort by</DropdownMenuLabel>
                  <DropdownMenuSeparator className="my-1 bg-border/60" />
                  {productSorts.map((s) => (
                    <DropdownMenuItem key={s.value} onClick={() => setSortBy(s.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
                      sortBy === s.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
                    }`}>
                      {s.label}
                      {sortBy === s.value && <Check className="h-3.5 w-3.5 text-action" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {activeFiltersCount > 0 && (
                <button
                  onClick={() => { setStatusFilter("all"); setTenantFilter("all"); }}
                  className="text-xs text-action hover:text-action/80 underline ml-1 whitespace-nowrap"
                >
                  Clear {activeFiltersCount} filter{activeFiltersCount > 1 ? "s" : ""}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      {activeView === "products" && (
        isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-xl bg-sidebar-border" />
            ))}
          </div>
        ) : (
          <ProductTable products={filtered} />
        )
      )}

      {activeView === "ingredients" && (
        <IngredientsTab search={search} />
      )}

      {activeView === "categories" && (
        <CategoriesTab search={search} />
      )}
    </div>
  );
}

// ── Ingredients tab ───────────────────────────────────────────────

function IngredientsTab({ search }: { search: string }) {
  const debouncedSearch = useDebounce(search, 300);
  const { data, isLoading } = useIngredients({ search: debouncedSearch || undefined, limit: 200 });
  const ingredients = data?.data ?? [];

  return isLoading ? (
    <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl bg-sidebar-border" />)}</div>
  ) : ingredients.length === 0 ? (
    <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-20 text-sidebar-foreground/30">
      <Boxes className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
      <p className="text-sm font-medium">No ingredients found</p>
    </div>
  ) : (
    <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/60 bg-sidebar-accent/30">
            <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Name</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden sm:table-cell">Tenant</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden md:table-cell">Supplier</th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Stock</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden lg:table-cell">Unit</th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden lg:table-cell">Recipes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {ingredients.map((ing: any) => {
            const isLow = ing.currentStock != null && ing.reorderPoint != null && ing.currentStock <= ing.reorderPoint;
            return (
              <tr key={ing.id} className="hover:bg-sidebar-accent/30 transition-colors">
                <td className="px-4 py-3">
                  <p className="text-sm font-medium text-sidebar-foreground">{ing.name}</p>
                  {isLow && <span className="text-[10px] font-semibold text-warning">Low stock</span>}
                </td>
                <td className="px-4 py-3 hidden sm:table-cell text-xs text-sidebar-foreground/60">{ing.tenant?.name ?? "—"}</td>
                <td className="px-4 py-3 hidden md:table-cell text-xs text-sidebar-foreground/60">{ing.supplier?.name ?? "—"}</td>
                <td className="px-4 py-3 text-right text-sm font-semibold text-sidebar-foreground">
                  <span className={isLow ? "text-warning" : ""}>{ing.currentStock ?? "—"}</span>
                </td>
                <td className="px-4 py-3 hidden lg:table-cell text-xs text-sidebar-foreground/50">{ing.unit ?? "—"}</td>
                <td className="px-4 py-3 hidden lg:table-cell text-right text-xs text-sidebar-foreground/50">{ing._count?.recipes ?? 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="border-t border-border/60 px-4 py-2 text-xs text-sidebar-foreground/40">
        {ingredients.length} of {data?.meta?.total ?? ingredients.length} ingredients
      </div>
    </div>
  );
}

// ── Categories tab ────────────────────────────────────────────────

function CategoriesTab({ search }: { search: string }) {
  const debouncedSearch = useDebounce(search, 300);
  const { data, isLoading } = useCategories({ search: debouncedSearch || undefined, limit: 200 });
  const categories = data?.data ?? [];

  return isLoading ? (
    <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl bg-sidebar-border" />)}</div>
  ) : categories.length === 0 ? (
    <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-20 text-sidebar-foreground/30">
      <Tag className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
      <p className="text-sm font-medium">No categories found</p>
    </div>
  ) : (
    <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/60 bg-sidebar-accent/30">
            <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Name</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden sm:table-cell">Tenant</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden md:table-cell">Description</th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Products</th>
            <th className="px-4 py-3 text-center text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden lg:table-cell">Active</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {categories.map((cat: any) => (
            <tr key={cat.id} className="hover:bg-sidebar-accent/30 transition-colors">
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  {cat.image && (
                    <img src={cat.image} alt="" className="h-7 w-7 rounded-md object-cover bg-sidebar-accent/50" />
                  )}
                  <p className="text-sm font-medium text-sidebar-foreground">{cat.name}</p>
                </div>
              </td>
              <td className="px-4 py-3 hidden sm:table-cell text-xs text-sidebar-foreground/60">{cat.tenant?.name ?? "—"}</td>
              <td className="px-4 py-3 hidden md:table-cell text-xs text-sidebar-foreground/50 max-w-xs truncate">{cat.description ?? "—"}</td>
              <td className="px-4 py-3 text-right text-sm font-semibold text-sidebar-foreground">{cat._count?.products ?? 0}</td>
              <td className="px-4 py-3 hidden lg:table-cell text-center">
                <span className={`inline-flex h-2 w-2 rounded-full ${cat.isActive !== false ? "bg-growth" : "bg-sidebar-foreground/20"}`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-border/60 px-4 py-2 text-xs text-sidebar-foreground/40">
        {categories.length} of {data?.meta?.total ?? categories.length} categories
      </div>
    </div>
  );
}
