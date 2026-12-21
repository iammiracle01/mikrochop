"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Receipt, Search, X, Filter, Check,
  Building2, CheckCircle2, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useReceipts } from "@/lib/hooks/use-platform";

// ── Helpers ───────────────────────────────────────────────────────

function fmtMoney(n: number, currency = "NGN") {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(n);
  } catch { return `₦${Number(n).toLocaleString()}`; }
}

function fmtDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
  } catch { return "—"; }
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

// ── Status badge ──────────────────────────────────────────────────

const statusConfig: Record<string, { label: string; className: string }> = {
  PAID:    { label: "Paid",    className: "bg-growth/10 text-growth border-growth/20" },
  ISSUED:  { label: "Issued",  className: "bg-info/10 text-info border-info/20" },
  VOID:    { label: "Void",    className: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/10" },
  REFUNDED:{ label: "Refunded",className: "bg-warning/10 text-warning border-warning/20" },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = statusConfig[status] ?? { label: status, className: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/10" };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

// ── Filter dropdown ───────────────────────────────────────────────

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
          isFiltered ? "border-action/40 bg-action/5 text-action" : "border-border/60 text-sidebar-foreground/70"
        }`}>
          <Icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{activeLabel}</span>
          <span className="sm:hidden">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
        <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">{label}</DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border/60" />
        {options.map((opt) => (
          <DropdownMenuItem key={opt.value} onClick={() => onChange(opt.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer ${
            value === opt.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
          }`}>
            {opt.label}
            {value === opt.value && <Check className="h-3.5 w-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─────────────────────────────────────────────────────────────────

const statusOptions = [
  { value: "all",      label: "All Statuses" },
  { value: "PAID",     label: "Paid" },
  { value: "ISSUED",   label: "Issued" },
  { value: "VOID",     label: "Void" },
  { value: "REFUNDED", label: "Refunded" },
];

export default function ReceiptsPage() {
  const router = useRouter();
  const [search,       setSearch]       = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tenantFilter, setTenantFilter] = useState("all");

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useReceipts({
    search:   debouncedSearch || undefined,
    status:   statusFilter !== "all" ? statusFilter : undefined,
    tenantId: tenantFilter !== "all" ? tenantFilter : undefined,
    limit:    200,
  });

  const receipts = data?.data ?? [];

  const stats = useMemo(() => ({
    total:    data?.meta?.total ?? receipts.length,
    paid:     receipts.filter((r: any) => r.status === "PAID").length,
    pending:  receipts.filter((r: any) => r.status === "ISSUED").length,
    revenue:  receipts.filter((r: any) => r.status === "PAID").reduce((s: number, r: any) => s + Number(r.total), 0),
  }), [receipts, data?.meta?.total]);

  const activeFiltersCount = [statusFilter, tenantFilter].filter((f) => f !== "all").length;

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <Receipt className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Receipts</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">
          View all payment receipts issued across tenants.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Receipts", value: stats.total,                       icon: Receipt,      color: "text-action",  bg: "bg-action/10" },
          { label: "Paid",           value: stats.paid,                        icon: CheckCircle2, color: "text-growth",  bg: "bg-growth/10" },
          { label: "Issued",         value: stats.pending,                     icon: Clock,        color: "text-info",    bg: "bg-info/10" },
          { label: "Revenue",        value: fmtMoney(stats.revenue),           icon: Building2,    color: "text-premium", bg: "bg-premium/10" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="rounded-xl border border-border/60 bg-card p-4">
            <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${bg}`}>
              <Icon className={`h-4 w-4 ${color}`} />
            </div>
            <p className="text-xs font-medium text-sidebar-foreground/50">{label}</p>
            <p className="mt-0.5 text-xl font-bold font-display text-sidebar-foreground">{value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by receipt #, customer, order…"
            className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none focus:border-action/50 focus:ring-2 focus:ring-action/20 transition-all"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <FilterDropdown label="Status" icon={Filter} value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
          {activeFiltersCount > 0 && (
            <button onClick={() => { setStatusFilter("all"); setTenantFilter("all"); }} className="text-xs text-action hover:text-action/80 underline ml-1">
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl bg-sidebar-border" />
          ))}
        </div>
      ) : receipts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-20 text-sidebar-foreground/30">
          <Receipt className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
          <p className="text-sm font-medium">No receipts found</p>
          {(search || activeFiltersCount > 0) && (
            <p className="text-xs mt-1">Try adjusting your search or filters.</p>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-sidebar-accent/30">
                <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Receipt #</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden sm:table-cell">Tenant</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Customer</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden md:table-cell">Order</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Total</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider hidden lg:table-cell">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {receipts.map((r: any) => (
                <tr
                  key={r.id}
                  onClick={() => router.push(`/dashboard/receipts/${r.id}`)}
                  className="cursor-pointer hover:bg-sidebar-accent/30 transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-action">{r.receiptNumber}</td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className="text-xs text-sidebar-foreground/70">{r.tenant?.name ?? "—"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-sidebar-foreground">{r.customerName ?? "Guest"}</p>
                    {r.customerEmail && <p className="text-[11px] text-sidebar-foreground/40">{r.customerEmail}</p>}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="font-mono text-xs text-sidebar-foreground/60">{r.order?.orderNumber ?? "—"}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-sidebar-foreground">
                    {fmtMoney(Number(r.total), r.currency)}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-xs text-sidebar-foreground/50">
                    {fmtDate(r.paidAt ?? r.issuedAt ?? r.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-border/60 px-4 py-2 text-xs text-sidebar-foreground/40">
            Showing {receipts.length} of {data?.meta?.total ?? receipts.length} receipts
          </div>
        </div>
      )}
    </div>
  );
}
