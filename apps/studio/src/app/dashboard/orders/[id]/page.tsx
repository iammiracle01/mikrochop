"use client";

import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, MoreHorizontal, RefreshCw, Ban, ExternalLink,
  User, Phone, Mail, MapPin, Building2, CreditCard,
  ShoppingCart, Hash, Clock, Utensils,
} from "lucide-react";
import { Badge }     from "@/components/ui/badge";
import { Button }    from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useOrder } from "@/lib/hooks/use-platform";

// ── Styles ────────────────────────────────────────────────────────

const statusStyles: Record<string, string> = {
  PENDING:   "bg-warning/10 text-warning border-warning/20",
  CONFIRMED: "bg-info/10 text-info border-info/20",
  PREPARING: "bg-action/10 text-action border-action/20",
  READY:     "bg-premium/10 text-premium border-premium/20",
  COMPLETED: "bg-growth/10 text-growth border-growth/20",
  CANCELLED: "bg-critical/10 text-critical border-critical/20",
};

const paymentStyles: Record<string, string> = {
  COMPLETED: "bg-growth/10 text-growth border-growth/20",
  PENDING:   "bg-warning/10 text-warning border-warning/20",
  REFUNDED:  "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
  FAILED:    "bg-critical/10 text-critical border-critical/20",
};

const typeLabels: Record<string, string> = {
  DINE_IN: "Dine In", TAKEAWAY: "Takeaway", PICKUP: "Pickup",
};

const statusFlow = ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"];

