// /queue — Customer-facing Order Status board.
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw, X, Loader2, CheckCircle2, ChefHat, BellRing, Utensils } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOrders } from '@/lib/hooks/use-dashboard';
import { useOrderRealtime } from '@/lib/hooks/use-order-realtime';
import { useActiveTenant } from '@/lib/stores/auth-store';
import type { PaginatedResponse } from '@/lib/api/tenant-api';

type Status = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';

interface QOrder {
  id: string;
  orderNumber: string;
  status: Status;
  customerName: string | null;
  readyAt?: string | null;
}

const PREPARING: Status[] = ['PENDING', 'CONFIRMED', 'PREPARING'];

const shortNumber = (n: string) => n.replace(/^ORD-?/i, '#');

export default function QueuePage() {
  const router = useRouter();
  const tenant = useActiveTenant();
  const tenantName =
    (tenant as any)?.tenant?.name ?? (tenant as any)?.name ?? 'Mikrochop';

  const ordersQuery = useOrders({ limit: 60 }) as ReturnType<typeof useOrders> & {
    data?: PaginatedResponse<QOrder>;
  };

  useOrderRealtime(() => ordersQuery.refetch());

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = setInterval(() => ordersQuery.refetch(), 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { preparing, ready } = useMemo(() => {
    const all = ordersQuery.data?.data ?? [];
    return {
      preparing: all.filter((o) => PREPARING.includes(o.status)),
      ready: all
        .filter((o) => o.status === 'READY')
        .sort((a, b) => new Date(b.readyAt ?? 0).getTime() - new Date(a.readyAt ?? 0).getTime()),
    };
  }, [ordersQuery.data]);

  const total = preparing.length + ready.length;

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 shrink-0">
            <Utensils size={15} className="text-primary" />
          </div>
          <div>
            <p className="text-[16px] font-bold leading-tight tracking-tight">{tenantName}</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Order status
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[14px] tabular-nums text-muted-foreground">
            {new Date(now).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <button
            onClick={() => ordersQuery.refetch()}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            title="Refresh"
          >
            <RefreshCw size={14} className={ordersQuery.isFetching ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => router.push('/dashboard')}
            className="flex h-8 items-center gap-1.5 rounded-lg bg-secondary px-3 text-[12px] font-medium text-muted-foreground hover:bg-hover hover:text-foreground transition-colors"
          >
            <X size={12} /> Exit
          </button>
        </div>
      </header>

      {/* Board */}
      {ordersQuery.isLoading ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 size={24} className="animate-spin text-muted-foreground" />
        </div>
      ) : total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <ChefHat size={28} />
          </div>
          <div className="text-center">
            <p className="text-[18px] font-bold text-foreground">No active orders</p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Your order number will appear here once it's placed.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid flex-1 min-h-0 grid-cols-2 divide-x divide-border">
          {/* Preparing column */}
          <section className="flex min-h-0 flex-col">
            <div className="flex items-center gap-2.5 border-b border-border px-5 py-3">
              <ChefHat size={15} className="text-muted-foreground" />
              <h2 className="text-[12px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                Preparing
              </h2>
              <span className="ml-auto rounded bg-secondary px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-muted-foreground">
                {preparing.length}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 thin-scrollbar">
              {preparing.length === 0 ? (
                <p className="pt-10 text-center text-[13px] text-muted-foreground/50">
                  Nothing cooking yet
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-border/50">
                  {preparing.map((o) => <OrderRow key={o.id} order={o} tone="neutral" />)}
                </div>
              )}
            </div>
          </section>

          {/* Ready column */}
          <section className="flex min-h-0 flex-col bg-growth/[0.04]">
            <div className="flex items-center gap-2.5 border-b border-growth/20 px-5 py-3">
              <BellRing size={15} className="text-growth" />
              <h2 className="text-[12px] font-bold uppercase tracking-[0.2em] text-growth">
                Ready for pickup
              </h2>
              <span className="ml-auto rounded bg-growth/10 px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-growth">
                {ready.length}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 thin-scrollbar">
              {ready.length === 0 ? (
                <p className="pt-10 text-center text-[13px] text-growth/30">No orders ready yet</p>
              ) : (
                <div className="flex flex-col divide-y divide-border/50">
                  {ready.map((o) => <OrderRow key={o.id} order={o} tone="ready" />)}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Footer */}
      <footer className="shrink-0 border-t border-border bg-card px-6 py-2.5 text-center">
        <p className="text-[12px] text-muted-foreground">
          Watch for your order number — we'll move it to{' '}
          <span className="font-semibold text-growth">Ready for pickup</span> when it's done.
        </p>
      </footer>
    </div>
  );
}

function OrderRow({ order, tone }: { order: QOrder; tone: 'neutral' | 'ready' }) {
  const ready = tone === 'ready';
  return (
    <div className="flex items-center gap-4 py-2.5">
      <p className={cn(
        'shrink-0 text-[1.35rem] font-black tabular-nums leading-none tracking-tight',
        ready ? 'text-growth' : 'text-foreground',
      )}>
        {shortNumber(order.orderNumber)}
      </p>

      {order.customerName && (
        <p className={cn(
          'min-w-0 flex-1 truncate text-[13px] font-medium',
          ready ? 'text-growth/60' : 'text-muted-foreground',
        )}>
          {order.customerName}
        </p>
      )}

      {ready && (
        <span className="ml-auto shrink-0 inline-flex items-center gap-1 rounded-full bg-growth px-2.5 py-0.5 text-[10.5px] font-bold text-growth-foreground">
          <CheckCircle2 size={10} strokeWidth={2.5} /> Ready
        </span>
      )}
    </div>
  );
}
