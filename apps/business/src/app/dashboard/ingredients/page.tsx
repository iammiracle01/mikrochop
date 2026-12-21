// app/dashboard/ingredients/page.tsx
"use client";

/**
 * Ingredients listing — operational ledger.
 *
 * Layout: working-surface lite. Description + CTA on top, low-stock banner
 * (when applicable), pivot strip (All / In stock / Low / Out / By supplier),
 * search, dense table with stock health indicators.
 *
 * Each row shows: name + unit, current vs min stock w/ bar, cost/unit,
 * supplier, status. Hover reveals quick actions (record movement / edit /
 * delete).
 */

import { useMemo, useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  X,
  Trash2,
  AlertTriangle,
  ChevronRight,
  Scale,
  Truck,
  ArrowUpDown,
  ChevronDown,
  Check,
  Boxes,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useIngredients,
  useLowStock,
  useSuppliers,
  useDeleteIngredient,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Ingredient {
  id?: string;
  name?: string | null;
  unit?: string | null;
  currentStock?: number | string | null;
  stock?: number | string | null;
  minStock?: number | string | null;
  reorderLevel?: number | string | null;
  costPerUnit?: number | string | null;
  supplier?: { id?: string; name?: string | null } | null;
  supplierId?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

const UNIT_LABEL: Record<string, string> = {
  KG: "kg", G: "g", L: "L", ML: "ml",
  UNIT: "units", DOZEN: "dozen", BUNCH: "bunches",
  SLICE: "slices", PORTION: "portions",
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function getStock(i: Ingredient): number {
  return Number(i.currentStock ?? i.stock ?? 0);
}
function getMin(i: Ingredient): number {
  return Number(i.minStock ?? i.reorderLevel ?? 0);
}
function getCost(i: Ingredient): number {
  return Number(i.costPerUnit ?? 0);
}
function unitFor(i: Ingredient): string {
  if (!i.unit) return "";
  return UNIT_LABEL[i.unit] ?? i.unit.toLowerCase();
}

function stockStatus(i: Ingredient): "out" | "low" | "ok" {
  const cur = getStock(i);
  const min = getMin(i);
  if (cur <= 0) return "out";
  if (min > 0 && cur < min) return "low";
  return "ok";
}

// ─── Pivot views ────────────────────────────────────────────────────────────

interface PivotView {
  id: string;
  label: string;
  predicate: (i: Ingredient) => boolean;
}

const VIEWS: PivotView[] = [
  { id: "all", label: "All",         predicate: ()  => true },
  { id: "ok",  label: "In stock",    predicate: i   => stockStatus(i) === "ok"  },
  { id: "low", label: "Low",         predicate: i   => stockStatus(i) === "low" },
  { id: "out", label: "Out of stock",predicate: i   => stockStatus(i) === "out" },
];

type SortOption = "name-asc" | "name-desc" | "stock-asc" | "stock-desc" | "cost-desc";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "name-asc",   label: "Name (A → Z)" },
  { value: "name-desc",  label: "Name (Z → A)" },
  { value: "stock-asc",  label: "Stock (low → high)" },
  { value: "stock-desc", label: "Stock (high → low)" },
  { value: "cost-desc",  label: "Cost (high → low)" },
];

function sortIngredients(items: Ingredient[], sort: SortOption): Ingredient[] {
  const arr = [...items];
  switch (sort) {
    case "name-asc":   return arr.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    case "name-desc":  return arr.sort((a, b) => (b.name ?? "").localeCompare(a.name ?? ""));
    case "stock-asc":  return arr.sort((a, b) => getStock(a) - getStock(b));
    case "stock-desc": return arr.sort((a, b) => getStock(b) - getStock(a));
    case "cost-desc":  return arr.sort((a, b) => getCost(b) - getCost(a));
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// PAGE
// ═══════════════════════════════════════════════════════════════════════════

export default function IngredientsPage() {
  const router         = useRouter();
  const ingredientsQ   = useIngredients({ limit: 200 } as any);
  const lowStockQ      = useLowStock();
  const suppliersQ     = useSuppliers();
  const deleteIng      = useDeleteIngredient();

  const ingredients = asArray<Ingredient>(ingredientsQ.data);
  const lowStock    = asArray<Ingredient>(lowStockQ.data);
  const suppliers   = asArray<any>(suppliersQ.data);

  const [activeView, setActiveView] = useState<string>("all");
  const [search,     setSearch]     = useState("");
  const [supplierId, setSupplierId] = useState<string>("all");
  const [sort,       setSort]       = useState<SortOption>("name-asc");
  const [selected,   setSelected]   = useState<Set<string>>(new Set());

  // ── Counts per view ─────────────────────────────────────────────────────
  const viewCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const v of VIEWS) c[v.id] = 0;
    for (const i of ingredients) {
      for (const v of VIEWS) if (v.predicate(i)) c[v.id]++;
    }
    return c;
  }, [ingredients]);

  // ── Filter pipeline ─────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const view = VIEWS.find((v) => v.id === activeView) ?? VIEWS[0];
    let r = ingredients.filter(view.predicate);

    if (supplierId !== "all") {
      r = r.filter((i) => (i.supplier?.id ?? i.supplierId) === supplierId);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((i) =>
        [i.name ?? "", i.supplier?.name ?? "", i.unit ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }

    return sortIngredients(r, sort);
  }, [ingredients, activeView, supplierId, search, sort]);

  // Drop selections that fall outside the visible set
  useEffect(() => {
    setSelected((prev) => {
      const visible = new Set(filtered.map((i) => i.id).filter(Boolean) as string[]);
      const next = new Set<string>();
      for (const id of prev) if (visible.has(id)) next.add(id);
      return next.size === prev.size ? prev : next;
    });
  }, [filtered]);

  const navigate = useCallback(
    (id?: string) => id && router.push(`/dashboard/ingredients/${id}`),
    [router],
  );

  const toggleSelect = (id?: string) => {
    if (!id) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((i) => i.id && selected.has(i.id));

  const toggleAllVisible = () => {
    setSelected((prev) => {
      if (allVisibleSelected) {
        const next = new Set(prev);
        for (const i of filtered) if (i.id) next.delete(i.id);
        return next;
      }
      const next = new Set(prev);
      for (const i of filtered) if (i.id) next.add(i.id);
      return next;
    });
  };

  const handleBulkDelete = () => {
    const n = selected.size;
    if (n === 0) return;
    if (!confirm(`Delete ${n} ingredient${n === 1 ? "" : "s"}?`)) return;
    for (const id of selected) deleteIng.mutate({ ingredientId: id });
    setSelected(new Set());
  };

  const activeSupplier = suppliers.find((s) => s.id === supplierId);
  const lowStockCount  = lowStock.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      {/* Intro band */}
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Track stock, set reorder thresholds, and link suppliers. Used in
          product recipes for stock and cost tracking.
        </p>
        <button
          type="button"
          onClick={() => router.push("/dashboard/ingredients/new")}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} />
          New ingredient
        </button>
      </header>

      {/* Low stock banner */}
      {lowStockCount > 0 && activeView !== "low" && activeView !== "out" && (
        <button
          type="button"
          onClick={() => setActiveView("low")}
          className="group flex w-full items-center gap-3 rounded-xl border border-border-subtle bg-card px-4 py-3 mb-5 text-left hover:border-text-primary/20 hover:bg-hover transition-colors"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-critical/10">
            <AlertTriangle size={13} className="text-critical" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-text-primary">
              <span className="tabular-nums">{lowStockCount}</span>{" "}
              {lowStockCount === 1 ? "ingredient is" : "ingredients are"} below the reorder threshold
            </p>
            <p className="text-[11px] text-text-tertiary">
              Restock before they run out and block your product orders.
            </p>
          </div>
          <span className="text-[11.5px] font-semibold text-text-tertiary group-hover:text-text-primary transition-colors flex items-center gap-1">
            Show me
            <ChevronRight size={12} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      )}

      {/* Pivot strip */}
      <PivotStrip
        activeView={activeView}
        counts={viewCounts}
        onSelect={setActiveView}
      />

      {/* Toolbar OR bulk action bar */}
      <div className="mt-3">
        {selected.size > 0 ? (
          <BulkActionBar
            count={selected.size}
            onClear={() => setSelected(new Set())}
            onDelete={handleBulkDelete}
          />
        ) : (
          <Toolbar
            search={search}
            onSearch={setSearch}
            supplierId={supplierId}
            activeSupplierName={activeSupplier?.name ?? null}
            suppliers={suppliers}
            onSupplier={setSupplierId}
            sort={sort}
            activeSortLabel={SORT_OPTIONS.find((s) => s.value === sort)!.label}
            onSort={setSort}
          />
        )}
      </div>

      {(search.trim() !== "" || supplierId !== "all") && (
        <div className="flex items-center justify-between mt-3 mb-2 text-[11px] text-text-disabled">
          <span className="tabular-nums">
            {filtered.length} {filtered.length === 1 ? "match" : "matches"}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSupplierId("all");
            }}
            className="font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="mt-4">
        {ingredientsQ.isLoading ? (
          <TableSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState
            hasFilters={search.trim() !== "" || supplierId !== "all" || activeView !== "all"}
            totalIngredients={ingredients.length}
            onClearFilters={() => {
              setSearch("");
              setSupplierId("all");
              setActiveView("all");
            }}
            onAddNew={() => router.push("/dashboard/ingredients/new")}
          />
        ) : (
          <Ledger
            ingredients={filtered}
            selected={selected}
            allVisibleSelected={allVisibleSelected}
            onToggleSelect={(id) => toggleSelect(id)}
            onToggleAllVisible={toggleAllVisible}
            onNavigate={navigate}
          />
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// PIVOT
// ═══════════════════════════════════════════════════════════════════════════

function PivotStrip({
  activeView,
  counts,
  onSelect,
}: {
  activeView: string;
  counts:     Record<string, number>;
  onSelect:   (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5">
      {VIEWS.map((v) => {
        const isActive = activeView === v.id;
        const count    = counts[v.id] ?? 0;
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onSelect(v.id)}
            className={cn(
              "inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-text-tertiary hover:text-text-primary hover:bg-hover",
            )}
          >
            {v.id === "low" && (
              <AlertTriangle
                size={11}
                strokeWidth={2.25}
                className={isActive ? "text-primary-foreground" : "text-critical"}
              />
            )}
            {v.label}
            <span
              className={cn(
                "text-[10.5px] font-bold tabular-nums tracking-tight",
                isActive ? "text-primary-foreground/70" : "text-text-disabled",
              )}
            >
              {count.toLocaleString()}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// TOOLBAR
// ═══════════════════════════════════════════════════════════════════════════

function Toolbar({
  search,
  onSearch,
  supplierId,
  activeSupplierName,
  suppliers,
  onSupplier,
  sort,
  activeSortLabel,
  onSort,
}: {
  search:             string;
  onSearch:           (v: string) => void;
  supplierId:         string;
  activeSupplierName: string | null;
  suppliers:          any[];
  onSupplier:         (id: string) => void;
  sort:               SortOption;
  activeSortLabel:    string;
  onSort:             (v: SortOption) => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="relative flex-1 min-w-50">
        <Search
          size={13}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search ingredients…"
          className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <DropdownChip
        active={supplierId !== "all"}
        icon={Truck}
        label={activeSupplierName ?? "All suppliers"}
      >
        <DropdownItem active={supplierId === "all"} onSelect={() => onSupplier("all")}>
          All suppliers
        </DropdownItem>
        <div className="my-1 h-px bg-border-subtle" />
        {suppliers.map((s) => (
          <DropdownItem
            key={s.id}
            active={supplierId === s.id}
            onSelect={() => onSupplier(s.id)}
          >
            {s.name ?? "Unnamed"}
          </DropdownItem>
        ))}
      </DropdownChip>

      <DropdownChip
        active={sort !== "name-asc"}
        icon={ArrowUpDown}
        label={activeSortLabel}
      >
        {SORT_OPTIONS.map((s) => (
          <DropdownItem
            key={s.value}
            active={sort === s.value}
            onSelect={() => onSort(s.value)}
          >
            {s.label}
          </DropdownItem>
        ))}
      </DropdownChip>
    </div>
  );
}

function DropdownChip({
  active,
  icon: Icon,
  label,
  children,
}: {
  active:   boolean;
  icon?:    React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label:    string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest("[data-dropdown]");
      if (!el) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className="relative shrink-0" data-dropdown>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12px] font-semibold transition-colors",
          active
            ? "border-text-primary/30 text-text-primary"
            : "border-border-subtle text-text-secondary hover:text-text-primary hover:bg-hover",
        )}
      >
        {Icon && <Icon size={12} className="text-text-tertiary" />}
        <span className="truncate max-w-36">{label}</span>
        <ChevronDown size={11} className="text-text-tertiary" />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-30 mt-2 min-w-56 rounded-xl border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] max-h-80 overflow-y-auto thin-scrollbar"
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function DropdownItem({
  active,
  onSelect,
  children,
}: {
  active:   boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors",
        active
          ? "bg-sunken text-text-primary font-semibold"
          : "text-text-secondary hover:bg-hover hover:text-text-primary",
      )}
    >
      <span
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-md border",
          active ? "border-text-primary bg-primary" : "border-border-subtle",
        )}
      >
        {active && <Check size={9} strokeWidth={3} className="text-primary-foreground" />}
      </span>
      <span className="truncate">{children}</span>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// BULK
// ═══════════════════════════════════════════════════════════════════════════

function BulkActionBar({
  count,
  onClear,
  onDelete,
}: {
  count:    number;
  onClear:  () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-text-primary/20 bg-card px-3 py-1.5 flex-wrap">
      <button
        type="button"
        onClick={onClear}
        className="flex h-7 w-7 items-center justify-center rounded-full text-text-tertiary hover:bg-hover hover:text-text-primary transition-colors"
        title="Clear selection"
      >
        <X size={13} />
      </button>
      <span className="text-[12px] font-semibold text-text-primary px-1">
        <span className="tabular-nums">{count}</span> selected
      </span>
      <div className="h-4 w-px bg-border-subtle ml-auto" />
      <button
        type="button"
        onClick={onDelete}
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-critical hover:bg-critical/10 transition-colors"
      >
        <Trash2 size={12} strokeWidth={2.25} />
        Delete
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// LEDGER (table)
// ═══════════════════════════════════════════════════════════════════════════

function Ledger({
  ingredients,
  selected,
  allVisibleSelected,
  onToggleSelect,
  onToggleAllVisible,
  onNavigate,
}: {
  ingredients:         Ingredient[];
  selected:            Set<string>;
  allVisibleSelected:  boolean;
  onToggleSelect:      (id?: string) => void;
  onToggleAllVisible:  () => void;
  onNavigate:          (id?: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle">
      <div className="hidden sm:grid grid-cols-[36px_1fr_180px_140px_140px_44px] items-center gap-3 border-b border-border-subtle bg-sunken/40 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
        <div className="flex items-center justify-center">
          <Checkbox checked={allVisibleSelected} onChange={onToggleAllVisible} />
        </div>
        <div>Ingredient</div>
        <div>Stock</div>
        <div className="text-right">Cost / unit</div>
        <div>Supplier</div>
        <div />
      </div>

      {ingredients.map((i, idx) => {
        const status     = stockStatus(i);
        const isSelected = !!i.id && selected.has(i.id);
        const cur        = getStock(i);
        const min        = getMin(i);
        const unit       = unitFor(i);
        const cost       = getCost(i);
        return (
          <div
            key={i.id ?? idx}
            className={cn(
              "group sm:grid sm:grid-cols-[36px_1fr_180px_140px_140px_44px] flex flex-col sm:flex-row sm:items-center gap-3 px-3 py-2.5 transition-colors",
              idx < ingredients.length - 1 && "border-b border-border-subtle",
              isSelected ? "bg-sunken/60" : "bg-background hover:bg-hover",
            )}
          >
            <div className="hidden sm:flex items-center justify-center">
              <Checkbox checked={isSelected} onChange={() => onToggleSelect(i.id)} />
            </div>

            <button
              type="button"
              onClick={() => onNavigate(i.id)}
              className="flex items-center gap-2.5 min-w-0 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary">
                <Scale size={14} strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-text-primary truncate">
                  {i.name ?? "Unnamed ingredient"}
                </p>
                <p className="text-[10.5px] text-text-disabled mt-0.5">
                  Tracked in {unit || "units"}
                </p>
              </div>
            </button>

            {/* Stock cell */}
            <div className="hidden sm:block">
              <StockBar current={cur} min={min} unit={unit} status={status} />
            </div>

            {/* Cost */}
            <div className="hidden sm:block text-right">
              {cost > 0 ? (
                <>
                  <p className="text-[13px] font-semibold tabular-nums text-text-primary">
                    {formatCurrency(cost)}
                  </p>
                  <p className="text-[10.5px] text-text-disabled">
                    per {unit || "unit"}
                  </p>
                </>
              ) : (
                <p className="text-[12px] text-text-disabled">—</p>
              )}
            </div>

            {/* Supplier */}
            <div className="hidden sm:flex items-center gap-1.5 min-w-0">
              {i.supplier?.name ? (
                <>
                  <Truck size={11} className="text-text-disabled shrink-0" />
                  <span className="text-[12px] text-text-secondary truncate">
                    {i.supplier.name}
                  </span>
                </>
              ) : (
                <span className="text-[11.5px] text-text-disabled italic">
                  No supplier
                </span>
              )}
            </div>

            {/* Hover chevron */}
            <div className="hidden sm:flex items-center justify-end">
              <ChevronRight
                size={13}
                className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity"
              />
            </div>

            {/* Mobile bottom row */}
            <div className="sm:hidden flex items-center justify-between gap-3 -mt-1">
              <StockBar current={cur} min={min} unit={unit} status={status} />
              {cost > 0 && (
                <p className="text-[12px] font-semibold tabular-nums text-text-primary shrink-0">
                  {formatCurrency(cost)} <span className="text-text-disabled">/ {unit || "u"}</span>
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StockBar({
  current,
  min,
  unit,
  status,
}: {
  current: number;
  min:     number;
  unit:    string;
  status:  "out" | "low" | "ok";
}) {
  // Bar fill: cap at 100% of min*2 so a healthy ingredient sits at the top.
  const target  = min > 0 ? min * 2 : Math.max(current, 1);
  const pct     = Math.min(100, Math.max(0, (current / target) * 100));
  const barCls =
    status === "out"
      ? "bg-critical"
      : status === "low"
        ? "bg-critical/60"
        : "bg-growth";
  const tonalCls =
    status === "out"
      ? "text-critical"
      : status === "low"
        ? "text-critical"
        : "text-text-primary";

  return (
    <div className="space-y-1.5 min-w-0">
      <div className="flex items-baseline gap-1.5">
        <p className={cn("text-[13px] font-bold tabular-nums", tonalCls)}>
          {current.toLocaleString()}
        </p>
        <span className="text-[10.5px] text-text-disabled">
          {unit || ""}
        </span>
        {min > 0 && (
          <span className="text-[10.5px] text-text-disabled ml-auto">
            min {min.toLocaleString()}
          </span>
        )}
      </div>
      <div className="h-1 w-full rounded-full bg-sunken overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", barCls)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function Checkbox({
  checked,
  onChange,
}: {
  checked:  boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={cn(
        "flex h-4 w-4 items-center justify-center rounded-md border transition-colors",
        checked
          ? "border-text-primary bg-primary"
          : "border-border-subtle bg-card hover:border-text-primary/40",
      )}
    >
      {checked && <Check size={10} strokeWidth={3} className="text-primary-foreground" />}
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// EMPTY + SKELETON
// ═══════════════════════════════════════════════════════════════════════════

function EmptyState({
  hasFilters,
  totalIngredients,
  onClearFilters,
  onAddNew,
}: {
  hasFilters:       boolean;
  totalIngredients: number;
  onClearFilters:   () => void;
  onAddNew:         () => void;
}) {
  const truly = totalIngredients === 0;
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Boxes size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        {truly ? "No ingredients tracked yet" : "No matches"}
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        {truly
          ? "Add ingredients to track stock levels and link them to product recipes."
          : "Try clearing your filters or a different search."}
      </p>
      <div className="mt-5 flex items-center justify-center gap-2">
        {!truly && hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        )}
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
        >
          <Plus size={13} strokeWidth={2.5} />
          New ingredient
        </button>
      </div>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="rounded-xl border border-border-subtle overflow-hidden animate-pulse">
      <div className="border-b border-border-subtle bg-sunken/30 h-9" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 px-3 py-3 border-b border-border-subtle last:border-0"
        >
          <div className="h-4 w-4 rounded bg-sunken shrink-0" />
          <div className="h-9 w-9 rounded-lg bg-sunken shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-1/3 rounded bg-sunken" />
            <div className="h-2.5 w-1/4 rounded bg-sunken" />
          </div>
          <div className="h-3 w-32 rounded bg-sunken" />
          <div className="h-3 w-20 rounded bg-sunken" />
          <div className="h-3 w-24 rounded bg-sunken" />
        </div>
      ))}
    </div>
  );
}
