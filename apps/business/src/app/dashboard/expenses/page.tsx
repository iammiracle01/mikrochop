// app/dashboard/expenses/page.tsx
"use client";

/**
 * Expenses — operational spend ledger.
 *
 * Top: spend summary for the active window + a category breakdown bar.
 * Pivots: This month / Last month / This year / All.
 * Below: a dense ledger grouped by day, newest first.
 *
 * Record-expense uses an inline modal — no separate page.
 */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  X,
  Wallet,
  ChevronDown,
  ChevronRight,
  Loader2,
  Receipt,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useExpenses,
  useCreateExpense,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";
import { RequirePermission } from "../_components/require-permission";

type Category =
  | "INGREDIENTS" | "UTILITIES" | "RENT" | "SALARIES" | "EQUIPMENT"
  | "MARKETING" | "MAINTENANCE" | "TRANSPORT" | "LICENSES" | "OTHER";

const CATEGORY_LABEL: Record<Category, string> = {
  INGREDIENTS: "Ingredients",
  UTILITIES:   "Utilities",
  RENT:        "Rent",
  SALARIES:    "Salaries",
  EQUIPMENT:   "Equipment",
  MARKETING:   "Marketing",
  MAINTENANCE: "Maintenance",
  TRANSPORT:   "Transport",
  LICENSES:    "Licenses",
  OTHER:       "Other",
};

const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];

interface Expense {
  id?: string;
  category?: Category | string;
  amount?: number | string;
  currency?: string;
  description?: string | null;
  vendor?: string | null;
  reference?: string | null;
  date?: string | null;
  createdAt?: string | null;
}

type PivotId = "month" | "lastMonth" | "year" | "all";
const PIVOTS: { id: PivotId; label: string }[] = [
  { id: "month",     label: "This month" },
  { id: "lastMonth", label: "Last month" },
  { id: "year",      label: "This year"  },
  { id: "all",       label: "All"        },
];

function inWindow(dateStr: string | null | undefined, view: PivotId): boolean {
  if (view === "all") return true;
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  if (view === "year") return d.getFullYear() === now.getFullYear();
  if (view === "month") {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }
  // lastMonth
  const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return d.getFullYear() === lm.getFullYear() && d.getMonth() === lm.getMonth();
}

