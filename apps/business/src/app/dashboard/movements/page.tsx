// app/dashboard/movements/page.tsx
"use client";

/**
 * Stock Log — chronological audit of every stock movement.
 *
 * Read-only. Filter by type and ingredient. Groups movements by day with
 * a "TODAY · 24 Jun" style header. Each row shows the type, ingredient,
 * signed quantity, reason, and relative time. Click a row to jump to the
 * ingredient.
 *
 * Records are created elsewhere:
 *  - manual (RESTOCK / MANUAL_ADJUSTMENT / WASTE / RETURN) → ingredient detail page
 *  - automatic (ORDER_CONSUMPTION) → order fulfilment flow
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  PackagePlus,
  PackageMinus,
  RotateCcw,
  Boxes,
  ShoppingBag,
  ChevronRight,
  Layers3,
  ChevronDown,
  Check,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useStockMovements,
  useIngredients,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

const UNIT_LABEL: Record<string, string> = {
  KG: "kg", G: "g", L: "L", ML: "ml",
  UNIT: "units", DOZEN: "dozen", BUNCH: "bunches",
  SLICE: "slices", PORTION: "portions",
};

const MOVEMENT_META: Record<
  string,
  { label: string; direction: "in" | "out"; icon: any }
> = {
  RESTOCK:            { label: "Restock",           direction: "in",  icon: PackagePlus  },
  ORDER_CONSUMPTION:  { label: "Order use",         direction: "out", icon: ShoppingBag  },
  MANUAL_ADJUSTMENT:  { label: "Adjustment",        direction: "in",  icon: RotateCcw    },
  WASTE:              { label: "Waste",             direction: "out", icon: PackageMinus },
  RETURN:             { label: "Return",            direction: "in",  icon: Boxes        },
};

interface StockMovement {
  id?: string;
  type?: string;
  quantity?: number;
  reason?: string | null;
  reference?: string | null;
  createdAt?: string | null;
  ingredient?: { id?: string; name?: string; unit?: string };
  ingredientId?: string;
  user?: { firstName?: string; lastName?: string };
}

interface Ingredient {
  id?: string;
  name?: string | null;
}

interface PivotView {
  id: string;
  label: string;
  predicate: (m: StockMovement) => boolean;
}

const VIEWS: PivotView[] = [
  { id: "all",  label: "All",      predicate: () => true },
  { id: "in",   label: "Stock in", predicate: m => {
      const dir = MOVEMENT_META[m.type ?? ""]?.direction;
      return dir === "in";
    } },
  { id: "out",  label: "Stock out", predicate: m => {
      const dir = MOVEMENT_META[m.type ?? ""]?.direction;
      return dir === "out";
    } },
  { id: "waste", label: "Waste",  predicate: m => m.type === "WASTE" },
];

export default function StockLogPage() {
  const router         = useRouter();
  const movementsQ     = useStockMovements({ limit: 200 } as any);
  const ingredientsQ   = useIngredients({ limit: 200 } as any);

  const movements   = asArray<StockMovement>(movementsQ.data);
  const ingredients = asArray<Ingredient>(ingredientsQ.data);

  const [activeView,   setActiveView]   = useState<string>("all");
  const [search,       setSearch]       = useState("");
  const [ingredientId, setIngredientId] = useState<string>("all");

  // Counts per view
  const viewCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const v of VIEWS) c[v.id] = 0;
    for (const m of movements) {
      for (const v of VIEWS) if (v.predicate(m)) c[v.id]++;
    }
    return c;
  }, [movements]);

  // Filter pipeline
  const filtered = useMemo(() => {
    const view = VIEWS.find((v) => v.id === activeView) ?? VIEWS[0];
    let r = movements.filter(view.predicate);

    if (ingredientId !== "all") {
      r = r.filter(
        (m) => (m.ingredient?.id ?? m.ingredientId) === ingredientId,
      );
    }

    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((m) =>
        [
          m.ingredient?.name ?? "",
          m.reason ?? "",
          m.reference ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }

    // Newest first
    return [...r].sort(
      (a, b) =>
        new Date(b.createdAt ?? 0).getTime() -
        new Date(a.createdAt ?? 0).getTime(),
    );
  }, [movements, activeView, ingredientId, search]);

  // Group by day
  const grouped = useMemo(() => {
    const map = new Map<string, StockMovement[]>();
    for (const m of filtered) {
      const key = m.createdAt
        ? new Date(m.createdAt).toDateString()
        : "—";
      const arr = map.get(key) ?? [];
      arr.push(m);
      map.set(key, arr);
    }
    return [...map.entries()].map(([dayKey, items]) => ({
      dayKey,
      items,
    }));
  }, [filtered]);

  // Net totals for the filtered window
  const totals = useMemo(() => {
    let inTotal = 0;
    let outTotal = 0;
    for (const m of filtered) {
      const dir = MOVEMENT_META[m.type ?? ""]?.direction;
      const q = Math.abs(Number(m.quantity ?? 0));
      if (dir === "in") inTotal += q;
      else if (dir === "out") outTotal += q;
    }
    return { in: inTotal, out: outTotal };
  }, [filtered]);

  const activeIngredient = ingredients.find((i) => i.id === ingredientId);
  const hasFilters =
    search.trim() !== "" || ingredientId !== "all" || activeView !== "all";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Every stock change, in chronological order. Read-only — record new
          movements from the ingredient detail page.
        </p>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <TrendingUp size={12} className="text-growth" strokeWidth={2.25} />
            <span className="text-text-tertiary">In</span>
            <span className="font-semibold tabular-nums text-text-primary">
              {totals.in.toLocaleString()}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <TrendingDown size={12} className="text-critical" strokeWidth={2.25} />
            <span className="text-text-tertiary">Out</span>
            <span className="font-semibold tabular-nums text-text-primary">
              {totals.out.toLocaleString()}
            </span>
          </span>
        </div>
      </header>

      {/* Pivot */}
      <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5">
        {VIEWS.map((v) => {
          const isActive = activeView === v.id;
          const count = viewCounts[v.id] ?? 0;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setActiveView(v.id)}
              className={cn(
                "inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-text-tertiary hover:text-text-primary hover:bg-hover",
              )}
            >
              {v.id === "waste" && (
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

      {/* Toolbar */}
      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <div className="relative flex-1 min-w-50">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reason, reference, ingredient…"
            className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <DropdownChip
          active={ingredientId !== "all"}
          icon={Layers3}
          label={activeIngredient?.name ?? "All ingredients"}
        >
          <DropdownItem
            active={ingredientId === "all"}
            onSelect={() => setIngredientId("all")}
          >
            All ingredients
          </DropdownItem>
          <div className="my-1 h-px bg-border-subtle" />
          {ingredients.map((i) => (
            <DropdownItem
              key={i.id}
              active={ingredientId === i.id}
              onSelect={() => setIngredientId(i.id ?? "")}
            >
              {i.name ?? "Unnamed"}
            </DropdownItem>
          ))}
        </DropdownChip>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-between mt-3 mb-2 text-[11px] text-text-disabled">
          <span className="tabular-nums">
            {filtered.length} {filtered.length === 1 ? "movement" : "movements"}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setIngredientId("all");
              setActiveView("all");
            }}
            className="font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="mt-6">
        {movementsQ.isLoading ? (
          <LogSkeleton />
        ) : grouped.length === 0 ? (
          <EmptyState hasFilters={hasFilters} totalMovements={movements.length} />
        ) : (
          <div className="space-y-8">
            {grouped.map((group) => (
              <DayGroup
                key={group.dayKey}
                dayKey={group.dayKey}
                items={group.items}
                onJumpToIngredient={(iid) =>
                  iid && router.push(`/dashboard/ingredients/${iid}`)
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Day group ──────────────────────────────────────────────────────────

function DayGroup({
  dayKey,
  items,
  onJumpToIngredient,
}: {
  dayKey:             string;
  items:              StockMovement[];
  onJumpToIngredient: (id?: string) => void;
}) {
  const label = formatDayLabel(dayKey);

  // Day totals
  const dayTotals = items.reduce(
    (acc, m) => {
      const dir = MOVEMENT_META[m.type ?? ""]?.direction;
      const q = Math.abs(Number(m.quantity ?? 0));
      if (dir === "in") acc.in += q;
      else if (dir === "out") acc.out += q;
      return acc;
    },
    { in: 0, out: 0 },
  );

  return (
    <section>
      <header className="flex items-baseline gap-3 mb-3">
        <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.22em] text-text-primary">
          {label}
        </h2>
        <span className="text-[10.5px] font-bold tabular-nums text-text-disabled">
          {items.length} {items.length === 1 ? "entry" : "entries"}
        </span>
        <span className="flex-1 h-px bg-border-subtle" />
        <span className="text-[10.5px] flex items-center gap-2.5">
          {dayTotals.in > 0 && (
            <span className="inline-flex items-center gap-1 text-growth font-semibold tabular-nums">
              <TrendingUp size={10} strokeWidth={2.5} />+{dayTotals.in.toLocaleString()}
            </span>
          )}
          {dayTotals.out > 0 && (
            <span className="inline-flex items-center gap-1 text-critical font-semibold tabular-nums">
              <TrendingDown size={10} strokeWidth={2.5} />−{dayTotals.out.toLocaleString()}
            </span>
          )}
        </span>
      </header>

      <div className="overflow-hidden rounded-xl border border-border-subtle">
        {items.map((m, i) => {
          const meta = MOVEMENT_META[m.type ?? ""];
          const dir = meta?.direction ?? "in";
          const Icon = meta?.icon ?? PackagePlus;
          const q = Math.abs(Number(m.quantity ?? 0));
          const unit = m.ingredient?.unit
            ? UNIT_LABEL[m.ingredient.unit] ?? m.ingredient.unit
            : "";
          const userName = m.user
            ? `${m.user.firstName ?? ""} ${m.user.lastName ?? ""}`.trim()
            : "";
          return (
            <button
              key={m.id ?? i}
              type="button"
              onClick={() =>
                onJumpToIngredient(m.ingredient?.id ?? m.ingredientId)
              }
              className={cn(
                "group flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-hover transition-colors",
                i < items.length - 1 && "border-b border-border-subtle",
              )}
            >
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full shrink-0",
                  dir === "in" ? "bg-growth/10" : "bg-critical/10",
                )}
              >
                <Icon
                  size={13}
                  strokeWidth={2.25}
                  className={dir === "in" ? "text-growth" : "text-critical"}
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-text-primary truncate">
                  <span className="text-text-tertiary font-normal">
                    {meta?.label ?? m.type}
                    {" · "}
                  </span>
                  {m.ingredient?.name ?? "Unknown ingredient"}
                </p>
                <p className="text-[10.5px] text-text-tertiary truncate mt-0.5">
                  {m.reason || (m.reference ? `Ref: ${m.reference}` : "—")}
                  {userName && (
                    <>
                      {" · "}
                      <span className="text-text-disabled">{userName}</span>
                    </>
                  )}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p
                  className={cn(
                    "text-[13px] font-bold tabular-nums",
                    dir === "in" ? "text-growth" : "text-critical",
                  )}
                >
                  {dir === "in" ? "+" : "−"}
                  {q.toLocaleString()}{" "}
                  <span className="text-text-disabled font-medium">{unit}</span>
                </p>
                <p className="text-[10.5px] text-text-disabled mt-0.5">
                  {formatTime(m.createdAt)}
                </p>
              </div>

              <ChevronRight
                size={12}
                className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ─── Dropdown chip ──────────────────────────────────────────────────────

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
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className="relative shrink-0" ref={ref}>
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
        <span className="truncate max-w-40">{label}</span>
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

// ─── Empty + skeleton ───────────────────────────────────────────────────

function EmptyState({
  hasFilters,
  totalMovements,
}: {
  hasFilters: boolean; totalMovements: number;
}) {
  const truly = totalMovements === 0;
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Calendar size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        {truly ? "No movements yet" : "No matches"}
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        {truly
          ? "Movements are recorded automatically when orders consume stock, or manually from the ingredient detail page."
          : "Try clearing your filters."}
      </p>
    </div>
  );
}

function LogSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      {Array.from({ length: 2 }).map((_, s) => (
        <div key={s}>
          <div className="flex items-baseline gap-3 mb-3">
            <div className="h-3 w-16 rounded bg-sunken" />
            <div className="flex-1 h-px bg-border-subtle" />
          </div>
          <div className="rounded-xl border border-border-subtle overflow-hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "flex items-center gap-3 px-4 py-3",
                  i < 3 && "border-b border-border-subtle",
                )}
              >
                <div className="h-8 w-8 rounded-full bg-sunken shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-2/3 rounded bg-sunken" />
                  <div className="h-2.5 w-1/3 rounded bg-sunken" />
                </div>
                <div className="h-4 w-16 rounded bg-sunken" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Date helpers ───────────────────────────────────────────────────────

function formatDayLabel(dayKey: string): string {
  if (dayKey === "—") return "—";
  const d = new Date(dayKey);
  if (isNaN(d.getTime())) return dayKey;

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const dateStr = d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  if (sameDay(d, today)) return `Today · ${dateStr}`;
  if (sameDay(d, yesterday)) return `Yesterday · ${dateStr}`;
  return dateStr;
}

function formatTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}
