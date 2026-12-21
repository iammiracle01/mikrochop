// app/dashboard/payments/[id]/page.tsx
"use client";

/**
 * Payment detail — read-only record + verify / refund actions.
 *
 * Payments aren't free-text editable (they're financial records). The only
 * mutations are: verify a pending payment, or refund a completed one. Both
 * live in the right rail.
 */

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertTriangle,
  RefreshCw,
  Loader2,
  CreditCard,
  Banknote,
  Landmark,
  Globe,
  CheckCircle2,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  usePayment,
  useVerifyPayment,
  useRefundPayment,
} from "@/lib/hooks/use-dashboard";

type Method = "CASH" | "CARD" | "BANK_TRANSFER" | "ONLINE";
type Status = "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";

const METHOD_META: Record<Method, { label: string; icon: any }> = {
  CASH:          { label: "Cash",            icon: Banknote },
  CARD:          { label: "Card",            icon: CreditCard },
  BANK_TRANSFER: { label: "Bank transfer",   icon: Landmark },
  ONLINE:        { label: "Online",          icon: Globe },
};

const STATUS_META: Record<Status, { label: string; description: string; dotCls: string; chipCls: string }> = {
  COMPLETED:          { label: "Completed",          description: "Funds received in full.",        dotCls: "bg-growth",         chipCls: "bg-growth/10 text-growth border-growth/15" },
  PENDING:            { label: "Pending",            description: "Awaiting confirmation.",          dotCls: "bg-text-secondary", chipCls: "bg-card text-text-secondary border-border-subtle" },
  FAILED:             { label: "Failed",             description: "Payment did not go through.",      dotCls: "bg-critical",       chipCls: "bg-critical/10 text-critical border-critical/15" },
  REFUNDED:           { label: "Refunded",           description: "Fully refunded to the customer.",  dotCls: "bg-text-disabled",  chipCls: "bg-sunken text-text-tertiary border-border-subtle" },
  PARTIALLY_REFUNDED: { label: "Partially refunded", description: "Some of the amount was refunded.", dotCls: "bg-text-disabled",  chipCls: "bg-sunken text-text-tertiary border-border-subtle" },
};