export default function ExpensesPage() {
  const router         = useRouter();
  const expensesQ      = useExpenses({ limit: 300 } as any);
  const createExpense  = useCreateExpense();

  const expenses = asArray<Expense>(expensesQ.data);

  const [activeView,     setActiveView]     = useState<PivotId>("month");
  const [search,         setSearch]         = useState("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "all">("all");
  const [createOpen,     setCreateOpen]     = useState(false);

  const counts = useMemo(() => {
    const c: Record<PivotId, number> = { month: 0, lastMonth: 0, year: 0, all: expenses.length };
    for (const e of expenses) {
      if (inWindow(e.date, "month")) c.month++;
      if (inWindow(e.date, "lastMonth")) c.lastMonth++;
      if (inWindow(e.date, "year")) c.year++;
    }
    return c;
  }, [expenses]);

  const windowExpenses = useMemo(
    () => expenses.filter((e) => inWindow(e.date, activeView)),
    [expenses, activeView],
  );

  // Category breakdown for the active window
  const breakdown = useMemo(() => {
    const map = new Map<Category, number>();
    let total = 0;
    for (const e of windowExpenses) {
      const cat = (e.category ?? "OTHER") as Category;
      const amt = Number(e.amount ?? 0);
      map.set(cat, (map.get(cat) ?? 0) + amt);
      total += amt;
    }
    const rows = [...map.entries()]
      .map(([category, amount]) => ({ category, amount, pct: total > 0 ? (amount / total) * 100 : 0 }))
      .sort((a, b) => b.amount - a.amount);
    return { rows, total };
  }, [windowExpenses]);

  const filtered = useMemo(() => {
    let r = windowExpenses;
    if (categoryFilter !== "all") {
      r = r.filter((e) => e.category === categoryFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((e) =>
        [e.description ?? "", e.vendor ?? "", e.reference ?? "", CATEGORY_LABEL[(e.category ?? "OTHER") as Category] ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    return [...r].sort(
      (a, b) => Date.parse(b.date ?? "0") - Date.parse(a.date ?? "0"),
    );
  }, [windowExpenses, categoryFilter, search]);

  // Group by day
  const grouped = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const e of filtered) {
      const key = e.date ? new Date(e.date).toDateString() : "—";
      const arr = map.get(key) ?? [];
      arr.push(e);
      map.set(key, arr);
    }
    return [...map.entries()].map(([dayKey, items]) => ({ dayKey, items }));
  }, [filtered]);

  const hasFilters = search.trim() !== "" || categoryFilter !== "all";

  return (
    <RequirePermission permission="expenses.view">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Track what your business spends — ingredients, rent, salaries, and
          everything in between. Records here feed your profit reporting.
        </p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} />
          Record expense
        </button>
      </header>

      {/* Pivot */}
      <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5 mb-5">
        {PIVOTS.map((v) => {
          const isActive = activeView === v.id;
          const count = counts[v.id];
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
              {v.label}
              <span
                className={cn(
                  "text-[10.5px] font-bold tabular-nums tracking-tight",
                  isActive ? "text-primary-foreground/70" : "text-text-disabled",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Spend summary + breakdown */}
      {!expensesQ.isLoading && windowExpenses.length > 0 && (
        <div className="rounded-2xl border border-border-subtle bg-card p-5 mb-6">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
                Total spend · {PIVOTS.find((p) => p.id === activeView)?.label}
              </p>
              <p className="font-display text-[32px] font-extrabold tabular-nums tracking-tight text-text-primary leading-none">
                {formatCurrency(breakdown.total)}
              </p>
            </div>
            <p className="text-[11.5px] text-text-tertiary tabular-nums">
              {windowExpenses.length} {windowExpenses.length === 1 ? "entry" : "entries"}
            </p>
          </div>

          {/* Stacked breakdown bar */}
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-sunken mb-3">
            {breakdown.rows.map((row, i) => (
              <div
                key={row.category}
                className={cn("h-full", BAR_SHADES[i % BAR_SHADES.length])}
                style={{ width: `${row.pct}%` }}
                title={`${CATEGORY_LABEL[row.category]} — ${formatCurrency(row.amount)}`}
              />
            ))}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {breakdown.rows.slice(0, 6).map((row, i) => (
              <button
                key={row.category}
                type="button"
                onClick={() =>
                  setCategoryFilter(
                    categoryFilter === row.category ? "all" : row.category,
                  )
                }
                className="inline-flex items-center gap-1.5 text-[11px] group"
              >
                <span className={cn("h-2 w-2 rounded-full", BAR_SHADES[i % BAR_SHADES.length])} />
                <span
                  className={cn(
                    "font-medium transition-colors",
                    categoryFilter === row.category
                      ? "text-text-primary"
                      : "text-text-tertiary group-hover:text-text-primary",
                  )}
                >
                  {CATEGORY_LABEL[row.category]}
                </span>
                <span className="text-text-disabled tabular-nums">
                  {Math.round(row.pct)}%
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Toolbar */}
      {expenses.length > 0 && (
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <div className="relative flex-1 min-w-50">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description, vendor, reference…"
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
          <CategoryDropdown value={categoryFilter} onChange={setCategoryFilter} />
        </div>
      )}

      {hasFilters && (
        <div className="flex items-center justify-between mb-2 text-[11px] text-text-disabled">
          <span className="tabular-nums">
            {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
            {" · "}
            {formatCurrency(filtered.reduce((s, e) => s + Number(e.amount ?? 0), 0))}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategoryFilter("all");
            }}
            className="font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}

      {expensesQ.isLoading ? (
        <LedgerSkeleton />
      ) : expenses.length === 0 ? (
        <EmptyState onAddNew={() => setCreateOpen(true)} />
      ) : grouped.length === 0 ? (
        <NoMatches
          view={activeView}
          onClear={() => {
            setSearch("");
            setCategoryFilter("all");
          }}
        />
      ) : (
        <div className="space-y-8">
          {grouped.map((g) => (
            <DayGroup
              key={g.dayKey}
              dayKey={g.dayKey}
              items={g.items}
              onOpen={(id) => id && router.push(`/dashboard/expenses/${id}`)}
            />
          ))}
        </div>
      )}

      {createOpen && (
        <CreateExpenseModal
          isSaving={createExpense.isPending}
          onCancel={() => setCreateOpen(false)}
          onSave={(data) =>
            createExpense.mutate(data as any, {
              onSuccess: () => setCreateOpen(false),
            })
          }
        />
      )}
    </div>
    </RequirePermission>
  );
}

// Neutral shade ramp for the breakdown bar (graphite steps).
const BAR_SHADES = [
  "bg-foreground",
  "bg-foreground/70",
  "bg-foreground/50",
  "bg-foreground/35",
  "bg-foreground/25",
  "bg-foreground/15",
];

// ─── Day group ──────────────────────────────────────────────────────────

function DayGroup({
  dayKey,
  items,
  onOpen,
}: {
  dayKey: string;
  items:  Expense[];
  onOpen: (id?: string) => void;
}) {
  const dayTotal = items.reduce((s, e) => s + Number(e.amount ?? 0), 0);

  return (
    <section>
      <header className="flex items-baseline gap-3 mb-3">
        <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.22em] text-text-primary">
          {formatDayLabel(dayKey)}
        </h2>
        <span className="text-[10.5px] font-bold tabular-nums text-text-disabled">
          {items.length} · {formatCurrency(dayTotal)}
        </span>
        <span className="flex-1 h-px bg-border-subtle" />
      </header>

      <div className="overflow-hidden rounded-xl border border-border-subtle">
        {items.map((e, i) => (
          <button
            key={e.id ?? i}
            type="button"
            onClick={() => onOpen(e.id)}
            className={cn(
              "group flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-hover transition-colors",
              i < items.length - 1 && "border-b border-border-subtle",
            )}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary shrink-0">
              <Receipt size={13} strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold text-text-primary truncate">
                {e.description || CATEGORY_LABEL[(e.category ?? "OTHER") as Category]}
              </p>
              <p className="text-[10.5px] text-text-tertiary mt-0.5 truncate">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-flex items-center rounded-full bg-sunken px-1.5 py-px text-[9.5px] font-semibold uppercase tracking-wider text-text-secondary">
                    {CATEGORY_LABEL[(e.category ?? "OTHER") as Category]}
                  </span>
                </span>
                {e.vendor && <span className="ml-1.5">· {e.vendor}</span>}
                {e.reference && <span className="text-text-disabled"> · {e.reference}</span>}
              </p>
            </div>
            <p className="text-[14px] font-bold tabular-nums text-text-primary shrink-0">
              {formatCurrency(Number(e.amount ?? 0))}
            </p>
            <ChevronRight
              size={12}
              className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
            />
          </button>
        ))}
      </div>
    </section>
  );
}

// ─── Category dropdown ──────────────────────────────────────────────────

function CategoryDropdown({
  value,
  onChange,
}: {
  value:    Category | "all";
  onChange: (v: Category | "all") => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12px] font-semibold transition-colors",
          value !== "all"
            ? "border-text-primary/30 text-text-primary"
            : "border-border-subtle text-text-secondary hover:text-text-primary hover:bg-hover",
        )}
      >
        <span className="truncate max-w-32">
          {value === "all" ? "All categories" : CATEGORY_LABEL[value]}
        </span>
        <ChevronDown size={11} className="text-text-tertiary" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-2 min-w-48 rounded-xl border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] max-h-80 overflow-y-auto thin-scrollbar">
            <DItem active={value === "all"} onSelect={() => { onChange("all"); setOpen(false); }}>
              All categories
            </DItem>
            <div className="my-1 h-px bg-border-subtle" />
            {CATEGORIES.map((c) => (
              <DItem
                key={c}
                active={value === c}
                onSelect={() => { onChange(c); setOpen(false); }}
              >
                {CATEGORY_LABEL[c]}
              </DItem>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function DItem({
  active, onSelect, children,
}: { active: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors",
        active
          ? "bg-sunken text-text-primary font-semibold"
          : "text-text-secondary hover:bg-hover hover:text-text-primary",
      )}
    >
      {children}
    </button>
  );
}

// ─── Create modal ──────────────────────────────────────────────────────

function todayYMD(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function CreateExpenseModal({
  isSaving,
  onCancel,
  onSave,
}: {
  isSaving: boolean;
  onCancel: () => void;
  onSave:   (data: {
    category: Category;
    amount: number;
    description?: string;
    vendor?: string;
    reference?: string;
    date: string;
  }) => void;
}) {
  const [category, setCategory]       = useState<Category>("INGREDIENTS");
  const [amount, setAmount]           = useState("");
  const [description, setDescription] = useState("");
  const [vendor, setVendor]           = useState("");
  const [reference, setReference]     = useState("");
  const [date, setDate]               = useState(todayYMD());

  const canSave = parseFloat(amount || "0") > 0 && !!date;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div
        role="dialog"
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg max-h-[90vh] overflow-y-auto thin-scrollbar rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
              Record expense
            </h3>
            <p className="text-[12px] text-text-tertiary mt-1">
              Log a business cost for your books.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary hover:bg-hover transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        {/* Amount — big focal input */}
        <label className="block mb-4">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Amount <span className="text-critical">*</span>
          </span>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[16px] font-bold text-text-tertiary pointer-events-none">₦</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              min={0}
              step="0.01"
              autoFocus
              className="h-12 w-full rounded-xl border border-border-subtle bg-card pl-9 pr-3.5 text-[18px] font-bold text-text-primary tabular-nums placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
        </label>

        {/* Category */}
        <p className="text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-2">
          Category <span className="text-critical">*</span>
        </p>
        <div className="flex flex-wrap gap-1.5 mb-4">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                "inline-flex h-8 items-center px-3 rounded-full text-[11.5px] font-semibold transition-colors",
                category === c
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary",
              )}
            >
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <label className="block">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Date <span className="text-critical">*</span>
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={todayYMD()}
              className={inputCls + " tabular-nums"}
            />
          </label>
          <label className="block">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Vendor
            </span>
            <input
              type="text"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="Who you paid"
              className={inputCls}
            />
          </label>
        </div>

        <label className="block mb-4">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Description
          </span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was this for?"
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Reference <span className="text-text-disabled normal-case font-normal">(optional)</span>
          </span>
          <input
            type="text"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Receipt no., reference ID"
            className={inputCls}
          />
        </label>

        <div className="flex items-center justify-end gap-2 mt-6">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              canSave &&
              onSave({
                category,
                amount: parseFloat(amount),
                date,
                ...(description.trim() ? { description: description.trim() } : {}),
                ...(vendor.trim() ? { vendor: vendor.trim() } : {}),
                ...(reference.trim() ? { reference: reference.trim() } : {}),
              })
            }
            disabled={!canSave || isSaving}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground transition-colors",
              canSave && !isSaving ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} strokeWidth={2.5} />}
            Record
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────

const inputCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15";

function EmptyState({ onAddNew }: { onAddNew: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Wallet size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        No expenses logged yet
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        Record what your business spends so your profit numbers stay accurate.
      </p>
      <button
        type="button"
        onClick={onAddNew}
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
      >
        <Plus size={13} strokeWidth={2.5} />
        Record your first expense
      </button>
    </div>
  );
}

function NoMatches({ view, onClear }: { view: PivotId; onClear: () => void }) {
  const label = PIVOTS.find((p) => p.id === view)?.label.toLowerCase() ?? "this window";
  return (
    <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-10 text-center">
      <p className="text-[13px] font-semibold text-text-primary">Nothing in {label}</p>
      <p className="text-[11.5px] text-text-tertiary mt-1">
        Try a different window or clear your filters.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-3.5 text-[11.5px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
      >
        Clear filters
      </button>
    </div>
  );
}

function LedgerSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-32 rounded-2xl bg-sunken/50" />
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
                <div className="h-9 w-9 rounded-lg bg-sunken shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-1/3 rounded bg-sunken" />
                  <div className="h-2.5 w-1/4 rounded bg-sunken" />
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

function formatDayLabel(dayKey: string): string {
  if (dayKey === "—") return "—";
  const d = new Date(dayKey);
  if (isNaN(d.getTime())) return dayKey;
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const dateStr = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  if (sameDay(d, today)) return `Today · ${dateStr}`;
  if (sameDay(d, yesterday)) return `Yesterday · ${dateStr}`;
  return dateStr;
}
