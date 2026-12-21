"use client";

import { OrderStats }   from "./_components/order-stats";
import { OrderToolbar } from "./_components/order-toolbar";
import { OrderTable }   from "./_components/order-table";
import type { Order }   from "./_data/orders";
import { useState, useMemo, useEffect, useRef } from "react";
import { ShoppingCart } from "lucide-react";
import { Skeleton }     from "@/components/ui/skeleton";
import { useOrders }    from "@/lib/hooks/use-platform";

// ── Map API order → component Order shape ─────────────────────────

function fmtMoney(n: number, currency = "NGN") {
  return `₦${Number(n).toLocaleString()}`;
}

function fmtDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
  } catch { return "—"; }
}

function mapApiOrder(o: any): Order {
  const payment       = o.payments?.[0];
  const paymentStatus = payment?.status?.toLowerCase() ?? "unpaid";
  const paymentMethod = payment?.method?.toLowerCase() ?? "cash";
  const total         = Number(o.total ?? 0);
  const subtotal      = Number(o.subtotal ?? 0);

  return {
    id:              o.id,
    orderNumber:     o.orderNumber ?? "—",
    tenantId:        o.tenant?.id   ?? o.tenantId ?? "",
    tenantName:      o.tenant?.name ?? "—",
    tenantSlug:      o.tenant?.slug ?? "",
    customerId:      o.customerId   ?? "",
    customerName:    o.customerName ?? "Guest",
    customerEmail:   o.customerEmail ?? "—",
    customerPhone:   o.customerPhone ?? "—",
    type:            (o.type ?? "DINE_IN").toLowerCase().replace("_", "_") as Order["type"],
    status:          (o.status ?? "PENDING").toLowerCase() as Order["status"],
    paymentStatus:   paymentStatus === "completed" ? "paid"
                   : paymentStatus === "failed"    ? "failed"
                   : paymentStatus === "refunded"  ? "refunded"
                   : "unpaid",
    paymentMethod:   paymentMethod === "bank_transfer" ? "transfer" : paymentMethod as Order["paymentMethod"],
    subtotal:        fmtMoney(subtotal),
    subtotalNum:     subtotal,
    deliveryFee:     "₦0",
    deliveryFeeNum:  0,
    total:           fmtMoney(total),
    totalNum:        total,
    itemsCount:      o._count?.items ?? 0,
    tableNumber:     o.tableId ? `T-${o.tableId.slice(-2)}` : null,
    deliveryAddress: null,
    notes:           o.customerNotes ?? null,
    placedAt:        fmtDate(o.createdAt),
    placedDate:      o.createdAt,
    updatedAt:       fmtDate(o.updatedAt),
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

export default function OrdersPage() {
  const [search, setSearch]               = useState("");
  const [activeTab, setActiveTab]         = useState("all");
  const [tenantFilter, setTenantFilter]   = useState("all");
  const [typeFilter, setTypeFilter]       = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [dateRange, setDateRange]         = useState("all");
  const [sortBy, setSortBy]               = useState("newest");

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useOrders({
    search:   debouncedSearch || undefined,
    status:   activeTab !== "all" ? activeTab.toUpperCase() : undefined,
    tenantId: tenantFilter !== "all" ? tenantFilter : undefined,
    type:     typeFilter   !== "all" ? typeFilter.toUpperCase() : undefined,
    limit:    200,
  });

  const orders: Order[] = useMemo(
    () => (data?.data ?? []).map(mapApiOrder),
    [data],
  );

  const counts = useMemo(() => ({
    all:       data?.meta.total ?? orders.length,
    pending:   orders.filter((o) => o.status === "pending").length,
    confirmed: orders.filter((o) => o.status === "confirmed").length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    ready:     orders.filter((o) => o.status === "ready").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
  }), [orders, data?.meta.total]);

  const activeFiltersCount = [tenantFilter, typeFilter, paymentFilter, dateRange].filter(
    (f) => f !== "all",
  ).length;

  // Client-side filters that aren't sent to the API
  const filtered = useMemo(() => {
    let result = [...orders];

    if (paymentFilter !== "all") {
      result = result.filter((o) => o.paymentStatus === paymentFilter);
    }

    result.sort((a, b) => {
      switch (sortBy) {
        case "newest":     return new Date(b.placedDate).getTime() - new Date(a.placedDate).getTime();
        case "oldest":     return new Date(a.placedDate).getTime() - new Date(b.placedDate).getTime();
        case "total-high": return b.totalNum - a.totalNum;
        case "total-low":  return a.totalNum - b.totalNum;
        case "items-high": return b.itemsCount - a.itemsCount;
        default:           return 0;
      }
    });

    return result;
  }, [orders, paymentFilter, sortBy]);

  const resetFilters = () => {
    setTenantFilter("all");
    setTypeFilter("all");
    setPaymentFilter("all");
    setDateRange("all");
  };

  return (
    <div className="space-y-6 page-enter">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <ShoppingCart className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Orders</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">
          Monitor and manage orders across all Mikrochop tenants.
        </p>
      </div>

      <OrderStats />

      <OrderToolbar
        activeTab={activeTab}         onTabChange={(t) => { setActiveTab(t); }}
        counts={counts}
        search={search}               onSearchChange={setSearch}
        tenantFilter={tenantFilter}   onTenantChange={setTenantFilter}
        typeFilter={typeFilter}       onTypeChange={setTypeFilter}
        paymentFilter={paymentFilter} onPaymentChange={setPaymentFilter}
        dateRange={dateRange}         onDateRangeChange={setDateRange}
        sortBy={sortBy}               onSortChange={setSortBy}
        activeFiltersCount={activeFiltersCount} onResetFilters={resetFilters}
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl bg-sidebar-border" />
          ))}
        </div>
      ) : (
        <OrderTable orders={filtered} />
      )}
    </div>
  );
}
