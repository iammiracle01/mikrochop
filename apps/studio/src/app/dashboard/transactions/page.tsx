"use client";

import { TransactionStats }   from "./_components/transaction-stats";
import { TransactionToolbar } from "./_components/transaction-toolbar";
import { TransactionTable }   from "./_components/transaction-table";
import type { Transaction }   from "./_data/transactions";
import { useState, useMemo, useEffect, useRef } from "react";
import { CreditCard } from "lucide-react";
import { Skeleton }   from "@/components/ui/skeleton";
import { useTransactions } from "@/lib/hooks/use-platform";

// ── Map API payment → component Transaction shape ──────────────────

function fmtMoney(n: number) {
  return `₦${Number(n).toLocaleString()}`;
}

function fmtDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
  } catch { return "—"; }
}

function fmtTime(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  } catch { return ""; }
}

function mapApiPayment(p: any): Transaction {
  const amount = Number(p.amount ?? 0);
  const status = (p.status ?? "PENDING").toLowerCase();
  const method = (p.method ?? "CASH").toLowerCase();

  return {
    id:           p.id,
    reference:    p.transactionId ?? p.id.slice(-8).toUpperCase(),
    tenantId:     p.order?.tenant?.id   ?? "",
    tenantName:   p.order?.tenant?.name ?? "—",
    tenantSlug:   p.order?.tenant?.slug ?? "",
    customerId:   p.order?.customerId   ?? "",
    customerName: p.order?.customerName ?? "—",
    customerEmail:p.order?.customerEmail ?? "—",
    orderId:      p.order?.id   ?? null,
    orderNumber:  p.order?.orderNumber ?? null,
    type:         status === "refunded" ? "refund" : "payment",
    direction:    status === "refunded" ? "outflow" : "inflow",
    amount:       fmtMoney(amount),
    amountNum:    amount,
    currency:     p.currency ?? "NGN",
    method:       method === "bank_transfer" ? "transfer" : method as Transaction["method"],
    provider:     p.provider ?? "—",
    providerRef:  p.transactionId ?? "—",
    status:       status === "completed" ? "completed"
                : status === "pending"   ? "pending"
                : status === "failed"    ? "failed"
                : status === "refunded"  ? "reversed"
                : "pending",
    date:         fmtDate(p.createdAt),
    dateISO:      p.createdAt,
    time:         fmtTime(p.createdAt),
  };
}

// ── Debounce ──────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    timer.current = setTimeout(() => setDebounced(value), delay);
    return () => { if (timer.current !== null) clearTimeout(timer.current); };
  }, [value, delay]);
  return debounced;
}

// ─────────────────────────────────────────────────────────────────

export default function TransactionsPage() {
  const [search, setSearch]           = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter]   = useState("all");
  const [tenantFilter, setTenantFilter] = useState("all");
  const [dateRange, setDateRange]     = useState("all");
  const [sortBy, setSortBy]           = useState("newest");

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useTransactions({
    search:   debouncedSearch || undefined,
    status:   statusFilter !== "all" ? statusFilter.toUpperCase() : undefined,
    tenantId: tenantFilter !== "all" ? tenantFilter : undefined,
    method:   typeFilter   !== "all" ? typeFilter.toUpperCase() : undefined,
    limit:    200,
  });

  const transactions: Transaction[] = useMemo(
    () => (data?.data ?? []).map(mapApiPayment),
    [data],
  );

  const statusCounts = useMemo(() => ({
    all:       data?.meta.total ?? transactions.length,
    completed: transactions.filter((t) => t.status === "completed").length,
    pending:   transactions.filter((t) => t.status === "pending").length,
    failed:    transactions.filter((t) => t.status === "failed").length,
    reversed:  transactions.filter((t) => t.status === "reversed").length,
  }), [transactions, data?.meta.total]);

  const activeFiltersCount = [typeFilter, tenantFilter, dateRange].filter((f) => f !== "all").length
    + (statusFilter !== "all" ? 1 : 0);

  const filtered = useMemo(() => {
    const result = [...transactions].sort((a, b) => {
      switch (sortBy) {
        case "newest":       return new Date(b.dateISO).getTime() - new Date(a.dateISO).getTime();
        case "oldest":       return new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime();
        case "amount-high":  return b.amountNum - a.amountNum;
        case "amount-low":   return a.amountNum - b.amountNum;
        default:             return 0;
      }
    });
    return result;
  }, [transactions, sortBy]);

  const totalInflow  = transactions.filter((t) => t.direction === "inflow"  && t.status === "completed").reduce((s, t) => s + t.amountNum, 0);
  const totalOutflow = transactions.filter((t) => t.direction === "outflow" && t.status === "completed").reduce((s, t) => s + t.amountNum, 0);
  const pendingCount = transactions.filter((t) => t.status === "pending").length;
  const failedCount  = transactions.filter((t) => t.status === "failed").length;

  return (
    <div className="space-y-6 page-enter">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <CreditCard className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Transactions</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">
          Track all payments and refunds across Mikrochop.
        </p>
      </div>

      <TransactionStats
        totalInflow={totalInflow}
        totalOutflow={totalOutflow}
        pendingCount={pendingCount}
        failedCount={failedCount}
        totalCount={data?.meta.total ?? transactions.length}
      />

      <TransactionToolbar
        search={search}             onSearchChange={setSearch}
        statusFilter={statusFilter} onStatusChange={setStatusFilter}
        typeFilter={typeFilter}     onTypeChange={setTypeFilter}
        tenantFilter={tenantFilter} onTenantChange={setTenantFilter}
        dateRange={dateRange}       onDateRangeChange={setDateRange}
        sortBy={sortBy}             onSortChange={setSortBy}
        activeFiltersCount={activeFiltersCount}
        onResetFilters={() => { setStatusFilter("all"); setTypeFilter("all"); setTenantFilter("all"); setDateRange("all"); }}
        statusCounts={statusCounts}
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl bg-sidebar-border" />
          ))}
        </div>
      ) : (
        <TransactionTable transactions={filtered} />
      )}
    </div>
  );
}
