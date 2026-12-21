"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Receipt, Building2, User, ShoppingBag,
  CheckCircle2, Clock, XCircle, RotateCcw, ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useReceipt } from "@/lib/hooks/use-platform";

// ── Helpers ───────────────────────────────────────────────────────

function fmtMoney(n: number, currency = "NGN") {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(n);
  } catch { return `₦${Number(n).toLocaleString()}`; }
}

function fmtDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));
  } catch { return "—"; }
}

// ── Status config ─────────────────────────────────────────────────

const statusConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  PAID:     { label: "Paid",     icon: CheckCircle2, className: "bg-growth/10 text-growth border-growth/20" },
  ISSUED:   { label: "Issued",   icon: Clock,        className: "bg-info/10 text-info border-info/20" },
  VOID:     { label: "Void",     icon: XCircle,      className: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/10" },
  REFUNDED: { label: "Refunded", icon: RotateCcw,    className: "bg-warning/10 text-warning border-warning/20" },
};

// ── Detail row ────────────────────────────────────────────────────

function DetailRow({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-border/40 last:border-0">
      <span className="text-xs text-sidebar-foreground/50 shrink-0">{label}</span>
      <span className={`text-sm font-medium text-sidebar-foreground text-right ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

export default function ReceiptDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router  = useRouter();
  const { data: receipt, isLoading } = useReceipt(id);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48 rounded-lg bg-sidebar-border" />
        <Skeleton className="h-64 w-full rounded-xl bg-sidebar-border" />
        <Skeleton className="h-48 w-full rounded-xl bg-sidebar-border" />
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-sidebar-foreground/40 gap-4">
        <Receipt className="h-10 w-10" />
        <p className="text-lg font-medium">Receipt not found</p>
        <Button variant="outline" onClick={() => router.back()} className="rounded-xl">Go back</Button>
      </div>
    );
  }

  const cfg      = statusConfig[receipt.status] ?? statusConfig["ISSUED"];
  const StatusIcon = cfg.icon;
  const currency = receipt.currency ?? "NGN";

  return (
    <div className="space-y-6 page-enter">
      {/* Back */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1.5 rounded-lg text-sidebar-foreground/60 hover:text-sidebar-foreground h-8 px-2">
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Button>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <Receipt className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground font-mono">
              {receipt.receiptNumber}
            </h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">
            Issued {fmtDate(receipt.paidAt ?? receipt.issuedAt ?? receipt.createdAt)}
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 self-start rounded-full border px-3 py-1 text-sm font-semibold ${cfg.className}`}>
          <StatusIcon className="h-3.5 w-3.5" />
          {cfg.label}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Left — items */}
        <div className="space-y-4">
          {/* Line items */}
          <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3 bg-sidebar-accent/20">
              <ShoppingBag className="h-4 w-4 text-sidebar-foreground/40" />
              <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Line Items</span>
            </div>

            {receipt.items && receipt.items.length > 0 ? (
              <>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/40">
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-sidebar-foreground/40">Description</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium text-sidebar-foreground/40">Qty</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium text-sidebar-foreground/40">Unit Price</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium text-sidebar-foreground/40">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {receipt.items.map((item: any) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 text-sidebar-foreground">{item.description}</td>
                        <td className="px-4 py-3 text-right text-sidebar-foreground/60">{item.quantity}</td>
                        <td className="px-4 py-3 text-right text-sidebar-foreground/60">{fmtMoney(Number(item.unitPrice), currency)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-sidebar-foreground">{fmtMoney(Number(item.total), currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="border-t border-border/60 space-y-1.5 bg-sidebar-accent/20 p-4">
                  {Number(receipt.tax) > 0 && (
                    <>
                      <div className="flex justify-between text-sm text-sidebar-foreground/60">
                        <span>Subtotal</span>
                        <span>{fmtMoney(Number(receipt.subtotal), currency)}</span>
                      </div>
                      <div className="flex justify-between text-sm text-sidebar-foreground/60">
                        <span>Tax</span>
                        <span>{fmtMoney(Number(receipt.tax), currency)}</span>
                      </div>
                    </>
                  )}
                  {Number(receipt.discount) > 0 && (
                    <div className="flex justify-between text-sm text-sidebar-foreground/60">
                      <span>Discount</span>
                      <span className="text-growth">−{fmtMoney(Number(receipt.discount), currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-sidebar-foreground border-t border-border/60 pt-2 mt-1">
                    <span>Total Paid</span>
                    <span>{fmtMoney(Number(receipt.amountPaid ?? receipt.total), currency)}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-10 text-center text-sm text-sidebar-foreground/30">No line items recorded</div>
            )}
          </div>
        </div>

        {/* Right — meta */}
        <div className="space-y-4">
          {/* Tenant */}
          <div className="rounded-xl border border-border/60 bg-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="h-4 w-4 text-sidebar-foreground/40" />
              <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Tenant</span>
            </div>
            <p className="font-semibold text-sidebar-foreground">{receipt.tenant?.name ?? "—"}</p>
            {receipt.tenant?.slug && (
              <p className="text-xs text-sidebar-foreground/40 mt-0.5">{receipt.tenant.slug}</p>
            )}
            {receipt.tenant?.id && (
              <Button
                variant="ghost" size="sm"
                onClick={() => router.push(`/dashboard/tenants/${receipt.tenant.id}`)}
                className="mt-2 h-7 gap-1 text-xs text-action hover:text-action/80 px-0"
              >
                View tenant <ExternalLink className="h-3 w-3" />
              </Button>
            )}
          </div>

          {/* Customer */}
          <div className="rounded-xl border border-border/60 bg-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <User className="h-4 w-4 text-sidebar-foreground/40" />
              <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Customer</span>
            </div>
            <DetailRow label="Name"  value={receipt.customerName  ?? "Guest"} />
            <DetailRow label="Email" value={receipt.customerEmail ?? "—"} />
            <DetailRow label="Phone" value={receipt.customerPhone ?? "—"} />
          </div>

          {/* Order */}
          {receipt.order && (
            <div className="rounded-xl border border-border/60 bg-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <ShoppingBag className="h-4 w-4 text-sidebar-foreground/40" />
                <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Order</span>
              </div>
              <DetailRow label="Order #" value={receipt.order.orderNumber} mono />
              <DetailRow label="Type"    value={receipt.order.type?.replace("_", " ")} />
              <DetailRow label="Source"  value={receipt.order.source} />
              {receipt.order.id && (
                <Button
                  variant="ghost" size="sm"
                  onClick={() => router.push(`/dashboard/orders/${receipt.order.id}`)}
                  className="mt-1 h-7 gap-1 text-xs text-action hover:text-action/80 px-0"
                >
                  View order <ExternalLink className="h-3 w-3" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
