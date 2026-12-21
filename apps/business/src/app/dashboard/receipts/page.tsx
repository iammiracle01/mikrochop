// receipts/page.tsx — receipts list
'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Receipt, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency, formatDate } from '@/lib/utils/format';
import { useReceipts } from '@/lib/hooks/use-dashboard';
import { asArray } from '../_components/resource-page';

interface Receipt {
  id?: string;
  receiptNumber?: string | null;
  status?: string | null;
  total?: number | string | null;
  customerName?: string | null;
  customer?: { fullName?: string | null } | null;
  order?: { orderNumber?: string | null } | null;
  issuedAt?: string | null;
  createdAt?: string | null;
}

// Editorial tones — neutral graphite, growth for paid, critical for cancelled.
const STATUS_META: Record<string, { label: string; tone: 'neutral' | 'growth' | 'critical'; dot: string }> = {
  DRAFT:     { label: 'Draft',     tone: 'neutral',  dot: 'bg-text-disabled'  },
  ISSUED:    { label: 'Issued',    tone: 'neutral',  dot: 'bg-text-secondary' },
  PAID:      { label: 'Paid',      tone: 'growth',   dot: 'bg-growth'         },
  CANCELLED: { label: 'Cancelled', tone: 'critical', dot: 'bg-critical'       },
  REFUNDED:  { label: 'Refunded',  tone: 'neutral',  dot: 'bg-text-tertiary'  },
};
const TONE_TEXT = { neutral: 'text-text-secondary', growth: 'text-growth', critical: 'text-critical' };

const STATUS_TABS = ['all', 'ISSUED', 'PAID', 'DRAFT', 'CANCELLED', 'REFUNDED'] as const;

export default function ReceiptsPage() {
  const router = useRouter();
  const receiptsQuery = useReceipts({ limit: 100 });
  const all = asArray<Receipt>(receiptsQuery.data);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('all');

  const totalValue   = all.reduce((s, i) => s + amount(i), 0);
  const paidCount    = all.filter((i) => up(i.status) === 'PAID').length;
  const outstanding  = all.filter((i) => ['ISSUED', 'DRAFT'].includes(up(i.status))).reduce((s, i) => s + amount(i), 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((i) => {
      if (status !== 'all' && up(i.status) !== status) return false;
      if (!q) return true;
      return [i.receiptNumber, i.order?.orderNumber, custName(i)].join(' ').toLowerCase().includes(q);
    });
  }, [all, search, status]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="mb-5">
        <h1 className="text-[22px] font-black tracking-tight text-foreground">Receipts</h1>
        <p className="mt-1 text-[13px] text-muted-foreground max-w-md leading-relaxed">
          Auto-generated when an order is marked completed in the kitchen.
        </p>
      </header>

      {all.length > 0 && (
        <div className="rounded-xl border border-border-subtle bg-card mb-5 px-4 py-3 flex items-center gap-5 flex-wrap text-[12px]">
          <Stat label="Receipts" value={String(all.length)} />
          <span className="h-8 w-px bg-border-subtle" />
          <Stat label="Total value" value={formatCurrency(totalValue)} />
          <span className="h-8 w-px bg-border-subtle" />
          <Stat label="Paid" value={String(paidCount)} />
          <span className="h-8 w-px bg-border-subtle" />
          <Stat label="Outstanding" value={formatCurrency(outstanding)} />
        </div>
      )}

      {/* Status pivot */}
      <div className="flex items-center gap-1 overflow-x-auto thin-scrollbar -mx-1 px-1 mb-4 pb-0.5">
        {STATUS_TABS.map((t) => {
          const active = status === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setStatus(t)}
              className={cn(
                'inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors shrink-0',
                active ? 'bg-primary text-primary-foreground' : 'text-text-tertiary hover:text-text-primary hover:bg-hover',
              )}
            >
              {t !== 'all' && <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-background/70' : STATUS_META[t]?.dot)} />}
              {t === 'all' ? 'All' : STATUS_META[t]?.label ?? t}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative mb-4 max-w-md">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search receipt #, order #, customer…"
          className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
        />
        {search && (
          <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary"><X size={13} /></button>
        )}
      </div>

      {receiptsQuery.error && (
        <div className="flex items-center gap-3 rounded-xl border border-critical/25 bg-critical/5 px-4 py-3 mb-4">
          <AlertTriangle size={15} className="text-critical shrink-0" />
          <p className="text-[12px] text-critical font-medium flex-1">Couldn't load receipts.</p>
          <button onClick={() => receiptsQuery.refetch()} className="text-[12px] font-bold text-critical hover:underline">Retry</button>
        </div>
      )}

      {receiptsQuery.isLoading ? (
        <TableSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState hasAny={all.length > 0} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-subtle">
          <div className="hidden md:grid grid-cols-[1.2fr_1fr_1.4fr_1fr_1fr] gap-3 px-4 py-2.5 bg-sunken border-b border-border-subtle text-[10px] font-bold uppercase tracking-[0.14em] text-text-disabled">
            <span>Receipt</span><span>Order</span><span>Customer</span><span className="text-right">Amount</span><span className="text-right">Status</span>
          </div>
          {filtered.map((inv, i) => {
            const meta = STATUS_META[up(inv.status)] ?? STATUS_META.ISSUED;
            return (
              <div
                key={inv.id ?? i}
                onClick={() => inv.id && router.push(`/dashboard/receipts/${inv.id}`)}
                className={cn('grid grid-cols-2 md:grid-cols-[1.2fr_1fr_1.4fr_1fr_1fr] gap-x-3 gap-y-1 px-4 py-3 cursor-pointer transition-colors hover:bg-hover', i < filtered.length - 1 && 'border-b border-border-subtle')}
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-text-primary truncate">{inv.receiptNumber ?? 'Draft'}</p>
                  <p className="text-[10.5px] text-text-disabled">{formatDate(inv.issuedAt ?? inv.createdAt ?? new Date())}</p>
                </div>
                <div className="text-[12px] text-text-secondary truncate self-center">{inv.order?.orderNumber ?? '—'}</div>
                <div className="text-[12.5px] text-text-primary truncate self-center">{custName(inv)}</div>
                <div className="text-[13px] font-semibold text-text-primary tabular-nums md:text-right self-center">{formatCurrency(amount(inv))}</div>
                <div className="md:text-right self-center">
                  <span className={cn('inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-card px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider', TONE_TEXT[meta.tone])}>
                    <span className={cn('h-1 w-1 rounded-full', meta.dot)} />
                    {meta.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function up(s: string | null | undefined) { return String(s ?? 'ISSUED').toUpperCase(); }
function custName(i: Receipt) { return i.customerName ?? i.customer?.fullName ?? 'Guest'; }
function amount(i: Receipt) { return Number(i.total ?? 0) || 0; }

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">{label}</p>
      <p className="font-display text-[18px] font-extrabold leading-none tracking-tight tabular-nums text-text-primary mt-0.5">{value}</p>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className={cn('flex items-center gap-3 px-4 py-3.5', i < 5 && 'border-b border-border-subtle')}>
          <div className="h-3.5 w-24 rounded bg-sunken" /><div className="h-3.5 w-28 rounded bg-sunken" /><div className="ml-auto h-3.5 w-16 rounded bg-sunken" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ hasAny }: { hasAny: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Receipt size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">{hasAny ? 'No matching receipts' : 'No receipts yet'}</p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        {hasAny ? 'Try a different search or filter.' : 'Receipts are generated automatically when orders are completed in the kitchen.'}
      </p>
    </div>
  );
}
