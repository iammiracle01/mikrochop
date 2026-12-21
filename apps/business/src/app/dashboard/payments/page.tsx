'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, X, ChevronDown, ChevronRight,
  CreditCard, Banknote, Landmark, Globe,
  TrendingUp, RotateCcw, Clock,
  UtensilsCrossed, ShoppingBag, Tablet, Wifi,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import { usePayments } from '@/lib/hooks/use-dashboard';
import { asArray } from '../_components/resource-page';

type Method = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'ONLINE';
type Status = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';

const METHOD_META: Record<Method, { label: string; icon: any }> = {
  CASH:          { label: 'Cash',     icon: Banknote   },
  CARD:          { label: 'Card',     icon: CreditCard },
  BANK_TRANSFER: { label: 'Transfer', icon: Landmark   },
  ONLINE:        { label: 'Online',   icon: Globe      },
};

const STATUS_META: Record<Status, { label: string; dotCls: string; chipCls: string }> = {
  COMPLETED:          { label: 'Completed',   dotCls: 'bg-growth',         chipCls: 'bg-growth/10 text-growth border-growth/15' },
  PENDING:            { label: 'Pending',     dotCls: 'bg-muted-foreground', chipCls: 'bg-card text-muted-foreground border-border' },
  FAILED:             { label: 'Failed',      dotCls: 'bg-critical',       chipCls: 'bg-critical/10 text-critical border-critical/15' },
  REFUNDED:           { label: 'Refunded',    dotCls: 'bg-muted-foreground', chipCls: 'bg-secondary text-muted-foreground border-border' },
  PARTIALLY_REFUNDED: { label: 'Part. refund', dotCls: 'bg-muted-foreground', chipCls: 'bg-secondary text-muted-foreground border-border' },
};

const ORDER_TYPE_META: Record<string, { label: string; icon: any }> = {
  DINE_IN:  { label: 'Dine-in',  icon: UtensilsCrossed },
  TAKEAWAY: { label: 'Takeaway', icon: ShoppingBag },
};

interface Payment {
  id?: string;
  orderId?: string | null;
  order?: {
    id?: string;
    orderNumber?: string;
    customerName?: string | null;
    type?: string | null;
    source?: string | null;
  } | null;
  amount?: number | string;
  refundedAmount?: number | string;
  method?: Method | string;
  status?: Status | string;
  provider?: string | null;
  transactionId?: string | null;
  createdAt?: string | null;
}

type PivotId = 'all' | 'COMPLETED' | 'PENDING' | 'REFUNDED';
const PIVOTS: { id: PivotId; label: string }[] = [
  { id: 'all',       label: 'All'       },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'PENDING',   label: 'Pending'   },
  { id: 'REFUNDED',  label: 'Refunded'  },
];

