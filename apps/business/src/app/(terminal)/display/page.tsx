// /display — Kitchen Display System (KDS)
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw, X, Loader2, ArrowRight, Clock, CheckCircle2,
  UtensilsCrossed, ShoppingBag, PackageCheck, ChefHat,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOrders, useUpdateOrderStatus, useGenerateReceipt } from '@/lib/hooks/use-dashboard';
import { useOrderRealtime } from '@/lib/hooks/use-order-realtime';
import type { PaginatedResponse } from '@/lib/api/tenant-api';

type Status = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';

interface KOrder {
  id: string;
  orderNumber: string;
  status: Status;
  type: string;
  createdAt: string;
  customerName: string | null;
  customerNotes?: string | null;
  items: { id: string; productName: string; variantName: string | null; quantity: number; notes: string | null }[];
}

const TYPE = {
  DINE_IN:  { label: 'Dine-in',  icon: UtensilsCrossed },
  TAKEAWAY: { label: 'Takeaway', icon: ShoppingBag },
} as const;

const NEXT: Partial<Record<Status, { to: Status; label: string }>> = {
  PREPARING: { to: 'READY',     label: 'Ready' },
  READY:     { to: 'COMPLETED', label: 'Picked up' },
};

const COLS = [
  {
    key: 'cooking', title: 'Cooking', match: ['PENDING', 'CONFIRMED', 'PREPARING'] as Status[],
    accent: 'text-attention',          dot: 'bg-attention', topBorder: 'border-t-2 border-t-attention/60',
    btn: 'bg-secondary text-muted-foreground border border-border hover:bg-hover hover:text-foreground',
  },
  {
    key: 'ready',   title: 'Ready',   match: ['READY'] as Status[],
    accent: 'text-growth',             dot: 'bg-growth',    topBorder: 'border-t-2 border-t-growth/60',
    btn: 'bg-growth/10 text-growth border border-growth/25 hover:bg-growth/20',
  },
] as const;

const PICKED_UP_TTL = 30_000; // ms an order stays in the Picked Up column

