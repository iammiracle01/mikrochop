// app/dashboard/customers/page.tsx
"use client";

/**
 * Customers — CRM-lite listing.
 *
 * Card grid sorted by lifetime value. Customers are mostly auto-created when
 * someone orders or books, so the "New customer" CTA is for adding regulars
 * manually (loyalty cards, walk-ins worth remembering). Inline modal — no
 * separate page.
 *
 * Pivots: All / Loyal / New / Lapsed — segments computed from order counts
 * and last-order recency.
 */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  X,
  ChevronRight,
  Sparkles,
  Calendar,
  Users,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useCustomers,
  useCreateCustomer,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

interface Customer {
  id?: string;
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  isGuest?: boolean;
  tags?: string[] | null;
  totalOrders?: number;
  totalSpent?: number | string;
  lastOrderAt?: string | null;
  createdAt?: string | null;
}

const NEW_WINDOW_DAYS    = 30;
const LAPSED_WINDOW_DAYS = 60;
const LOYAL_MIN_ORDERS   = 5;

type Segment = "loyal" | "new" | "lapsed" | "regular";

function segmentFor(c: Customer): Segment {
  const orders = Number(c.totalOrders ?? 0);
  const lastOrderMs = c.lastOrderAt ? Date.parse(c.lastOrderAt) : 0;
  const ageDays = lastOrderMs
    ? Math.floor((Date.now() - lastOrderMs) / 86_400_000)
    : Infinity;

  if (orders >= LOYAL_MIN_ORDERS && ageDays <= LAPSED_WINDOW_DAYS) return "loyal";
  if (orders === 0 || (c.createdAt && Date.now() - Date.parse(c.createdAt) < NEW_WINDOW_DAYS * 86_400_000)) return "new";
  if (orders > 0 && ageDays > LAPSED_WINDOW_DAYS) return "lapsed";
  return "regular";
}

type PivotId = "all" | "loyal" | "new" | "lapsed";
const PIVOTS: { id: PivotId; label: string }[] = [
  { id: "all",    label: "All"          },
  { id: "loyal",  label: "Loyal"        },
  { id: "new",    label: "New"          },
  { id: "lapsed", label: "Need a nudge" },
];

type SortOption = "spent-desc" | "orders-desc" | "recent" | "name-asc";

export default function CustomersPage() {
  const router       = useRouter();
  const customersQ   = useCustomers({ limit: 200 } as any);
  const createCustomer = useCreateCustomer();

  const customers = asArray<Customer>(customersQ.data);

  const [activeView, setActiveView] = useState<PivotId>("all");
  const [search,     setSearch]     = useState("");
  const [sort,       setSort]       = useState<SortOption>("spent-desc");
  const [createOpen, setCreateOpen] = useState(false);

  // Segment counts
  const counts = useMemo(() => {
    const c: Record<PivotId, number> = { all: customers.length, loyal: 0, new: 0, lapsed: 0 };
    for (const cust of customers) {
      const seg = segmentFor(cust);
      if (seg === "loyal" || seg === "new" || seg === "lapsed") c[seg]++;
    }
    return c;
  }, [customers]);

  const filtered = useMemo(() => {
    let r = customers.filter((c) => {
      if (activeView !== "all" && segmentFor(c) !== activeView) return false;
      return true;
    });

    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((c) =>
        [c.fullName ?? "", c.email ?? "", c.phone ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }

    switch (sort) {
      case "spent-desc":  return [...r].sort((a, b) => Number(b.totalSpent ?? 0) - Number(a.totalSpent ?? 0));
      case "orders-desc": return [...r].sort((a, b) => Number(b.totalOrders ?? 0) - Number(a.totalOrders ?? 0));
      case "recent":      return [...r].sort((a, b) => Date.parse(b.lastOrderAt ?? "0") - Date.parse(a.lastOrderAt ?? "0"));
      case "name-asc":    return [...r].sort((a, b) => (a.fullName ?? "").localeCompare(b.fullName ?? ""));
    }
  }, [customers, activeView, search, sort]);

  // Top stats
  const totalLifetimeValue = useMemo(
    () => customers.reduce((sum, c) => sum + Number(c.totalSpent ?? 0), 0),
    [customers],
  );
  const totalOrders = useMemo(
    () => customers.reduce((sum, c) => sum + Number(c.totalOrders ?? 0), 0),
    [customers],
  );

  const hasFilters = search.trim() !== "" || activeView !== "all";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          People who've ordered from or visited your store. Customers are
          created automatically on first order — add regulars by hand to track
          their preferences.
        </p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} />
          New customer
        </button>
      </header>

      {customers.length > 0 && (
        <div className="rounded-xl border border-border-subtle bg-card mb-5 px-4 py-3 flex items-center gap-5 flex-wrap text-[12px]">
          <Stat label="Customers" value={customers.length.toLocaleString()} />
          <span className="h-8 w-px bg-border-subtle" />
          <Stat label="Lifetime value" value={formatCurrency(totalLifetimeValue)} />
          <span className="h-8 w-px bg-border-subtle" />
          <Stat label="Total orders" value={totalOrders.toLocaleString()} />
        </div>
      )}

      {/* Pivot strip */}
      {customers.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5 mb-3">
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
                {v.id === "loyal" && (
                  <Sparkles
                    size={11}
                    strokeWidth={2.25}
                    className={isActive ? "text-primary-foreground" : "text-text-tertiary"}
                  />
                )}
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
      )}

      {/* Toolbar */}
      {customers.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap mb-6">
          <div className="relative flex-1 min-w-50">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, email…"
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

          <SortDropdown sort={sort} onChange={setSort} />
        </div>
      )}

      {hasFilters && (
        <div className="flex items-center justify-between mb-2 text-[11px] text-text-disabled">
          <span className="tabular-nums">
            {filtered.length} {filtered.length === 1 ? "customer" : "customers"}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActiveView("all");
            }}
            className="font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}

      {customersQ.isLoading ? (
        <GridSkeleton />
      ) : customers.length === 0 ? (
        <EmptyState onAddNew={() => setCreateOpen(true)} />
      ) : filtered.length === 0 ? (
        <NoMatches />
      ) : (
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <CustomerCard
              key={c.id}
              customer={c}
              onClick={() => c.id && router.push(`/dashboard/customers/${c.id}`)}
            />
          ))}
        </div>
      )}

      {createOpen && (
        <CreateCustomerModal
          isSaving={createCustomer.isPending}
          onCancel={() => setCreateOpen(false)}
          onSave={(data) =>
            createCustomer.mutate(data as any, {
              onSuccess: (result: any) => {
                setCreateOpen(false);
                const id = result?.customer?.id ?? result?.id;
                if (id) router.push(`/dashboard/customers/${id}`);
              },
            })
          }
        />
      )}
    </div>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────

