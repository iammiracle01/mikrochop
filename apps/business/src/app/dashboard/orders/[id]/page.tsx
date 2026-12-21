// orders/[id]/page.tsx — editorial order detail
'use client';

import { useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Loader2, AlertTriangle, ArrowRight, XCircle, Receipt,
  User, Phone, Mail, MapPin, StickyNote, Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import {
  useOrder, useCancelOrder, useUpdateOrderStatus, useGenerateReceipt,
} from '@/lib/hooks/use-dashboard';
import { useOrderRealtime } from '@/lib/hooks/use-order-realtime';
import { StatusBadge } from '../_components/status-badge';
import { STATUS_CONFIG, NEXT_STATUS, NEXT_LABEL, TERMINAL_STATUSES, TYPE_CONFIG } from '../_lib/constants';
import { normalizeStatus, customerName } from '../_lib/helpers';
import type { OrderListItem, OrderStatus, OrderType } from '../_lib/types';

// Linear fulfilment flow + the timestamp that marks each step done.
const FLOW: { status: OrderStatus; at: keyof OrderListItem }[] = [
  { status: 'PENDING',   at: 'createdAt'   },
  { status: 'CONFIRMED', at: 'confirmedAt' },
  { status: 'PREPARING', at: 'preparingAt' },
  { status: 'READY',     at: 'readyAt'     },
  { status: 'COMPLETED', at: 'completedAt' },
];

export default function OrderDetailPage() {
  const router  = useRouter();
  const params  = useParams();
  const orderId = String(params?.id ?? '');

  const { data: order, isLoading, error, refetch } = useOrder(orderId) as {
    data: OrderListItem | undefined; isLoading: boolean; error: unknown; refetch: () => void;
  };
  const updateStatus    = useUpdateOrderStatus();
  const cancelOrder     = useCancelOrder();
  const generateReceipt = useGenerateReceipt();

  // Refetch this order whenever a status event arrives for it from the KDS.
  useOrderRealtime((e) => { if (e.orderId === orderId) refetch(); });

  const advance = useCallback(() => {
    if (!order) return;
    const cur = normalizeStatus(order.status);
    const next = cur ? NEXT_STATUS[cur] : undefined;
    if (next) updateStatus.mutate({ orderId: order.id, status: next });
  }, [order, updateStatus]);

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-7">
        <div className="flex flex-col items-center justify-center py-32 gap-3">
          <Loader2 size={22} className="animate-spin text-text-tertiary" />
          <p className="text-[12px] text-text-disabled">Loading order…</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-7 space-y-4">
        <BackLink onClick={() => router.push('/dashboard/orders')} />
        <div className="rounded-2xl border border-border-subtle bg-card px-6 py-12 text-center">
          <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-critical/10 text-critical mb-4">
            <AlertTriangle size={20} />
          </div>
          <p className="font-display text-[17px] font-extrabold text-text-primary">Order not found</p>
          <p className="text-[12.5px] text-text-tertiary mt-1.5">It may have been deleted, or the link is wrong.</p>
          <button onClick={() => refetch()} className="mt-5 inline-flex h-9 items-center rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover transition-colors">Try again</button>
        </div>
      </div>
    );
  }

  const st = normalizeStatus(order.status) ?? 'PENDING';
  const cfg = TYPE_CONFIG[order.type as OrderType];
  const TypeIcon = cfg?.icon;
  const isTerminal = TERMINAL_STATUSES.includes(st);
  const nextLabel = NEXT_LABEL[st];
  const cancelled = st === 'CANCELLED';
  const billable = st === 'COMPLETED';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <BackLink onClick={() => router.push('/dashboard/orders')} />

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap mt-3 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-extrabold text-text-primary tracking-tight">{order.orderNumber}</h1>
            <StatusBadge status={st} size="md" />
          </div>
          <div className="flex items-center gap-2 mt-1.5 text-[11.5px] text-text-tertiary">
            {TypeIcon && <><TypeIcon size={12} className="text-text-disabled" /><span>{cfg?.label}</span><span className="text-border-default">·</span></>}
            <span className="capitalize">{order.source?.toLowerCase() ?? 'pos'}</span>
            <span className="text-border-default">·</span>
            <span>{new Date(order.createdAt).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {billable && (
            <button
              type="button"
              onClick={() => generateReceipt.mutate(order.id, { onSuccess: (inv: any) => inv?.id && router.push(`/dashboard/receipts/${inv.id}`) })}
              disabled={generateReceipt.isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
            >
              {generateReceipt.isPending ? <Loader2 size={13} className="animate-spin" /> : <Receipt size={13} />}
              Receipt
            </button>
          )}
          {!isTerminal && nextLabel && (
            <button
              type="button"
              onClick={advance}
              disabled={updateStatus.isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors disabled:opacity-50"
            >
              {updateStatus.isPending ? <Loader2 size={13} className="animate-spin" /> : <ArrowRight size={13} strokeWidth={2.5} />}
              {nextLabel}
            </button>
          )}
        </div>
      </div>

      {/* Timeline */}
      {!cancelled ? (
        <div className="rounded-xl border border-border-subtle bg-card px-5 py-4 mb-6">
          <Timeline order={order} current={st} />
        </div>
      ) : (
        <div className="rounded-xl border border-critical/20 bg-critical/5 px-5 py-3.5 mb-6 flex items-start gap-3">
          <XCircle size={16} className="text-critical mt-0.5 shrink-0" />
          <div>
            <p className="text-[12.5px] font-semibold text-critical">Order cancelled</p>
            {order.cancelReason && <p className="text-[11.5px] text-text-tertiary mt-0.5">{order.cancelReason}</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: items + customer */}
        <div className="lg:col-span-2 space-y-5">
          <Card title="Items">
            <div className="divide-y divide-border-subtle">
              {order.items?.map((it) => (
                <div key={it.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="mt-0.5 inline-flex h-5 min-w-5 px-1 items-center justify-center rounded-md bg-sunken text-[11px] font-bold text-text-secondary tabular-nums">{it.quantity}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-text-primary">{it.productName}{it.variantName && <span className="text-text-tertiary"> · {it.variantName}</span>}</p>
                    {it.notes && <p className="text-[11px] text-text-disabled mt-0.5 italic">{it.notes}</p>}
                  </div>
                  <p className="text-[13px] font-semibold text-text-primary tabular-nums shrink-0">{formatCurrency(Number(it.subtotal) || 0)}</p>
                </div>
              ))}
              {(!order.items || order.items.length === 0) && (
                <p className="text-[12px] text-text-disabled py-2">No items.</p>
              )}
            </div>
          </Card>

          <Card title="Customer">
            <div className="space-y-2.5">
              <Line icon={User} value={customerName(order)} strong />
              <Line icon={Phone} value={order.customerPhone ?? order.customer?.phone ?? '—'} />
              <Line icon={Mail} value={order.customerEmail ?? order.customer?.email ?? '—'} />
              {order.table?.name && <Line icon={MapPin} value={`Table ${order.table.name}${order.guestCount ? ` · ${order.guestCount} guests` : ''}`} />}
              {order.customerNotes && <Line icon={StickyNote} value={order.customerNotes} />}
            </div>
          </Card>
        </div>

        {/* Right: summary + payment */}
        <div className="space-y-5">
          <Card title="Summary">
            <dl className="space-y-2 text-[12.5px]">
              <Row label="Subtotal" value={formatCurrency(num(order.subtotal))} />
              {num(order.discount) > 0 && <Row label="Discount" value={`−${formatCurrency(num(order.discount))}`} />}
              {num(order.tax) > 0 && <Row label="Tax" value={formatCurrency(num(order.tax))} />}
              {num(order.tip) > 0 && <Row label="Tip" value={formatCurrency(num(order.tip))} />}
              <div className="pt-2 mt-1 border-t border-border-subtle flex items-center justify-between">
                <dt className="text-[12px] font-bold uppercase tracking-wider text-text-tertiary">Total</dt>
                <dd className="font-display text-[18px] font-extrabold text-text-primary tabular-nums">{formatCurrency(num(order.total))}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Payment">
            <PaymentBlock order={order} />
          </Card>

          {!isTerminal && (
            <button
              type="button"
              onClick={() => { if (confirm('Cancel this order?')) cancelOrder.mutate({ orderId: order.id }); }}
              disabled={cancelOrder.isPending}
              className="inline-flex w-full h-9 items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-card text-[12px] font-semibold text-text-tertiary hover:text-critical hover:border-critical/30 transition-colors disabled:opacity-50"
            >
              {cancelOrder.isPending ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
              Cancel order
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── bits ──────────────────────────────────────────────────────────────────

function num(v: unknown): number { return Number(v) || 0; }

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-tertiary hover:text-text-primary transition-colors">
      <ArrowLeft size={14} /> Orders
    </button>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border-subtle bg-card p-4">
      <h2 className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-text-tertiary mb-3">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-text-tertiary">{label}</dt>
      <dd className="text-text-secondary tabular-nums">{value}</dd>
    </div>
  );
}

function Line({ icon: Icon, value, strong }: { icon: any; value: string; strong?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <Icon size={13} className="text-text-disabled mt-0.5 shrink-0" />
      <span className={cn('text-[12.5px]', strong ? 'font-semibold text-text-primary' : 'text-text-secondary')}>{value}</span>
    </div>
  );
}

function Timeline({ order, current }: { order: OrderListItem; current: OrderStatus }) {
  const curIdx = FLOW.findIndex((f) => f.status === current);
  return (
    <ol className="flex items-center">
      {FLOW.map((step, i) => {
        const cfg = STATUS_CONFIG[step.status];
        const done = i < curIdx;
        const active = i === curIdx;
        const ts = order[step.at] as string | null;
        return (
          <li key={step.status} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <span className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full border text-[10px]',
                done && 'bg-growth border-growth text-growth-foreground',
                active && 'bg-primary border-primary text-primary-foreground',
                !done && !active && 'bg-card border-border-default text-text-disabled',
              )}>
                {done ? <Check size={12} strokeWidth={3} /> : <cfg.icon size={11} />}
              </span>
              <span className={cn('text-[9.5px] font-semibold uppercase tracking-wider', active ? 'text-text-primary' : 'text-text-disabled')}>{cfg.label}</span>
              {ts && (active || done) && (
                <span className="text-[9px] text-text-disabled tabular-nums">{new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
              )}
            </div>
            {i < FLOW.length - 1 && <span className={cn('h-px flex-1 mx-1 mb-5', i < curIdx ? 'bg-growth' : 'bg-border-subtle')} />}
          </li>
        );
      })}
    </ol>
  );
}

function PaymentBlock({ order }: { order: OrderListItem }) {
  const payments = order.payments ?? [];
  const paid = payments.filter((p) => ['COMPLETED', 'PAID'].includes(p.status)).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const total = num(order.total);
  const settled = paid >= total && total > 0;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] text-text-tertiary">Status</span>
        <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider', settled ? 'text-growth' : 'text-text-secondary')}>
          <span className={cn('h-1.5 w-1.5 rounded-full', settled ? 'bg-growth' : paid > 0 ? 'bg-text-secondary' : 'bg-text-disabled')} />
          {settled ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid'}
        </span>
      </div>
      {payments.length > 0 ? (
        <div className="divide-y divide-border-subtle">
          {payments.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-1.5 first:pt-0 last:pb-0 text-[12px]">
              <span className="text-text-secondary capitalize">{p.method?.toLowerCase().replace(/_/g, ' ')}</span>
              <span className="text-text-primary tabular-nums font-medium">{formatCurrency(Number(p.amount) || 0)}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11.5px] text-text-disabled">No payments recorded.</p>
      )}
    </div>
  );
}