interface Payment {
  id?: string;
  orderId?: string | null;
  order?: { id?: string; orderNumber?: string; total?: number } | null;
  amount?: number | string;
  refundedAmount?: number | string;
  method?: Method | string;
  status?: Status | string;
  provider?: string | null;
  transactionId?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export default function PaymentDetailPage() {
  const router    = useRouter();
  const params    = useParams();
  const paymentId = String(params?.id ?? "");

  const { data: payment, isLoading, error, refetch } = usePayment(paymentId) as {
    data:      Payment | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const verifyPayment = useVerifyPayment();
  const refundPayment = useRefundPayment();

  const [refundOpen, setRefundOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
        <div className="h-3 w-32 rounded bg-sunken" />
        <div className="h-9 w-48 rounded bg-sunken" />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8">
          <div className="h-64 rounded-xl bg-sunken" />
          <div className="h-44 rounded-xl bg-sunken" />
        </div>
      </div>
    );
  }

  if (error || !payment || !payment.id) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Payment not found
        </p>
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <RefreshCw size={12} /> Try again
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard/payments")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const method = (payment.method ?? "CASH") as Method;
  const mMeta = METHOD_META[method] ?? METHOD_META.CASH;
  const MethodIcon = mMeta.icon;
  const status = (payment.status ?? "PENDING") as Status;
  const sMeta = STATUS_META[status] ?? STATUS_META.PENDING;

  const amount = Number(payment.amount ?? 0);
  const refunded = Number(payment.refundedAmount ?? 0);
  const net = amount - refunded;

  const canVerify = status === "PENDING";
  const canRefund = status === "COMPLETED" || status === "PARTIALLY_REFUNDED";

  const handleVerify = () => verifyPayment.mutate(paymentId);
  const handleRefund = (data: { amount?: number; reason?: string }) =>
    refundPayment.mutate(
      { paymentId, data: data as any },
      { onSuccess: () => setRefundOpen(false) },
    );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-16">
      <div className="flex items-center mb-7">
        <button
          type="button"
          onClick={() => router.push("/dashboard/payments")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All transactions
        </button>
      </div>

      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Finance · Transaction
        </p>
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="font-display text-[32px] sm:text-[40px] font-extrabold leading-none tracking-tight text-text-primary tabular-nums">
            {formatCurrency(amount)}
          </h1>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
              sMeta.chipCls,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", sMeta.dotCls)} />
            {sMeta.label}
          </span>
        </div>
        <p className="mt-2 text-[13px] text-text-secondary inline-flex items-center gap-1.5">
          <MethodIcon size={13} className="text-text-tertiary" />
          {mMeta.label}
          {payment.provider && <span className="text-text-disabled"> · {payment.provider}</span>}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0 space-y-8">
          {/* Transaction details */}
          <Section number="01" title="Transaction">
            <dl className="rounded-xl border border-border-subtle bg-card divide-y divide-border-subtle">
              <DetailRow label="Status" value={sMeta.label} sub={sMeta.description} />
              <DetailRow label="Method" value={mMeta.label} />
              {payment.provider && <DetailRow label="Provider" value={payment.provider} />}
              {payment.transactionId && (
                <DetailRow label="Transaction ID" value={payment.transactionId} mono />
              )}
              <DetailRow label="Gross amount" value={formatCurrency(amount)} />
              {refunded > 0 && (
                <DetailRow label="Refunded" value={`− ${formatCurrency(refunded)}`} tone="critical" />
              )}
              {refunded > 0 && (
                <DetailRow label="Net received" value={formatCurrency(net)} strong />
              )}
            </dl>
          </Section>

          {/* Linked order */}
          {(payment.order || payment.orderId) && (
            <Section number="02" title="Order">
              <button
                type="button"
                onClick={() => {
                  const oid = payment.order?.id ?? payment.orderId;
                  if (oid) router.push(`/dashboard/orders/${oid}`);
                }}
                className="group flex items-center gap-3 w-full rounded-xl border border-border-subtle bg-card px-4 py-3 text-left hover:bg-hover hover:border-text-primary/15 transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary shrink-0">
                  <ShoppingBag size={15} strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-text-primary truncate">
                    {payment.order?.orderNumber
                      ? `Order ${payment.order.orderNumber}`
                      : `Order ${(payment.orderId ?? "").slice(-6)}`}
                  </p>
                  {payment.order?.total != null && (
                    <p className="text-[11px] text-text-tertiary mt-0.5 tabular-nums">
                      Order total {formatCurrency(Number(payment.order.total))}
                    </p>
                  )}
                </div>
                <span className="text-[11.5px] font-semibold text-text-tertiary group-hover:text-text-primary transition-colors">
                  View order →
                </span>
              </button>
            </Section>
          )}

          {/* Audit */}
          <Section number="—" title="Audit">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Created" value={formatDateLong(payment.createdAt)} />
              <AuditRow label="Last update" value={formatDateLong(payment.updatedAt)} />
            </dl>
          </Section>
        </div>

        {/* Right rail — actions */}
        <aside className="lg:sticky lg:top-20 space-y-5">
          <MetaBlock title="Actions">
            {!canVerify && !canRefund ? (
              <p className="text-[12px] text-text-disabled italic">
                No actions available for a {sMeta.label.toLowerCase()} payment.
              </p>
            ) : (
              <div className="space-y-2">
                {canVerify && (
                  <button
                    type="button"
                    onClick={handleVerify}
                    disabled={verifyPayment.isPending}
                    className="w-full inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-growth px-4 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors disabled:opacity-50"
                  >
                    {verifyPayment.isPending ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={13} strokeWidth={2.25} />
                    )}
                    Mark verified
                  </button>
                )}
                {canRefund && (
                  <button
                    type="button"
                    onClick={() => setRefundOpen(true)}
                    className="w-full inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12.5px] font-semibold text-text-secondary hover:text-critical hover:border-critical/30 transition-colors"
                  >
                    <RotateCcw size={13} strokeWidth={2.25} />
                    Issue refund
                  </button>
                )}
              </div>
            )}
          </MetaBlock>

          <MetaBlock title="Amounts">
            <dl className="space-y-2 text-[12px]">
              <SpecLine label="Gross" value={formatCurrency(amount)} />
              {refunded > 0 && (
                <SpecLine label="Refunded" value={formatCurrency(refunded)} />
              )}
              <SpecLine label="Net" value={formatCurrency(net)} strong />
            </dl>
          </MetaBlock>
        </aside>
      </div>

      {refundOpen && (
        <RefundDialog
          maxAmount={net}
          isSaving={refundPayment.isPending}
          onCancel={() => setRefundOpen(false)}
          onConfirm={handleRefund}
        />
      )}
    </div>
  );
}

// ─── Primitives ──────────────────────────────────────────────────────────