function CustomerCard({
  customer,
  onClick,
}: {
  customer: Customer;
  onClick:  () => void;
}) {
  const c = customer;
  const segment = segmentFor(c);
  const initials = c.fullName
    ? c.fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "?";

  const orders = Number(c.totalOrders ?? 0);
  const spent = Number(c.totalSpent ?? 0);
  const last = c.lastOrderAt ? formatRelative(c.lastOrderAt) : null;

  return (
    <article
      onClick={onClick}
      className="group relative rounded-xl border border-border-subtle bg-card p-4 cursor-pointer transition-colors hover:bg-hover hover:border-text-primary/15"
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sunken border border-border-subtle text-[12px] font-bold text-text-secondary">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-[14px] font-semibold text-text-primary truncate">
              {c.fullName ?? "Unnamed customer"}
            </p>
            {segment === "loyal" && (
              <Sparkles
                size={11}
                strokeWidth={2.25}
                className="text-text-primary fill-text-primary shrink-0"
                aria-label="Loyal customer"
              />
            )}
          </div>
          {(c.email || c.phone) && (
            <p className="text-[11px] text-text-tertiary truncate mt-0.5">
              {c.phone ?? c.email}
            </p>
          )}
        </div>
        <SegmentBadge segment={segment} />
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border-subtle">
        <div>
          <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-text-disabled">
            Lifetime value
          </p>
          <p className="font-display text-[15px] font-extrabold tabular-nums tracking-tight text-text-primary mt-0.5">
            {spent > 0 ? formatCurrency(spent) : "—"}
          </p>
        </div>
        <div>
          <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-text-disabled">
            Orders
          </p>
          <p className="font-display text-[15px] font-extrabold tabular-nums tracking-tight text-text-primary mt-0.5">
            {orders.toLocaleString()}
          </p>
        </div>
      </div>

      {last && (
        <p className="mt-3 text-[10.5px] text-text-disabled inline-flex items-center gap-1">
          <Calendar size={9} />
          Last order {last}
        </p>
      )}

      {!last && c.createdAt && (
        <p className="mt-3 text-[10.5px] text-text-disabled inline-flex items-center gap-1">
          <Plus size={9} />
          Added {formatRelative(c.createdAt)}
        </p>
      )}

      <ChevronRight
        size={12}
        className="absolute right-3 bottom-3 text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity"
      />
    </article>
  );
}

