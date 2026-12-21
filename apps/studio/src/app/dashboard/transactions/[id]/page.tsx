"use client";

import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowDownLeft, ArrowUpRight, ExternalLink,
  Building2, User, Mail, Hash, CreditCard, Clock, Globe, Copy,
} from "lucide-react";
import { Badge }  from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTransaction } from "@/lib/hooks/use-platform";

// ── Styles ────────────────────────────────────────────────────────

const statusStyles: Record<string, string> = {
  COMPLETED: "bg-growth/10 text-growth border-growth/20",
  PENDING:   "bg-warning/10 text-warning border-warning/20",
  FAILED:    "bg-critical/10 text-critical border-critical/20",
  REFUNDED:  "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};

const typeLabels: Record<string, string> = {
  payment: "Payment", refund: "Refund", payout: "Payout", fee: "Fee", adjustment: "Adjustment",
};

const methodLabels: Record<string, string> = {
  CASH:          "Cash",
  CARD:          "Card",
  BANK_TRANSFER: "Bank Transfer",
  WALLET:        "Wallet",
  PLATFORM:      "Platform",
};

function fmtMoney(n: number) { return `₦${Number(n).toLocaleString()}`; }
function fmtDate(iso?: string) {
  if (!iso) return "—";
  try { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)); }
  catch { return "—"; }
}
function fmtTime(iso?: string) {
  if (!iso) return "";
  try { return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso)); }
  catch { return ""; }
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-sidebar-accent/40 ${className}`} />;
}

// ─────────────────────────────────────────────────────────────────

export default function TransactionDetailPage() {
  const params    = useParams();
  const router    = useRouter();
  const paymentId = params.id as string;

  const { data: txn, isLoading, isError } = useTransaction(paymentId);

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter max-w-4xl">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <div className="space-y-2">
            <SkeletonBlock className="h-7 w-40" />
            <SkeletonBlock className="h-4 w-28" />
          </div>
        </div>
        <SkeletonBlock className="h-36 rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkeletonBlock className="h-48 rounded-2xl" />
          <SkeletonBlock className="h-48 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !txn) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-sidebar-foreground/40">
        <p className="text-lg font-medium">Transaction not found</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-4 gap-2 rounded-xl">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>
    );
  }

  // Normalise
  const status     = (txn.status ?? "PENDING").toUpperCase();
  const method     = (txn.method ?? "CASH").toUpperCase();
  const amount     = Number(txn.amount ?? 0);
  const isRefund   = status === "REFUNDED";
  const isInflow   = !isRefund;
  const txType     = isRefund ? "refund" : "payment";
  const reference  = txn.transactionId ?? txn.id?.slice(-8).toUpperCase() ?? "—";
  const tenantId   = txn.order?.tenant?.id   ?? txn.order?.tenantId ?? "";
  const tenantName = txn.order?.tenant?.name ?? "—";
  const custName   = txn.order?.customerName  ?? "—";
  const custEmail  = txn.order?.customerEmail ?? "—";
  const orderId    = txn.order?.id            ?? null;
  const orderNum   = txn.order?.orderNumber   ?? null;

  return (
    <div className="space-y-6 page-enter max-w-4xl">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}
          className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Transaction</h1>
            <Badge className={`rounded-full border text-[11px] ${statusStyles[status] ?? ""}`}>
              {status.charAt(0) + status.slice(1).toLowerCase()}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-sidebar-foreground/50">
            <span className="font-mono text-xs">{reference}</span>
            <button
              className="text-sidebar-foreground/30 hover:text-sidebar-foreground transition-colors"
              onClick={() => navigator.clipboard.writeText(reference)}
            >
              <Copy className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Amount hero */}
      <div className={`rounded-2xl border p-6 text-center ${isInflow ? "border-growth/20 bg-growth/5" : "border-critical/20 bg-critical/5"}`}>
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${isInflow ? "bg-growth/15" : "bg-critical/15"}`}>
            {isInflow
              ? <ArrowDownLeft className="h-5 w-5 text-growth" />
              : <ArrowUpRight  className="h-5 w-5 text-critical" />}
          </div>
          <span className={`text-sm font-medium uppercase tracking-wider ${isInflow ? "text-growth/70" : "text-critical/70"}`}>
            {typeLabels[txType] ?? txType} · {isInflow ? "Inflow" : "Outflow"}
          </span>
        </div>
        <p className={`text-4xl font-bold font-display tabular-nums ${isInflow ? "text-growth" : "text-critical"}`}>
          {isInflow ? "+" : "−"}{fmtMoney(amount)}
        </p>
        <p className="text-xs text-sidebar-foreground/40 mt-1">
          {txn.currency ?? "NGN"} · {fmtDate(txn.createdAt)} at {fmtTime(txn.createdAt)}
        </p>
      </div>

      {/* Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Transaction info */}
        <div className="rounded-2xl border border-border/60 bg-card">
          <div className="px-5 py-4 border-b border-border/60">
            <h2 className="text-sm font-semibold text-sidebar-foreground">Transaction Details</h2>
          </div>
          <div className="p-5 space-y-4">
            {[
              { icon: Hash,      label: "Type",         value: typeLabels[txType] ?? txType },
              { icon: CreditCard,label: "Method",       value: methodLabels[method] ?? method },
              { icon: Globe,     label: "Provider",     value: txn.provider ?? "—" },
              { icon: Hash,      label: "Provider Ref", value: txn.transactionId ?? "—", mono: true },
              { icon: Clock,     label: "Date",         value: `${fmtDate(txn.createdAt)} · ${fmtTime(txn.createdAt)}` },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50">
                    <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                  </div>
                  <span className="text-xs text-sidebar-foreground/50">{item.label}</span>
                </div>
                <span className={`text-sm font-medium text-sidebar-foreground/80 ${item.mono ? "font-mono text-xs" : ""}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Parties */}
        <div className="rounded-2xl border border-border/60 bg-card">
          <div className="px-5 py-4 border-b border-border/60">
            <h2 className="text-sm font-semibold text-sidebar-foreground">Parties</h2>
          </div>
          <div className="p-5 space-y-4">
            {[
              { icon: Building2, label: "Tenant",   value: tenantName },
              { icon: User,      label: "Customer", value: custName },
              { icon: Mail,      label: "Email",    value: custEmail },
              ...(orderNum ? [{ icon: Hash, label: "Order", value: orderNum }] : []),
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50">
                    <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                  </div>
                  <span className="text-xs text-sidebar-foreground/50">{item.label}</span>
                </div>
                <span className="text-sm font-medium text-sidebar-foreground/80">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-wrap">
        {orderId && (
          <Button variant="outline" onClick={() => router.push(`/dashboard/orders/${orderId}`)}
            className="gap-2 rounded-xl border-border/60 h-9 px-4 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
            <ExternalLink className="h-3.5 w-3.5" /> View Order
          </Button>
        )}
        {tenantId && (
          <Button variant="outline" onClick={() => router.push(`/dashboard/tenants/${tenantId}`)}
            className="gap-2 rounded-xl border-border/60 h-9 px-4 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
            <ExternalLink className="h-3.5 w-3.5" /> View Tenant
          </Button>
        )}
      </div>
    </div>
  );
}