export default function TransactionsPage() {
  const router    = useRouter();
  const paymentsQ = usePayments({ limit: 300 } as any);
  const payments  = asArray<Payment>(paymentsQ.data);

  const [activeView,   setActiveView]   = useState<PivotId>('all');
  const [search,       setSearch]       = useState('');
  const [methodFilter, setMethodFilter] = useState<Method | 'all'>('all');

  // Summary totals + method breakdown
  const summary = useMemo(() => {
    let received = 0, pending = 0, refunded = 0;
    const byMethod: Partial<Record<Method, number>> = {};
    for (const p of payments) {
      const amt = Number(p.amount ?? 0);
      const ref = Number(p.refundedAmount ?? 0);
      const m = (p.method ?? 'CASH') as Method;
      if (p.status === 'COMPLETED') {
        received += amt - ref;
        byMethod[m] = (byMethod[m] ?? 0) + (amt - ref);
      }
      if (p.status === 'PENDING') pending += amt;
      if (p.status === 'REFUNDED' || p.status === 'PARTIALLY_REFUNDED') refunded += ref || amt;
    }
    return { received, pending, refunded, byMethod };
  }, [payments]);

  const counts = useMemo(() => {
    const c: Record<PivotId, number> = { all: payments.length, COMPLETED: 0, PENDING: 0, REFUNDED: 0 };
    for (const p of payments) {
      if (p.status === 'COMPLETED') c.COMPLETED++;
      if (p.status === 'PENDING') c.PENDING++;
      if (p.status === 'REFUNDED' || p.status === 'PARTIALLY_REFUNDED') c.REFUNDED++;
    }
    return c;
  }, [payments]);

  const filtered = useMemo(() => {
    let r = payments.filter((p) => {
      if (activeView === 'COMPLETED' && p.status !== 'COMPLETED') return false;
      if (activeView === 'PENDING'   && p.status !== 'PENDING') return false;
      if (activeView === 'REFUNDED'  && p.status !== 'REFUNDED' && p.status !== 'PARTIALLY_REFUNDED') return false;
      if (methodFilter !== 'all' && p.method !== methodFilter) return false;
      return true;
    });
    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((p) =>
        [
          p.order?.orderNumber ?? '',
          p.order?.customerName ?? '',
          p.transactionId ?? '',
          p.provider ?? '',
        ].join(' ').toLowerCase().includes(q),
      );
    }
    return [...r].sort((a, b) => Date.parse(b.createdAt ?? '0') - Date.parse(a.createdAt ?? '0'));
  }, [payments, activeView, methodFilter, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, Payment[]>();
    for (const p of filtered) {
      const key = p.createdAt ? new Date(p.createdAt).toDateString() : '—';
      const arr = map.get(key) ?? [];
      arr.push(p);
      map.set(key, arr);
    }
    return [...map.entries()].map(([dayKey, items]) => ({ dayKey, items }));
  }, [filtered]);

  const hasFilters = search.trim() !== '' || methodFilter !== 'all';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="mb-5">
        <h1 className="text-[22px] font-bold tracking-tight text-foreground">Transactions</h1>
        <p className="mt-1 text-[13px] text-muted-foreground max-w-md leading-relaxed">
          Every payment taken across your orders — cash, card, and online. Click a row to verify or issue a refund.
        </p>
      </header>

      {/* Summary cards */}
      {payments.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <SummaryCard
            icon={TrendingUp}
            label="Total received"
            value={formatCurrency(summary.received)}
            tone="growth"
            sub={
              Object.entries(summary.byMethod).length > 0
                ? Object.entries(summary.byMethod)
                    .map(([m, v]) => `${METHOD_META[m as Method]?.label ?? m} ${formatCurrency(v ?? 0)}`)
                    .join(' · ')
                : undefined
            }
          />
          <SummaryCard
            icon={Clock}
            label="Pending"
            value={formatCurrency(summary.pending)}
            tone="neutral"
          />
          <SummaryCard
            icon={RotateCcw}
            label="Refunded"
            value={formatCurrency(summary.refunded)}
            tone="neutral"
          />
        </div>
      )}

      {/* Pivot tabs */}
      <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5">
        {PIVOTS.map((v) => {
          const isActive = activeView === v.id;
          return (
            <button
              key={v.id}
              onClick={() => setActiveView(v.id)}
              className={cn(
                'inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-hover',
              )}
            >
              {v.label}
              <span className={cn('text-[10.5px] font-bold tabular-nums', isActive ? 'text-primary-foreground/70' : 'text-muted-foreground/50')}>
                {counts[v.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <div className="relative flex-1 min-w-50">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer name, transaction ID…"
            className="h-9 w-full rounded-full border border-border bg-card pl-9 pr-9 text-[13px] placeholder:text-muted-foreground outline-none transition-colors focus:border-foreground/30"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X size={13} />
            </button>
          )}
        </div>
        <MethodDropdown value={methodFilter} onChange={setMethodFilter} />
      </div>

      {hasFilters && (
        <div className="flex items-center justify-between mt-3 mb-2 text-[11px] text-muted-foreground">
          <span className="tabular-nums">{filtered.length} transaction{filtered.length !== 1 ? 's' : ''}</span>
          <button
            onClick={() => { setSearch(''); setMethodFilter('all'); }}
            className="font-semibold hover:text-foreground transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="mt-6">
        {paymentsQ.isLoading ? (
          <LedgerSkeleton />
        ) : grouped.length === 0 ? (
          <EmptyState hasAny={payments.length > 0} />
        ) : (
          <div className="space-y-8">
            {grouped.map((g) => (
              <DayGroup
                key={g.dayKey}
                dayKey={g.dayKey}
                items={g.items}
                onOpen={(id) => id && router.push(`/dashboard/payments/${id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Summary card ────────────────────────────────────────────────────────────────

function SummaryCard({ icon: Icon, label, value, tone, sub }: {
  icon: any; label: string; value: string; tone: 'growth' | 'neutral'; sub?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-1.5 mb-2">
        <Icon size={12} strokeWidth={2} className={tone === 'growth' ? 'text-growth' : 'text-muted-foreground'} />
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      </div>
      <p className="font-display text-[24px] font-extrabold tabular-nums tracking-tight leading-none text-foreground">
        {value}
      </p>
      {sub && (
        <p className="mt-1.5 text-[10.5px] text-muted-foreground tabular-nums">{sub}</p>
      )}
    </div>
  );
}

// ── Day group ────────────────────────────────────────────────────────────────────

function DayGroup({ dayKey, items, onOpen }: {
  dayKey: string; items: Payment[]; onOpen: (id?: string) => void;
}) {
  const dayTotal = items
    .filter((p) => p.status === 'COMPLETED')
    .reduce((s, p) => s + Number(p.amount ?? 0), 0);

  const cashTotal = items
    .filter((p) => p.status === 'COMPLETED' && p.method === 'CASH')
    .reduce((s, p) => s + Number(p.amount ?? 0), 0);
  const cardTotal = items
    .filter((p) => p.status === 'COMPLETED' && p.method === 'CARD')
    .reduce((s, p) => s + Number(p.amount ?? 0), 0);

  const breakdown = [
    cashTotal > 0 ? `Cash ${formatCurrency(cashTotal)}` : null,
    cardTotal > 0 ? `Card ${formatCurrency(cardTotal)}` : null,
  ].filter(Boolean).join(' · ');

  return (
    <section>
      <header className="flex items-baseline gap-3 mb-3">
        <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.22em] text-foreground">
          {formatDayLabel(dayKey)}
        </h2>
        <span className="text-[10.5px] font-bold tabular-nums text-muted-foreground">
          {items.length} · {formatCurrency(dayTotal)}
          {breakdown ? ` (${breakdown})` : ''}
        </span>
        <span className="flex-1 h-px bg-border" />
      </header>

      <div className="overflow-hidden rounded-xl border border-border">
        {items.map((p, i) => {
          const method  = (p.method  ?? 'CASH')    as Method;
          const status  = (p.status  ?? 'PENDING') as Status;
          const mMeta   = METHOD_META[method]  ?? METHOD_META.CASH;
          const sMeta   = STATUS_META[status]  ?? STATUS_META.PENDING;
          const MethodIcon = mMeta.icon;
          const isRefundish = status === 'REFUNDED' || status === 'PARTIALLY_REFUNDED';

          const orderType = p.order?.type;
          const typeMeta  = orderType ? ORDER_TYPE_META[orderType] : null;
          const TypeIcon  = typeMeta?.icon;
          const isPos     = p.order?.source === 'POS';
          const customerName = p.order?.customerName;

          return (
            <button
              key={p.id ?? i}
              onClick={() => onOpen(p.id)}
              className={cn(
                'group flex items-center gap-3 w-full px-4 py-3.5 text-left hover:bg-hover transition-colors',
                i < items.length - 1 && 'border-b border-border',
              )}
            >
              {/* Method icon */}
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary border border-border text-muted-foreground shrink-0">
                <MethodIcon size={13} strokeWidth={2} />
              </div>

              {/* Main info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[12.5px] font-semibold text-foreground">
                    {p.order?.orderNumber
                      ? `Order ${p.order.orderNumber}`
                      : p.orderId ? `Order …${p.orderId.slice(-6)}` : 'Payment'}
                  </p>
                  {/* Source badge */}
                  {isPos && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-1.5 py-0.5 text-[9.5px] font-bold text-muted-foreground">
                      <Tablet size={8} /> POS
                    </span>
                  )}
                  {!isPos && p.order?.source === 'ONLINE' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-1.5 py-0.5 text-[9.5px] font-bold text-muted-foreground">
                      <Wifi size={8} /> Online
                    </span>
                  )}
                  {/* Order type badge */}
                  {typeMeta && TypeIcon && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-1.5 py-0.5 text-[9.5px] font-semibold text-muted-foreground">
                      <TypeIcon size={8} /> {typeMeta.label}
                    </span>
                  )}
                </div>
                <p className="text-[10.5px] text-muted-foreground mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span>{mMeta.label}</span>
                  {customerName && <><span className="text-border">·</span><span className="text-foreground/70">{customerName}</span></>}
                  <span className="text-border">·</span>
                  <span className="tabular-nums">{formatTime(p.createdAt)}</span>
                  {p.transactionId && <><span className="text-border">·</span><span className="font-mono text-[9.5px] text-muted-foreground/60">{p.transactionId}</span></>}
                </p>
              </div>

              {/* Status chip */}
              <span className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider shrink-0',
                sMeta.chipCls,
              )}>
                <span className={cn('h-1.5 w-1.5 rounded-full', sMeta.dotCls)} />
                {sMeta.label}
              </span>

              {/* Amount */}
              <p className={cn(
                'text-[14px] font-bold tabular-nums shrink-0 w-24 text-right',
                isRefundish ? 'text-muted-foreground line-through' : 'text-foreground',
              )}>
                {formatCurrency(Number(p.amount ?? 0))}
              </p>

              <ChevronRight size={12} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ── Method dropdown ─────────────────────────────────────────────────────────────

function MethodDropdown({ value, onChange }: {
  value: Method | 'all'; onChange: (v: Method | 'all') => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12px] font-semibold transition-colors',
          value !== 'all'
            ? 'border-foreground/30 text-foreground'
            : 'border-border text-muted-foreground hover:text-foreground hover:bg-hover',
        )}
      >
        <span className="truncate max-w-28">
          {value === 'all' ? 'All methods' : METHOD_META[value].label}
        </span>
        <ChevronDown size={11} className="text-muted-foreground" />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-20 mt-2 min-w-44 rounded-xl border border-border bg-card p-1 shadow-lg"
          onClick={() => setOpen(false)}
        >
          <DItem active={value === 'all'} onSelect={() => onChange('all')}>All methods</DItem>
          <div className="my-1 h-px bg-border" />
          {(['CASH', 'CARD', 'BANK_TRANSFER', 'ONLINE'] as Method[]).map((m) => {
            const Icon = METHOD_META[m].icon;
            return (
              <DItem key={m} active={value === m} onSelect={() => onChange(m)}>
                <span className="inline-flex items-center gap-2">
                  <Icon size={12} className="text-muted-foreground" />
                  {METHOD_META[m].label}
                </span>
              </DItem>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DItem({ active, onSelect, children }: { active: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        'flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors',
        active ? 'bg-secondary text-foreground font-semibold' : 'text-muted-foreground hover:bg-hover hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

// ── Empty + skeleton ────────────────────────────────────────────────────────────

function EmptyState({ hasAny }: { hasAny: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border bg-card mb-4">
        <CreditCard size={18} className="text-muted-foreground" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-foreground tracking-tight">
        {hasAny ? 'No matching transactions' : 'No transactions yet'}
      </p>
      <p className="mt-1.5 text-[12.5px] text-muted-foreground max-w-sm mx-auto">
        {hasAny
          ? 'Try a different filter or clear your search.'
          : 'Transactions appear here automatically once orders are paid — via POS or online checkout.'}
      </p>
    </div>
  );
}

function LedgerSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      {Array.from({ length: 2 }).map((_, s) => (
        <div key={s}>
          <div className="flex items-baseline gap-3 mb-3">
            <div className="h-3 w-16 rounded bg-secondary" />
            <div className="flex-1 h-px bg-border" />
          </div>
          <div className="rounded-xl border border-border overflow-hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={cn('flex items-center gap-3 px-4 py-3.5', i < 3 && 'border-b border-border')}>
                <div className="h-9 w-9 rounded-lg bg-secondary shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 rounded bg-secondary" />
                  <div className="h-2.5 w-1/4 rounded bg-secondary" />
                </div>
                <div className="h-5 w-20 rounded-full bg-secondary" />
                <div className="h-4 w-16 rounded bg-secondary" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function formatDayLabel(dayKey: string): string {
  if (dayKey === '—') return '—';
  const d = new Date(dayKey);
  if (isNaN(d.getTime())) return dayKey;
  const today     = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const same = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const str = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  if (same(d, today))     return `Today · ${str}`;
  if (same(d, yesterday)) return `Yesterday · ${str}`;
  return str;
}

function formatTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