function SegmentBadge({ segment }: { segment: Segment }) {
  const meta: Record<Segment, { label: string; cls: string }> = {
    loyal:   { label: "Loyal",   cls: "bg-card border-border-subtle text-text-secondary" },
    new:     { label: "New",     cls: "bg-card border-border-subtle text-text-secondary" },
    lapsed:  { label: "Lapsed",  cls: "bg-critical/10 border-critical/15 text-critical" },
    regular: { label: "Regular", cls: "bg-card border-border-subtle text-text-tertiary" },
  };
  const m = meta[segment];
  if (segment === "regular") return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider shrink-0",
        m.cls,
      )}
    >
      {m.label}
    </span>
  );
}

// ─── Sort dropdown ──────────────────────────────────────────────────────

function SortDropdown({
  sort,
  onChange,
}: {
  sort:     SortOption;
  onChange: (v: SortOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const opts: { value: SortOption; label: string }[] = [
    { value: "spent-desc",  label: "Highest spend" },
    { value: "orders-desc", label: "Most orders"   },
    { value: "recent",      label: "Recent visit"  },
    { value: "name-asc",    label: "Name (A → Z)"  },
  ];
  const current = opts.find((o) => o.value === sort)!;

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12px] font-semibold transition-colors",
          sort !== "spent-desc"
            ? "border-text-primary/30 text-text-primary"
            : "border-border-subtle text-text-secondary hover:text-text-primary hover:bg-hover",
        )}
      >
        Sort: <span className="text-text-secondary font-medium">{current.label}</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-2 min-w-44 rounded-xl border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
            {opts.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors",
                  sort === o.value
                    ? "bg-sunken text-text-primary font-semibold"
                    : "text-text-secondary hover:bg-hover hover:text-text-primary",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Create-customer modal ──────────────────────────────────────────────

function CreateCustomerModal({
  isSaving,
  onCancel,
  onSave,
}: {
  isSaving: boolean;
  onCancel: () => void;
  onSave:   (data: { fullName: string; phone?: string; email?: string; notes?: string }) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone]       = useState("");
  const [email, setEmail]       = useState("");
  const [notes, setNotes]       = useState("");

  const canSave = fullName.trim().length > 0;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div
        role="dialog"
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md max-h-[90vh] overflow-y-auto thin-scrollbar rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
              New customer
            </h3>
            <p className="text-[12px] text-text-tertiary mt-1">
              Add a regular or a customer you met offline.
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

        <div className="space-y-4">
          <label className="block">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Name <span className="text-critical">*</span>
            </span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Customer name"
              maxLength={100}
              autoFocus
              className={inputCls}
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
                Phone
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 8XX XXX XXXX"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
                Email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                className={inputCls}
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Note <span className="text-text-disabled normal-case font-normal">(optional)</span>
            </span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Always orders takeaway, prefers spicy"
              className={inputCls}
            />
          </label>
        </div>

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
                fullName: fullName.trim(),
                ...(phone.trim() ? { phone: phone.trim() } : {}),
                ...(email.trim() ? { email: email.trim() } : {}),
                ...(notes.trim() ? { notes: notes.trim() } : {}),
              })
            }
            disabled={!canSave || isSaving}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground transition-colors",
              canSave && !isSaving ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} strokeWidth={2.5} />}
            Add
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────

const inputCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
        {label}
      </p>
      <p className="font-display text-[18px] font-extrabold leading-none tracking-tight tabular-nums text-text-primary mt-0.5">
        {value}
      </p>
    </div>
  );
}

function EmptyState({ onAddNew }: { onAddNew: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Users size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        No customers yet
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        Customers will appear here automatically as people order from you.
        You can also add regulars by hand.
      </p>
      <button
        type="button"
        onClick={onAddNew}
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
      >
        <Plus size={13} strokeWidth={2.5} />
        Add a customer
      </button>
    </div>
  );
}

function NoMatches() {
  return (
    <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-10 text-center">
      <p className="text-[13px] font-semibold text-text-primary">No matches</p>
      <p className="text-[11.5px] text-text-tertiary mt-1">
        Try a different search or clear your filters.
      </p>
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border-subtle bg-card p-4 space-y-3"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-sunken" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-2/3 rounded bg-sunken" />
              <div className="h-2.5 w-1/2 rounded bg-sunken" />
            </div>
          </div>
          <div className="h-px bg-border-subtle" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-9 rounded bg-sunken" />
            <div className="h-9 rounded bg-sunken" />
          </div>
        </div>
      ))}
    </div>
  );
}

function formatRelative(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days < 1)   return "today";
  if (days === 1) return "yesterday";
  if (days < 30)  return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}