function fmtMoney(n: number) { return `₦${Number(n).toLocaleString()}`; }
function fmtDate(iso?: string) {
  if (!iso) return "—";
  try { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)); }
  catch { return "—"; }
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-sidebar-accent/40 ${className}`} />;
}

// ─────────────────────────────────────────────────────────────────

export default function OrderDetailPage() {
  const params  = useParams();
  const router  = useRouter();
  const orderId = params.id as string;

  const { data: order, isLoading, isError } = useOrder(orderId);

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter max-w-5xl">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <div className="space-y-2">
            <SkeletonBlock className="h-7 w-52" />
            <SkeletonBlock className="h-4 w-36" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonBlock key={i} className="h-20 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <SkeletonBlock className="h-64 rounded-2xl" />
            <SkeletonBlock className="h-40 rounded-2xl" />
          </div>
          <SkeletonBlock className="h-48 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-sidebar-foreground/40">
        <p className="text-lg font-medium">Order not found</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-4 gap-2 rounded-xl">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>
    );
  }

  // Normalise
  const status        = (order.status ?? "PENDING").toUpperCase();
  const type          = (order.type   ?? "DINE_IN").toUpperCase();
  const payment       = order.payments?.[0];
  const payStatus     = (payment?.status ?? "PENDING").toUpperCase();
  const payMethod     = (payment?.method ?? "CASH").replace("_", " ");
  const total         = Number(order.total ?? 0);
  const subtotal      = Number(order.subtotal ?? 0);
  const tax           = Number(order.tax ?? 0);
  const tenantName    = order.tenant?.name ?? "—";
  const tenantId      = order.tenant?.id   ?? order.tenantId;
  const currentStep   = statusFlow.indexOf(status);

  return (
    <div className="space-y-6 page-enter max-w-5xl">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}
            className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">
                Order {order.orderNumber}
              </h1>
              <Badge className={`rounded-full border text-[11px] ${statusStyles[status] ?? ""}`}>
                {status.charAt(0) + status.slice(1).toLowerCase()}
              </Badge>
              <Badge className={`rounded-full border text-[11px] ${paymentStyles[payStatus] ?? ""}`}>
                {payStatus.charAt(0) + payStatus.slice(1).toLowerCase()}
              </Badge>
            </div>
            <p className="text-sm text-sidebar-foreground/50">
              {typeLabels[type] ?? type} · {fmtDate(order.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          <Button variant="outline" className="gap-2 rounded-xl border-border/60 h-9 px-3 text-sm">
            <RefreshCw className="h-3.5 w-3.5" /> Update Status
          </Button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-border/60 focus-visible:ring-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
              <DropdownMenuItem onClick={() => router.push(`/dashboard/tenants/${tenantId}`)}
                className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                <ExternalLink className="h-3.5 w-3.5" /> View Tenant
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-border/60" />
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer">
                <Ban className="h-3.5 w-3.5" /> Cancel Order
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Status timeline */}
      {status !== "CANCELLED" && (
        <div className="rounded-2xl border border-border/60 bg-card p-5">
          <div className="relative">
            <div className="absolute top-4 left-4 right-4 h-px bg-border/60">
              <div
                className="h-px bg-growth transition-all duration-500"
                style={{ width: `${Math.max(0, (currentStep / (statusFlow.length - 1)) * 100)}%` }}
              />
            </div>
            <div className="relative flex items-start justify-between">
              {statusFlow.map((step, idx) => {
                const done    = idx <= currentStep;
                const current = idx === currentStep;
                return (
                  <div key={step} className="flex flex-col items-center gap-2">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full border-2 bg-card transition-all z-10 ${
                      done ? "border-growth" : "border-border/60"
                    } ${current ? "ring-2 ring-growth/30" : ""}`}>
                      <div className={`h-2.5 w-2.5 rounded-full ${done ? "bg-growth" : "bg-sidebar-foreground/20"}`} />
                    </div>
                    <span className={`text-[10px] font-medium capitalize text-center leading-tight ${done ? "text-growth" : "text-sidebar-foreground/30"}`}>
                      {step.charAt(0) + step.slice(1).toLowerCase()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { icon: ShoppingCart, label: "Total",    value: fmtMoney(total),    iconBg: "bg-growth/10",   iconColor: "text-growth" },
          { icon: Utensils,     label: "Items",    value: String(order._count?.items ?? order.items?.length ?? 0), iconBg: "bg-action/10", iconColor: "text-action" },
          { icon: CreditCard,   label: "Payment",  value: `${payStatus.charAt(0) + payStatus.slice(1).toLowerCase()} · ${payMethod}`, iconBg: "bg-premium/10", iconColor: "text-premium" },
          { icon: Building2,    label: "Tenant",   value: tenantName,         iconBg: "bg-warning/10",  iconColor: "text-warning" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border/60 bg-card p-4">
            <div className="flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconBg}`}>
                <stat.icon className={`h-4 w-4 ${stat.iconColor}`} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/40">{stat.label}</p>
                <p className="text-sm font-bold font-display text-sidebar-foreground truncate">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Order details */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Order Details</h2>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { icon: Hash,      label: "Order Number", value: order.orderNumber },
                  { icon: Utensils,  label: "Order Type",   value: typeLabels[type] ?? type },
                  { icon: CreditCard,label: "Payment Method", value: payMethod.charAt(0).toUpperCase() + payMethod.slice(1) },
                  { icon: Building2, label: "Tenant",       value: tenantName },
                  { icon: Clock,     label: "Placed At",    value: fmtDate(order.createdAt) },
                  { icon: Clock,     label: "Last Updated", value: fmtDate(order.updatedAt) },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50">
                      <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-sidebar-foreground/40">{item.label}</p>
                      <p className="text-sm font-medium text-sidebar-foreground/80 truncate">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {order.customerNotes && (
                <div className="mt-4 rounded-xl bg-warning/5 border border-warning/20 px-4 py-3">
                  <p className="text-[11px] uppercase tracking-wider text-warning/70 mb-1">Customer Note</p>
                  <p className="text-sm text-sidebar-foreground/70">{order.customerNotes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Pricing */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Pricing</h2>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-sidebar-foreground/60">Subtotal</span>
                <span className="font-medium text-sidebar-foreground">{fmtMoney(subtotal)}</span>
              </div>
              {tax > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-sidebar-foreground/60">Tax</span>
                  <span className="font-medium text-sidebar-foreground">{fmtMoney(tax)}</span>
                </div>
              )}
              <Separator className="bg-border/60" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-sidebar-foreground">Total</span>
                <span className="text-lg font-bold font-display text-sidebar-foreground">{fmtMoney(total)}</span>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">
                Order Items ({order.items?.length ?? order._count?.items ?? 0})
              </h2>
            </div>
            {order.items?.length > 0 ? (
              <div className="divide-y divide-border/60">
                {order.items.map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-sidebar-foreground truncate">
                        {item.product?.name ?? item.productName ?? "Item"}
                      </p>
                      <p className="text-xs text-sidebar-foreground/40">× {item.quantity}</p>
                    </div>
                    <span className="text-sm font-semibold text-sidebar-foreground tabular-nums">
                      {fmtMoney(Number(item.subtotal ?? 0))}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center py-10 text-sidebar-foreground/30">
                <p className="text-sm">No item detail available</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Customer</h2>
            </div>
            <div className="p-5 space-y-3">
              {[
                { icon: User,  value: order.customerName  ?? "Guest" },
                { icon: Mail,  value: order.customerEmail ?? "—" },
                { icon: Phone, value: order.customerPhone ?? "—" },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50">
                    <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                  </div>
                  <span className="text-sm text-sidebar-foreground/70 truncate">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Quick Actions</h2>
            </div>
            <div className="p-4 space-y-2">
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <RefreshCw className="h-4 w-4" /> Update Status
              </Button>
              <Button variant="outline" onClick={() => router.push(`/dashboard/tenants/${tenantId}`)}
                className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <ExternalLink className="h-4 w-4" /> View Tenant
              </Button>
              {order.receipt && (
                <Button variant="outline"
                  className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                  <MapPin className="h-4 w-4" /> View Receipt
                </Button>
              )}
              <Separator className="my-2 bg-border/60" />
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-critical/30 h-10 text-sm text-critical hover:bg-critical/10">
                <Ban className="h-4 w-4" /> Cancel Order
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