function Section({
  number, title, children,
}: { number: string; title: string; children: React.ReactNode }) {
  return (
    <section>
      <header className="flex items-baseline gap-4 mb-4">
        <span className="font-display text-[24px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
          {number}
        </span>
        <h2 className="font-display text-[16px] font-extrabold leading-tight tracking-tight text-text-primary">
          {title}
        </h2>
      </header>
      {children}
    </section>
  );
}

function DetailRow({
  label, value, sub, mono, strong, tone,
}: {
  label: string; value: string; sub?: string; mono?: boolean; strong?: boolean; tone?: "critical";
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
          {label}
        </p>
        {sub && <p className="text-[10.5px] text-text-disabled mt-0.5">{sub}</p>}
      </div>
      <p
        className={cn(
          "text-right shrink-0 tabular-nums",
          mono ? "font-mono text-[11.5px]" : "text-[13px]",
          strong ? "font-bold text-text-primary" : "font-semibold",
          tone === "critical" ? "text-critical" : "text-text-primary",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function MetaBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-3">{title}</h3>
      {children}
    </section>
  );
}

function SpecLine({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-text-tertiary">{label}</span>
      <span className={cn("tabular-nums", strong ? "font-bold text-text-primary" : "text-text-primary")}>
        {value}
      </span>
    </div>
  );
}

function AuditRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-text-tertiary">{label}</dt>
      <dd className="text-text-primary tabular-nums">{value}</dd>
    </div>
  );
}

function RefundDialog({
  maxAmount,
  isSaving,
  onCancel,
  onConfirm,
}: {
  maxAmount: number;
  isSaving:  boolean;
  onCancel:  () => void;
  onConfirm: (data: { amount?: number; reason?: string }) => void;
}) {
  const [full, setFull]     = useState(true);
  const [amount, setAmount] = useState(String(maxAmount));
  const [reason, setReason] = useState("");

  const partialAmount = parseFloat(amount || "0");
  const canSave = full || (partialAmount > 0 && partialAmount <= maxAmount);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-card border border-border-subtle">
            <RotateCcw size={14} className="text-text-secondary" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">
            Issue a refund
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed mb-4">
          Refund up to{" "}
          <strong className="text-text-primary tabular-nums">{formatCurrency(maxAmount)}</strong>{" "}
          to the customer.
        </p>

        {/* Full vs partial */}
        <div className="flex gap-2 mb-4">
          <button
            type="button"
            onClick={() => { setFull(true); setAmount(String(maxAmount)); }}
            className={cn(
              "flex-1 rounded-xl border px-3 py-2.5 text-left transition-colors",
              full ? "border-text-primary/30 bg-card" : "border-border-subtle bg-card hover:bg-hover",
            )}
          >
            <p className="text-[12.5px] font-semibold text-text-primary">Full refund</p>
            <p className="text-[10.5px] text-text-tertiary mt-0.5 tabular-nums">
              {formatCurrency(maxAmount)}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setFull(false)}
            className={cn(
              "flex-1 rounded-xl border px-3 py-2.5 text-left transition-colors",
              !full ? "border-text-primary/30 bg-card" : "border-border-subtle bg-card hover:bg-hover",
            )}
          >
            <p className="text-[12.5px] font-semibold text-text-primary">Partial</p>
            <p className="text-[10.5px] text-text-tertiary mt-0.5">Pick an amount</p>
          </button>
        </div>

        {!full && (
          <label className="block mb-4">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Refund amount
            </span>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-semibold text-text-tertiary pointer-events-none">₦</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min={0}
                max={maxAmount}
                step="0.01"
                className="h-10 w-full rounded-xl border border-border-subtle bg-card pl-7 pr-3.5 text-[13px] text-text-primary tabular-nums outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
            {partialAmount > maxAmount && (
              <p className="text-[10.5px] text-critical mt-1">
                Can't refund more than {formatCurrency(maxAmount)}.
              </p>
            )}
          </label>
        )}

        <label className="block mb-1">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Reason <span className="text-text-disabled normal-case font-normal">(optional)</span>
          </span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Wrong item, customer cancelled"
            className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
        </label>

        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              canSave &&
              onConfirm({
                ...(full ? {} : { amount: partialAmount }),
                ...(reason.trim() ? { reason: reason.trim() } : {}),
              })
            }
            disabled={!canSave || isSaving}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full bg-critical px-4 text-[12px] font-semibold text-background transition-colors",
              canSave && !isSaving ? "hover:bg-critical/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {isSaving ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} strokeWidth={2.25} />}
            Refund {full ? formatCurrency(maxAmount) : (partialAmount > 0 ? formatCurrency(partialAmount) : "")}
          </button>
        </div>
      </div>
    </>
  );
}

function formatDateLong(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
