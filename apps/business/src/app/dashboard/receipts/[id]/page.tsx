// receipts/[id]/page.tsx — Receipt detail
'use client';

import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Loader2, AlertTriangle, Printer, Mail,
  UtensilsCrossed, ShoppingBag, CreditCard, Banknote,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import { useReceipt } from '@/lib/hooks/use-dashboard';
import { useActiveTenant } from '@/lib/stores/auth-store';

interface ReceiptItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number | string;
  total: number | string;
}

interface Payment {
  method?: string | null;
  status?: string | null;
}

interface ReceiptData {
  id: string;
  receiptNumber?: string | null;
  status?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  subtotal?: number | string;
  tax?: number | string;
  discount?: number | string;
  total?: number | string;
  currency?: string | null;
  notes?: string | null;
  issuedAt?: string | null;
  paidAt?: string | null;
  createdAt?: string | null;
  items?: ReceiptItem[];
  order?: {
    id?: string;
    orderNumber?: string | null;
    type?: string | null;
    payments?: Payment[];
  } | null;
}

const num = (v: unknown) => Number(v) || 0;

const ORDER_TYPE = {
  DINE_IN:  { label: 'Dine-in',  Icon: UtensilsCrossed },
  TAKEAWAY: { label: 'Takeaway', Icon: ShoppingBag },
} as const;

const PAY_METHOD = {
  CASH: { label: 'Cash', Icon: Banknote },
  CARD: { label: 'Card', Icon: CreditCard },
} as const;

function getPaymentMethod(payments?: Payment[]): keyof typeof PAY_METHOD | null {
  const completed = payments?.find((p) => p.status === 'COMPLETED');
  const m = completed?.method?.toUpperCase();
  if (m === 'CASH' || m === 'CARD') return m;
  return null;
}