export default function DisplayPage() {
  const router = useRouter();
  const ordersQuery = useOrders({ limit: 50 }) as ReturnType<typeof useOrders> & {
    data?: PaginatedResponse<KOrder>;
  };
  const updateStatus    = useUpdateOrderStatus();
  const generateReceipt = useGenerateReceipt();

  useOrderRealtime(() => ordersQuery.refetch());

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = setInterval(() => ordersQuery.refetch(), 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recently picked-up orders — stored locally, auto-cleared after TTL.
  const [recentPickups, setRecentPickups] = useState<{ order: KOrder; at: number }[]>([]);
  useEffect(() => {
    const t = setInterval(() => {
      setRecentPickups((prev) => prev.filter((e) => Date.now() - e.at < PICKED_UP_TTL));
    }, 5_000);
    return () => clearInterval(t);
  }, []);

  const active = useMemo(
    () => (ordersQuery.data?.data ?? []).filter((o) => o.status !== 'CANCELLED'),
    [ordersQuery.data],
  );

  const activeCount = active.filter(
    (o) => !['COMPLETED'].includes(o.status),
  ).length;

  // Silently walk orders through PENDING → CONFIRMED → PREPARING.
  const autoAdvanced = useRef(new Set<string>());
  useEffect(() => {
    active.forEach((o) => {
      if (o.status === 'PENDING' && !autoAdvanced.current.has(o.id)) {
        autoAdvanced.current.add(o.id);
        updateStatus.mutate({ orderId: o.id, status: 'CONFIRMED' });
      }
      if (o.status === 'CONFIRMED' && !autoAdvanced.current.has(`${o.id}:prep`)) {
        autoAdvanced.current.add(`${o.id}:prep`);
        updateStatus.mutate({ orderId: o.id, status: 'PREPARING' });
      }
    });
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = COLS.map((c) => ({
    ...c,
    items: active.filter((o) => c.match.includes(o.status)),
  }));

  const handleAdvance = (order: KOrder) => {
    const n = NEXT[order.status];
    if (!n) return;
    updateStatus.mutate(
      { orderId: order.id, status: n.to },
      {
        onSuccess: () => {
          if (order.status === 'READY') {
            setRecentPickups((prev) => [...prev, { order, at: Date.now() }]);
            // Auto-generate receipt once the order is completed (picked up).
            generateReceipt.mutate(order.id);
          }
        },
      },
    );
  };

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4">
        <div className="flex items-center gap-2.5">
          <ChefHat size={14} className="text-attention" />
          <span className="text-[13px] font-bold tracking-tight">Kitchen Board</span>
          <div className="h-3.5 w-px bg-border" />
          <span className="rounded bg-secondary px-2 py-0.5 text-[10.5px] font-semibold tabular-nums text-muted-foreground">
            {activeCount} active
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
            {new Date(now).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <button
            onClick={() => ordersQuery.refetch()}
            title="Refresh"
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <RefreshCw size={12} className={ordersQuery.isFetching ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => router.push('/dashboard')}
            className="flex h-7 items-center gap-1 rounded-md bg-secondary px-2.5 text-[11px] font-medium text-muted-foreground hover:bg-hover hover:text-foreground transition-colors"
          >
            <X size={10} /> Exit
          </button>
        </div>
      </header>

      {/* Board */}
      {ordersQuery.isLoading ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 size={20} className="animate-spin text-muted-foreground" />
        </div>
      ) : activeCount === 0 && recentPickups.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <PackageCheck size={22} />
          </div>
          <p className="text-[15px] font-semibold text-foreground">All caught up</p>
          <p className="text-[12px] text-muted-foreground">New orders will appear here automatically.</p>
        </div>
      ) : (
        <div className="grid flex-1 min-h-0 grid-cols-3 divide-x divide-border">
          {/* Cooking + Ready columns */}
          {columns.map((col) => (
            <section key={col.key} className={cn('flex min-h-0 flex-col', col.topBorder)}>
              <div className="flex items-center gap-2 border-b border-border/50 px-3 py-2">
                <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', col.dot)} />
                <h2 className={cn('text-[10.5px] font-bold uppercase tracking-[0.2em]', col.accent)}>
                  {col.title}
                </h2>
                <span className="ml-auto rounded bg-secondary px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums text-muted-foreground">
                  {col.items.length}
                </span>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto px-2 py-2 thin-scrollbar">
                {col.items.map((o) => (
                  <Ticket
                    key={o.id}
                    order={o}
                    now={now}
                    btnClass={col.btn}
                    busy={updateStatus.isPending && updateStatus.variables?.orderId === o.id}
                    onAdvance={() => handleAdvance(o)}
                  />
                ))}
              </div>
            </section>
          ))}

          {/* Picked Up — local flash column, auto-clears after 30 s */}
          <section className="flex min-h-0 flex-col border-t-2 border-t-border/40">
            <div className="flex items-center gap-2 border-b border-border/50 px-3 py-2">
              <span className="h-1.5 w-1.5 rounded-full shrink-0 bg-muted-foreground/30" />
              <h2 className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-muted-foreground/50">
                Picked up
              </h2>
              <span className="ml-auto rounded bg-secondary px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums text-muted-foreground">
                {recentPickups.length}
              </span>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto px-2 py-2 thin-scrollbar">
              {recentPickups.length === 0 ? (
                <p className="pt-8 text-center text-[11px] text-muted-foreground/30">
                  Orders vanish from here after 30s
                </p>
              ) : (
                recentPickups.map(({ order }) => (
                  <DoneTicket key={order.id} order={order} />
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function Ticket({ order, now, busy, btnClass, onAdvance }: {
  order: KOrder; now: number; busy: boolean; btnClass: string; onAdvance: () => void;
}) {
  const cfg = TYPE[order.type as keyof typeof TYPE];
  const TypeIcon = cfg?.icon ?? UtensilsCrossed;
  const mins = Math.max(0, Math.floor((now - new Date(order.createdAt).getTime()) / 60000));
  const urgent = mins >= 20;
  const late = mins >= 15;
  const next = NEXT[order.status];

  return (
    <article className={cn(
      'rounded-lg border bg-card overflow-hidden shadow-sm',
      urgent ? 'border-critical/50' : late ? 'border-attention/40' : 'border-border',
    )}>
      {(urgent || late) && (
        <div className={cn('h-0.5', urgent ? 'bg-critical' : 'bg-attention')} />
      )}
      <div className="p-2.5">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0">
            <p className="text-[14px] font-black tracking-tight text-foreground leading-none">
              {order.orderNumber}
            </p>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              <TypeIcon size={9} className="text-muted-foreground/50 shrink-0" />
              <span className="text-[10px] text-muted-foreground">{cfg?.label ?? order.type}</span>
              {order.customerName && (
                <>
                  <span className="text-border">·</span>
                  <span className="truncate text-[10px] text-foreground/70">{order.customerName}</span>
                </>
              )}
            </div>
          </div>
          <div className={cn(
            'shrink-0 flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums',
            urgent ? 'bg-critical/10 text-critical' :
            late   ? 'bg-attention/10 text-attention' :
                     'bg-secondary text-muted-foreground',
          )}>
            <Clock size={8} />
            {mins}m
          </div>
        </div>

        <ul className="space-y-1 border-t border-border pt-2">
          {order.items.map((it) => (
            <li key={it.id} className="flex gap-1.5 text-[12px] leading-snug">
              <span className="shrink-0 font-bold tabular-nums text-muted-foreground">{it.quantity}×</span>
              <span className="min-w-0 text-foreground/80">
                {it.productName}
                {it.variantName && <span className="text-muted-foreground"> · {it.variantName}</span>}
                {it.notes && <span className="block text-[10px] italic text-muted-foreground mt-0.5">{it.notes}</span>}
              </span>
            </li>
          ))}
        </ul>

        {order.customerNotes && (
          <p className="mt-2 rounded bg-secondary px-2 py-1 text-[10px] italic text-muted-foreground">
            "{order.customerNotes}"
          </p>
        )}

        {next && (
          <button
            onClick={onAdvance}
            disabled={busy}
            className={cn(
              'mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-md text-[11.5px] font-semibold transition-all disabled:opacity-40',
              btnClass,
            )}
          >
            {busy
              ? <Loader2 size={11} className="animate-spin" />
              : <ArrowRight size={11} strokeWidth={2.5} />
            }
            {next.label}
          </button>
        )}
      </div>
    </article>
  );
}

function DoneTicket({ order }: { order: KOrder }) {
  const cfg = TYPE[order.type as keyof typeof TYPE];
  const TypeIcon = cfg?.icon ?? UtensilsCrossed;
  return (
    <article className="rounded-lg border border-border bg-card/50 opacity-50 overflow-hidden">
      <div className="p-2.5 flex items-center gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-black tracking-tight text-muted-foreground leading-none">
            {order.orderNumber}
          </p>
          <div className="mt-1 flex items-center gap-1.5">
            <TypeIcon size={9} className="text-muted-foreground/40 shrink-0" />
            <span className="text-[10px] text-muted-foreground/60">{cfg?.label ?? order.type}</span>
            {order.customerName && (
              <>
                <span className="text-border/50">·</span>
                <span className="truncate text-[10px] text-muted-foreground/60">{order.customerName}</span>
              </>
            )}
          </div>
        </div>
        <CheckCircle2 size={14} className="shrink-0 text-growth/60" />
      </div>
    </article>
  );
}
