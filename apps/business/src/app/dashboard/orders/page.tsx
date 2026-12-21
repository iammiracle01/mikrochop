// orders/page.tsx — editorial orders list
'use client';

import { Suspense, useMemo, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search, X, ChevronLeft, ChevronRight, ChevronDown, RefreshCw,
  AlertTriangle, ShoppingCart, ArrowRight, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import {
  useBootstrapDashboard,
  useOrders,
  useUpdateOrderStatus,
} from '@/lib/hooks/use-dashboard';
import { useOrderRealtime } from '@/lib/hooks/use-order-realtime';
import type { PaginatedResponse } from '@/lib/api/tenant-api';
import { StatusBadge } from './_components/status-badge';
import {
  STATUS_TABS, NEXT_STATUS, NEXT_LABEL, TERMINAL_STATUSES,
  TYPE_OPTIONS, SOURCE_OPTIONS, TYPE_CONFIG,
} from './_lib/constants';
import {
  normalizeStatus, customerName, customerContact, itemsCount, orderTotal,
} from './_lib/helpers';
import type { OrderListItem, OrderStatus, OrderType } from './_lib/types';

function OrdersPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const initialStatus = normalizeStatus(searchParams.get('status')) ?? 'all';

  const [status, setStatus] = useState<'all' | OrderStatus>(initialStatus);
  const [type, setType]     = useState('all');
  const [source, setSource] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage]     = useState(1);

  const params = useMemo(() => ({
    page,
    limit: 20,
    ...(status !== 'all' ? { status } : {}),
    ...(type   !== 'all' ? { type }   : {}),
    ...(source !== 'all' ? { source } : {}),
    ...(search.trim()    ? { search: search.trim() } : {}),
  }), [page, search, source, status, type]);

  const ordersQuery = useOrders(params) as ReturnType<typeof useOrders> & {
    data?: PaginatedResponse<OrderListItem>;
  };
  const stats        = useBootstrapDashboard();
  const updateStatus = useUpdateOrderStatus();

  // Keep in sync with KDS — refetch whenever any order event arrives via socket.
  useOrderRealtime(() => ordersQuery.refetch());

  const orders     = ordersQuery.data?.data ?? [];
  const meta       = ordersQuery.data?.meta;
  const hasFilters = status !== 'all' || type !== 'all' || source !== 'all' || search.trim() !== '';

  const resetFilters = useCallback(() => {
    setStatus('all'); setType('all'); setSource('all'); setSearch(''); setPage(1);
  }, []);

  const advance = useCallback((order: OrderListItem) => {
    const next = normalizeStatus(order.status);
    const target = next ? NEXT_STATUS[next] : undefined;
    if (target) updateStatus.mutate({ orderId: order.id, status: target });
  }, [updateStatus]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Every order across your channels — track status, advance the kitchen,
          and keep customers moving.
        </p>
      </header>

      {/* Tally ribbon */}
      <div className="rounded-xl border border-border-subtle bg-card mb-5 px-4 py-3 flex items-center gap-5 flex-wrap text-[12px]">
        <Stat label="Today" value={String(stats?.today.orders ?? 0)} sub={stats ? formatCurrency(stats.today.revenue) : undefined} />
        <span className="h-8 w-px bg-border-subtle" />
        <Stat label="Pending" value={String(stats?.pendingOrders ?? 0)} sub="awaiting action" />
        <span className="h-8 w-px bg-border-subtle" />
        <Stat label="This month" value={String(stats?.month.orders ?? 0)} sub={stats ? formatCurrency(stats.month.revenue) : undefined} />
      </div>

      {/* Status pivot strip */}
      <div className="flex items-center gap-1 overflow-x-auto thin-scrollbar -mx-1 px-1 mb-4 pb-0.5">
        {STATUS_TABS.map((t) => {
          const active = status === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => { setStatus(t.value); setPage(1); }}
              className={cn(
                'inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors shrink-0',
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-text-tertiary hover:text-text-primary hover:bg-hover',
              )}
            >
              {t.dot && <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-background/70' : t.dot)} />}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-50">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search order #, customer…"
            className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary">
              <X size={13} />
            </button>
          )}
        </div>
        <DropdownChip label="Type" value={type} options={TYPE_OPTIONS} onChange={(v) => { setType(v); setPage(1); }} />
        <DropdownChip label="Source" value={source} options={SOURCE_OPTIONS} onChange={(v) => { setSource(v); setPage(1); }} />
        <button
          type="button"
          onClick={() => ordersQuery.refetch()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-card text-text-tertiary hover:text-text-primary hover:bg-hover transition-colors"
          title="Refresh"
        >
          <RefreshCw size={13} className={ordersQuery.isFetching ? 'animate-spin' : ''} />
        </button>
      </div>

      {ordersQuery.error && (
        <div className="flex items-center gap-3 rounded-xl border border-critical/25 bg-critical/5 px-4 py-3 mb-4">
          <AlertTriangle size={15} className="text-critical shrink-0" />
          <p className="text-[12px] text-critical font-medium flex-1">Couldn't load orders.</p>
          <button onClick={() => ordersQuery.refetch()} className="text-[12px] font-bold text-critical hover:underline shrink-0">Retry</button>
        </div>
      )}

      {/* Table */}
      {ordersQuery.isLoading ? (
        <TableSkeleton />
      ) : orders.length === 0 ? (
        <EmptyState hasFilters={hasFilters} onClear={resetFilters} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-subtle">
          {/* head */}
          <div className="hidden md:grid grid-cols-[1.4fr_1.6fr_1fr_0.8fr_1fr_auto] gap-3 px-4 py-2.5 bg-sunken border-b border-border-subtle text-[10px] font-bold uppercase tracking-[0.14em] text-text-disabled">
            <span>Order</span><span>Customer</span><span>Type</span><span>Items</span><span className="text-right">Total</span><span className="w-28 text-right">Action</span>
          </div>
          {orders.map((order, i) => {
            const st = normalizeStatus(order.status) ?? 'PENDING';
            const cfg = TYPE_CONFIG[order.type as OrderType];
            const TypeIcon = cfg?.icon ?? ShoppingCart;
            const nextLabel = NEXT_LABEL[st];
            const isTerminal = TERMINAL_STATUSES.includes(st);
            const busy = updateStatus.variables?.orderId === order.id;
            return (
              <div
                key={order.id}
                onClick={() => router.push(`/dashboard/orders/${order.id}`)}
                className={cn(
                  'grid grid-cols-2 md:grid-cols-[1.4fr_1.6fr_1fr_0.8fr_1fr_auto] gap-x-3 gap-y-1.5 px-4 py-3 cursor-pointer transition-colors hover:bg-hover',
                  i < orders.length - 1 && 'border-b border-border-subtle',
                )}
              >
                {/* order # + status + time */}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-semibold text-text-primary truncate">{order.orderNumber}</p>
                    <StatusBadge status={st} />
                  </div>
                  <p className="text-[10.5px] text-text-disabled mt-0.5">
                    {new Date(order.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {/* customer */}
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-text-primary truncate">{customerName(order)}</p>
                  <p className="text-[10.5px] text-text-tertiary truncate">{customerContact(order)}</p>
                </div>
                {/* type */}
                <div className="flex items-center gap-1.5 text-[12px] text-text-secondary">
                  <TypeIcon size={12} className="text-text-disabled" />
                  <span className="truncate">{cfg?.label ?? order.type}</span>
                </div>
                {/* items */}
                <div className="text-[12px] text-text-secondary tabular-nums">{itemsCount(order)}</div>
                {/* total */}
                <div className="text-[13px] font-semibold text-text-primary tabular-nums md:text-right">
                  {formatCurrency(orderTotal(order))}
                </div>
                {/* action */}
                <div className="col-span-2 md:col-span-1 md:w-28 flex md:justify-end items-center" onClick={(e) => e.stopPropagation()}>
                  {!isTerminal && nextLabel ? (
                    <button
                      type="button"
                      onClick={() => advance(order)}
                      disabled={busy}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-growth/10 text-growth text-[11px] font-semibold hover:bg-growth/20 transition-colors disabled:opacity-50"
                    >
                      {busy ? <Loader2 size={11} className="animate-spin" /> : <ArrowRight size={11} />}
                      {nextLabel}
                    </button>
                  ) : (
                    <span className="text-[11px] text-text-disabled">—</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {meta && orders.length > 0 && (
        <div className="flex items-center justify-between gap-4 pt-4">
          <p className="text-[11.5px] text-text-disabled">
            Showing <span className="font-semibold text-text-secondary">{(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)}</span> of <span className="font-semibold text-text-secondary">{meta.total}</span>
          </p>
          <div className="flex items-center gap-1.5">
            <button disabled={!meta.hasPrev || ordersQuery.isFetching} onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-border-subtle bg-card text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronLeft size={13} /> Prev
            </button>
            <span className="h-8 px-3 rounded-full border border-border-subtle bg-sunken flex items-center text-[12px] font-semibold text-text-primary tabular-nums">
              {meta.page} / {meta.totalPages}
            </span>
            <button disabled={!meta.hasNext || ordersQuery.isFetching} onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-border-subtle bg-card text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              Next <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense>
      <OrdersPageInner />
    </Suspense>
  );
}

// ─── bits ──────────────────────────────────────────────────────────────────

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">{label}</p>
      <div className="flex items-baseline gap-1.5 mt-0.5">
        <p className="font-display text-[18px] font-extrabold leading-none tracking-tight tabular-nums text-text-primary">{value}</p>
        {sub && <p className="text-[10.5px] text-text-disabled">{sub}</p>}
      </div>
    </div>
  );
}

function DropdownChip({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const isAll = value === 'all';
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12px] font-semibold transition-colors',
          !isAll ? 'border-text-primary/30 text-text-primary' : 'border-border-subtle text-text-secondary hover:text-text-primary hover:bg-hover',
        )}
      >
        <span className="text-text-disabled">{label}:</span>
        <span className="truncate max-w-28">{current?.label ?? 'All'}</span>
        <ChevronDown size={11} className="text-text-tertiary" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-2 min-w-44 rounded-xl border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => { onChange(o.value); setOpen(false); }}
                className={cn(
                  'flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors',
                  o.value === value ? 'bg-sunken text-text-primary font-semibold' : 'text-text-secondary hover:bg-hover hover:text-text-primary',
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

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className={cn('flex items-center gap-3 px-4 py-3.5', i < 5 && 'border-b border-border-subtle')}>
          <div className="h-3.5 w-24 rounded bg-sunken" />
          <div className="h-3.5 w-32 rounded bg-sunken" />
          <div className="ml-auto h-3.5 w-16 rounded bg-sunken" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ hasFilters, onClear }: { hasFilters: boolean; onClear: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <ShoppingCart size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        {hasFilters ? 'No matching orders' : 'No orders yet'}
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        {hasFilters ? 'Try clearing your filters.' : 'Orders from your storefront and POS will show up here.'}
      </p>
      {hasFilters && (
        <button type="button" onClick={onClear} className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors">
          Clear filters
        </button>
      )}
    </div>
  );
}