export default function ReceiptPage() {
  const router    = useRouter();
  const params    = useParams();
  const receiptId = String(params?.id ?? '');
  const tenant    = useActiveTenant();

  const { data, isLoading, error, refetch } = useReceipt(receiptId) as {
    data: ReceiptData | undefined; isLoading: boolean; error: unknown; refetch: () => void;
  };

  const handlePrint = (inv: ReceiptData, biz: string, typeLabel: string | null, payLabel: string | null) => {
    const receiptDate = inv.paidAt ?? inv.issuedAt ?? inv.createdAt ?? new Date().toISOString();
    const dateStr = new Date(receiptDate).toLocaleString('en-NG', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    const itemRows = (inv.items ?? []).map((it) => `
      <tr>
        <td style="padding:5px 0;font-size:12px;vertical-align:top">${it.description}</td>
        <td style="padding:5px 0;font-size:12px;text-align:center;color:#666;white-space:nowrap">${it.quantity}</td>
        <td style="padding:5px 0;font-size:12px;text-align:right;color:#666;white-space:nowrap">${formatCurrency(num(it.unitPrice))}</td>
        <td style="padding:5px 0;font-size:12px;text-align:right;font-weight:600;white-space:nowrap">${formatCurrency(num(it.total))}</td>
      </tr>`).join('');

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Receipt</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;background:#fff;color:#111;padding:0}
.wrap{max-width:360px;margin:0 auto;padding:32px 28px}
.center{text-align:center}
hr{border:none;border-top:1px dashed #ddd;margin:16px 0}
table{width:100%;border-collapse:collapse}
@media print{@page{size:A5 portrait;margin:10mm}}
</style></head><body><div class="wrap">
<div class="center">
  ${inv.order?.orderNumber
    ? `<div style="font-size:10px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#999">Order</div>
       <div style="font-size:44px;font-weight:900;letter-spacing:-2px;line-height:1;margin:4px 0">${inv.order.orderNumber}</div>
       ${typeLabel ? `<div style="display:inline-block;background:#f3f4f6;border-radius:999px;padding:3px 12px;font-size:11px;font-weight:600;color:#555;margin-top:6px">${typeLabel}</div>` : ''}`
    : ''}
  <div style="margin-top:${inv.order?.orderNumber ? '18px' : '0'};font-size:18px;font-weight:900;letter-spacing:-0.5px">${biz}</div>
  <div style="font-size:10px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#999;margin-top:3px">Receipt</div>
</div>

<hr>
<table style="font-size:12px">
  <tr><td style="color:#999;padding:2px 0">Receipt #</td><td style="text-align:right;font-weight:600">${inv.receiptNumber ?? '—'}</td></tr>
  <tr><td style="color:#999;padding:2px 0">Date</td><td style="text-align:right">${dateStr}</td></tr>
  ${inv.customerName ? `<tr><td style="color:#999;padding:2px 0">Customer</td><td style="text-align:right">${inv.customerName}</td></tr>` : ''}
  ${inv.customerEmail ? `<tr><td style="color:#999;padding:2px 0">Email</td><td style="text-align:right">${inv.customerEmail}</td></tr>` : ''}
</table>

<hr>
<table>
  <thead><tr style="border-bottom:1px solid #eee">
    <th style="text-align:left;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#999;padding-bottom:6px">Item</th>
    <th style="text-align:center;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#999;padding-bottom:6px">Qty</th>
    <th style="text-align:right;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#999;padding-bottom:6px">Price</th>
    <th style="text-align:right;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#999;padding-bottom:6px">Total</th>
  </tr></thead>
  <tbody>${itemRows}</tbody>
</table>

<hr>
${num(inv.subtotal) !== num(inv.total) ? `<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span style="color:#666">Subtotal</span><span>${formatCurrency(num(inv.subtotal))}</span></div>` : ''}
${num(inv.discount) > 0 ? `<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span style="color:#666">Discount</span><span>−${formatCurrency(num(inv.discount))}</span></div>` : ''}
${num(inv.tax) > 0 ? `<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span style="color:#666">Tax</span><span>${formatCurrency(num(inv.tax))}</span></div>` : ''}

<div style="display:flex;justify-content:space-between;align-items:center;background:#f5f5f5;border-radius:10px;padding:12px 14px;margin-top:10px">
  <span style="font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#999">Total</span>
  <span style="font-size:26px;font-weight:900;letter-spacing:-0.5px">${formatCurrency(num(inv.total))}</span>
</div>
${payLabel ? `<div style="display:flex;justify-content:space-between;font-size:12px;margin-top:10px;padding:0 2px"><span style="color:#999">Payment</span><span style="font-weight:600">${payLabel} · Paid ✓</span></div>` : ''}

<hr style="margin-top:20px">
<div class="center" style="font-size:12px;color:#666;margin-top:4px">
  Thank you for your order!<br>
  <span style="font-size:11px;color:#aaa;display:block;margin-top:3px">${biz} · ${new Date(receiptDate).getFullYear()}</span>
</div>
</div>
<script>window.onload=function(){window.print();}<\/script>
</body></html>`;

    const w = window.open('', '_blank', 'width=520,height=720');
    if (!w) return;
    w.document.write(html);
    w.document.close();
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={22} className="animate-spin text-muted-foreground" />
          <p className="text-[12px] text-muted-foreground">Loading receipt…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 px-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-critical/10 text-critical">
          <AlertTriangle size={20} />
        </div>
        <p className="text-[15px] font-bold text-foreground">Receipt not found</p>
        <div className="flex gap-2">
          <button
            onClick={() => router.push('/dashboard/receipts')}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-[12px] font-semibold text-muted-foreground hover:bg-hover transition-colors"
          >
            <ArrowLeft size={13} /> Back
          </button>
          <button
            onClick={() => refetch()}
            className="inline-flex h-9 items-center rounded-full border border-border bg-card px-4 text-[12px] font-semibold text-muted-foreground hover:bg-hover transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const payMethod   = getPaymentMethod(data.order?.payments);
  const PayIcon     = payMethod ? PAY_METHOD[payMethod]?.Icon : null;
  const payLabel    = payMethod ? PAY_METHOD[payMethod]?.label : null;
  const orderType   = data.order?.type as keyof typeof ORDER_TYPE | undefined;
  const TypeIcon    = orderType ? ORDER_TYPE[orderType]?.Icon : null;
  const typeLabel   = orderType ? ORDER_TYPE[orderType]?.label : null;
  const isPaid      = data.status === 'PAID' || data.status === 'ISSUED';
  const receiptDate = data.paidAt ?? data.issuedAt ?? data.createdAt ?? new Date().toISOString();
  const businessName = tenant?.name ?? 'Restaurant';

  const emailSubject = encodeURIComponent(`Receipt from ${businessName} — ${data.receiptNumber ?? 'Receipt'}`);
  const emailBody = encodeURIComponent(
    [
      `Hi ${data.customerName ?? 'there'},`,
      '',
      `Here is your receipt from ${businessName}.`,
      '',
      `Receipt No: ${data.receiptNumber ?? '—'}`,
      `Date: ${new Date(receiptDate).toLocaleString('en-NG', { dateStyle: 'long', timeStyle: 'short' })}`,
      data.order?.orderNumber ? `Order: ${data.order.orderNumber}` : '',
      '',
      '── Items ──────────────────────────',
      ...(data.items ?? []).map(
        (it) => `${it.quantity}× ${it.description.padEnd(28)} ${formatCurrency(num(it.total))}`,
      ),
      '────────────────────────────────────',
      num(data.discount) > 0 ? `Discount          −${formatCurrency(num(data.discount))}` : '',
      num(data.tax) > 0      ? `Tax                ${formatCurrency(num(data.tax))}` : '',
      `TOTAL              ${formatCurrency(num(data.total))}`,
      payLabel                ? `Payment            ${payLabel}` : '',
      '',
      `Thank you for visiting ${businessName}!`,
    ]
      .filter((l) => l !== undefined)
      .join('\n'),
  );

  const mailtoHref = `mailto:${data.customerEmail ?? ''}?subject=${emailSubject}&body=${emailBody}`;

  return (
    <div className="flex min-h-full bg-secondary/40">

      {/* ── Receipt card — centered ───────────────────────────────── */}
      <div className="flex-1 flex justify-center p-6">
        <div className="w-full max-w-[340px] rounded-2xl border border-border bg-card shadow-sm my-2">
          <div className="px-6 py-5">

            {/* Order number — top, compact */}
            {data.order?.orderNumber ? (
              <div className="mb-3 text-center">
                <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Order</p>
                <p className="text-[26px] font-black tracking-tight text-foreground leading-none mt-0.5">
                  {data.order.orderNumber}
                </p>
                {typeLabel && TypeIcon && (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5">
                    <TypeIcon size={10} className="text-muted-foreground" />
                    <span className="text-[10px] font-semibold text-muted-foreground">{typeLabel}</span>
                  </div>
                )}
              </div>
            ) : null}

            {/* Business header */}
            <div className={cn('text-center', data.order?.orderNumber ? 'mb-3' : 'mb-3 mt-1')}>
              {tenant?.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={tenant.logo} alt={businessName}
                  className="mx-auto mb-2 h-8 w-8 rounded-lg object-cover" />
              )}
              <p className="text-[15px] font-black tracking-tight text-foreground leading-none">{businessName}</p>
              <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.28em] text-muted-foreground">Receipt</p>
            </div>

            <Dash />

            {/* Meta rows */}
            <div className="my-3 space-y-1">
              <MetaRow label="Receipt #" value={data.receiptNumber ?? '—'} />
              <MetaRow
                label="Date"
                value={new Date(receiptDate).toLocaleString('en-NG', {
                  day: '2-digit', month: 'short', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              />
              {data.customerName  && <MetaRow label="Customer" value={data.customerName} />}
              {data.customerEmail && <MetaRow label="Email"    value={data.customerEmail} />}
            </div>

            <Dash />

            {/* Items */}
            <div className="my-3">
              {/* Column headers */}
              <div className="mb-1.5 grid grid-cols-[1fr_auto_auto_auto] gap-x-2 text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground/60">
                <span>Item</span>
                <span className="text-center w-6">Qty</span>
                <span className="text-right w-14">Price</span>
                <span className="text-right w-14">Total</span>
              </div>
              <div className="space-y-1 border-t border-border/40 pt-1.5">
                {(data.items ?? []).map((it, i) => (
                  <div key={it.id ?? i} className="grid grid-cols-[1fr_auto_auto_auto] gap-x-2 items-baseline">
                    <p className="text-[11.5px] font-medium text-foreground leading-snug truncate">{it.description}</p>
                    <span className="w-6 text-center text-[11px] text-muted-foreground tabular-nums">{it.quantity}</span>
                    <span className="w-14 text-right text-[11px] text-muted-foreground tabular-nums">{formatCurrency(num(it.unitPrice))}</span>
                    <span className="w-14 text-right text-[11.5px] font-semibold text-foreground tabular-nums">{formatCurrency(num(it.total))}</span>
                  </div>
                ))}
                {(!data.items || data.items.length === 0) && (
                  <p className="text-[11px] text-muted-foreground">No items.</p>
                )}
              </div>
            </div>

            <Dash />

            {/* Totals + grand total */}
            <div className="my-3 space-y-1">
              {num(data.subtotal) !== num(data.total) && (
                <TotalRow label="Subtotal" value={formatCurrency(num(data.subtotal))} />
              )}
              {num(data.discount) > 0 && (
                <TotalRow label="Discount" value={`−${formatCurrency(num(data.discount))}`} />
              )}
              {num(data.tax) > 0 && (
                <TotalRow label="Tax" value={formatCurrency(num(data.tax))} />
              )}
            </div>

            <div className="rounded-lg bg-secondary/70 px-3 py-2.5 flex items-center justify-between">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Total</span>
              <span className="text-[18px] font-black tabular-nums text-foreground tracking-tight">
                {formatCurrency(num(data.total))}
              </span>
            </div>

            {/* Payment */}
            {(payLabel || isPaid) && (
              <div className="mt-2 flex items-center justify-between px-0.5">
                <span className="text-[10px] text-muted-foreground">Payment</span>
                <div className="flex items-center gap-1">
                  {PayIcon && <PayIcon size={11} className="text-muted-foreground" />}
                  <span className="text-[11px] font-semibold text-foreground">{payLabel ?? 'Paid'}</span>
                  <CheckCircle2 size={11} className="text-growth" />
                </div>
              </div>
            )}

            <Dash className="mt-3" />

            {data.notes && (
              <p className="mt-2.5 text-[10.5px] text-muted-foreground italic text-center">{data.notes}</p>
            )}

            <div className="mt-3 text-center">
              <p className="text-[11.5px] font-semibold text-foreground">Thank you for your order!</p>
              <p className="mt-0.5 text-[9.5px] text-muted-foreground">
                {businessName} · {new Date(receiptDate).getFullYear()}
              </p>
            </div>

          </div>
        </div>
      </div>

      {/* ── Actions sidebar ──────────────────────────────────────── */}
      <aside className="w-48 shrink-0 border-l border-border bg-card p-4 flex flex-col gap-2.5">
        <button
          onClick={() => router.push('/dashboard/receipts')}
          className="flex items-center gap-1.5 text-[11.5px] font-semibold text-muted-foreground hover:text-foreground transition-colors mb-1"
        >
          <ArrowLeft size={12} /> Receipts
        </button>

        <div className="h-px bg-border" />

        <button
          onClick={() => handlePrint(data, businessName, typeLabel, payLabel)}
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary text-[11.5px] font-semibold text-foreground hover:bg-hover transition-colors"
        >
          <Printer size={12} /> Print / PDF
        </button>

        {data.customerEmail ? (
          <a
            href={mailtoHref}
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-[11.5px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Mail size={12} /> Email receipt
          </a>
        ) : (
          <div className="rounded-lg border border-border/50 bg-secondary/50 px-2.5 py-2 text-center">
            <p className="text-[10px] text-muted-foreground leading-snug">No email on file</p>
          </div>
        )}

        <div className="h-px bg-border" />

        <div className="space-y-1.5">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.15em] text-muted-foreground">Details</p>
          <p className="text-[11px] font-medium text-foreground">{data.receiptNumber ?? '—'}</p>
          <p className="text-[10px] text-muted-foreground">
            {new Date(receiptDate).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
          {payLabel && (
            <span className="inline-flex items-center gap-1 rounded-full bg-growth/10 px-2 py-0.5 text-[9.5px] font-semibold text-growth">
              <CheckCircle2 size={9} /> {payLabel} · Paid
            </span>
          )}
        </div>

        {data.order?.id && (
          <>
            <div className="h-px bg-border" />
            <button
              onClick={() => router.push(`/dashboard/orders/${data.order!.id}`)}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary text-[11.5px] font-semibold text-muted-foreground hover:bg-hover hover:text-foreground transition-colors"
            >
              View order
            </button>
          </>
        )}
      </aside>
    </div>
  );
}

function Dash({ className }: { className?: string }) {
  return (
    <div className={cn('border-t border-dashed border-border/60', className)} />
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="text-[11.5px] font-medium text-foreground tabular-nums">{value}</span>
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-1">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="text-[12px] text-foreground tabular-nums">{value}</span>
    </div>
  );
}
