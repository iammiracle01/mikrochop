"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft, ExternalLink, Ban, Trash2, Mail, Phone, MapPin,
  Clock, ShoppingCart, Users, UtensilsCrossed, TrendingUp, Globe, Copy,
  MoreHorizontal, Star, Building2, CreditCard, CheckCircle, XCircle,
  Truck, FileText, Bell, Shield, Hash, Wifi, WifiOff, AlertCircle,
  ChevronRight, DollarSign, RefreshCw,
} from "lucide-react";
import { Badge }   from "@/components/ui/badge";
import { Button }  from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  useTenant,
  useSuspendTenant,
  useReactivateTenant,
  useDeleteTenant,
  platformKeys,
} from "@/lib/hooks/use-platform";
import { useQueryClient } from "@tanstack/react-query";

// ── Style maps ────────────────────────────────────────────────────────────────

const statusStyles: Record<string, string> = {
  ACTIVE:         "bg-growth/10 text-growth border-growth/20",
  TRIAL:          "bg-warning/10 text-warning border-warning/20",
  PENDING_SETUP:  "bg-info/10 text-info border-info/20",
  SUSPENDED:      "bg-critical/10 text-critical border-critical/20",
  INACTIVE:       "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};
const statusDotColors: Record<string, string> = {
  ACTIVE:        "bg-growth",
  TRIAL:         "bg-warning",
  PENDING_SETUP: "bg-info",
  SUSPENDED:     "bg-critical",
  INACTIVE:      "bg-sidebar-foreground/30",
};
const statusLabels: Record<string, string> = {
  ACTIVE: "Active", TRIAL: "Trial", PENDING_SETUP: "Pending Setup",
  SUSPENDED: "Suspended", INACTIVE: "Inactive",
};
const businessTypeLabels: Record<string, string> = {
  RESTAURANT: "Restaurant", CAFE: "Cafe", BAKERY: "Bakery",
  FOOD_TRUCK: "Food Truck", CLOUD_KITCHEN: "Cloud Kitchen",
  BAR: "Bar", CATERING: "Catering", OTHER: "Other",
};

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({ title, children, action }: {
  title: string; children: React.ReactNode; action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border/60">
        <h2 className="text-sm font-semibold text-sidebar-foreground">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value, iconBg = "bg-sidebar-accent/50", iconColor = "text-sidebar-foreground/40", valueClassName, onClick }: {
  icon: React.ElementType; label: string; value: string | React.ReactNode;
  iconBg?: string; iconColor?: string; valueClassName?: string; onClick?: () => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
        <Icon className={`h-3.5 w-3.5 ${iconColor}`} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-0.5">{label}</p>
        {onClick ? (
          <button onClick={onClick} className={`text-sm font-medium text-left ${valueClassName ?? "text-action hover:underline"}`}>{value}</button>
        ) : (
          <p className={`text-sm font-medium ${valueClassName ?? "text-sidebar-foreground/80"} truncate`}>{value}</p>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, iconBg, iconColor, valueColor }: {
  icon: React.ElementType; label: string; value: string; sub?: string;
  iconBg: string; iconColor: string; valueColor?: string;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-4">
      <div className="flex items-start gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className={`h-4 w-4 ${iconColor}`} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wider text-sidebar-foreground/40 mb-0.5">{label}</p>
          <p className={`text-lg font-bold font-display leading-tight ${valueColor ?? "text-sidebar-foreground"}`}>{value}</p>
          {sub && <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{sub}</p>}
        </div>
      </div>
    </div>
  );
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-sidebar-accent/40 ${className}`} />;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(new Date(iso));
  } catch { return "—"; }
}

function fmtRelative(iso?: string | null) {
  if (!iso) return "—";
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const mins  = Math.floor(diff / 60_000);
    if (mins <  2)   return "just now";
    if (mins < 60)   return `${mins} mins ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs  < 24)   return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  } catch { return "—"; }
}

function fmtCurrency(amount: number, currency = "NGN") {
  const symbol = currency === "NGN" ? "₦" : "$";
  if (amount >= 1_000_000) return `${symbol}${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000)     return `${symbol}${(amount / 1_000).toFixed(1)}K`;
  return `${symbol}${amount.toLocaleString()}`;
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function TenantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tenantId = params.id as string;
  const queryClient = useQueryClient();

  const { data: tenant, isLoading, isError } = useTenant(tenantId);
  const suspendMut    = useSuspendTenant();
  const reactivateMut = useReactivateTenant();
  const deleteMut     = useDeleteTenant();

  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <SkeletonBlock className="h-14 w-14 rounded-2xl" />
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-48" />
            <SkeletonBlock className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonBlock key={i} className="h-24 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <SkeletonBlock className="h-48 rounded-2xl" />
            <SkeletonBlock className="h-64 rounded-2xl" />
          </div>
          <SkeletonBlock className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !tenant) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sidebar-accent/50">
          <Building2 className="h-8 w-8 text-sidebar-foreground/30" />
        </div>
        <p className="text-sm font-medium text-sidebar-foreground/50">Tenant not found</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-2 gap-2 rounded-xl border-border/60">
          <ArrowLeft className="h-4 w-4" /> Go back
        </Button>
      </div>
    );
  }

  // ── Normalise API response ──────────────────────────────────────────────────
  const ownerName  = tenant.owner
    ? `${tenant.owner.firstName ?? ""} ${tenant.owner.lastName ?? ""}`.trim()
    : "—";
  const ownerEmail = tenant.owner?.email ?? "—";
  const ownerPhone = tenant.owner?.phone ?? tenant.phone ?? "—";
  const location   = [tenant.city, tenant.state, tenant.country].filter(Boolean).join(", ") || "—";

  const orderCount    = tenant._count?.orders   ?? tenant.orders   ?? 0;
  const memberCount   = tenant._count?.members  ?? tenant.members  ?? 0;
  const productCount  = tenant._count?.products ?? tenant.menuItems ?? 0;
  const avgRating     = tenant.avgRating     ?? 0;
  const totalReviews  = tenant.totalReviews  ?? 0;

  const enableDineIn   = tenant.enableDineIn   ?? false;
  const enableTakeaway = tenant.enableTakeaway ?? false;
  const enablePickup   = tenant.enablePickup   ?? false;

  const joinedLabel    = fmtDate(tenant.createdAt ?? tenant.joinedDate);
  const lastActiveLabel = fmtRelative(tenant.updatedAt ?? tenant.lastActiveAt);

  const revenueNum = tenant.totalRevenue ?? tenant.revenueNum ?? 0;
  const revenueStr = fmtCurrency(revenueNum, tenant.currency ?? "NGN");
  const avgOrderVal = orderCount > 0 ? fmtCurrency(Math.round(revenueNum / orderCount), tenant.currency) : "—";

  const ratingPct = (avgRating / 5) * 100;

  const isSuspended = tenant.status === "SUSPENDED";
  const canReactivate = isSuspended || tenant.status === "INACTIVE";

  const orderTypes = [
    { label: "Dine-in",  enabled: enableDineIn },
    { label: "Takeaway", enabled: enableTakeaway },
    { label: "Pickup",   enabled: enablePickup },
  ];

  return (
    <div className="space-y-6 page-enter">

      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button
            variant="ghost" size="icon"
            onClick={() => router.back()}
            className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-action/10 text-xl font-bold text-action">
              {tenant.name?.charAt(0) ?? "?"}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">
                  {tenant.name}
                </h1>
                <Badge className={`rounded-full border text-[10px] px-2 py-0.5 ${statusStyles[tenant.status] ?? ""}`}>
                  <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${statusDotColors[tenant.status] ?? "bg-sidebar-foreground/30"}`} />
                  {statusLabels[tenant.status] ?? tenant.status}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-sm text-sidebar-foreground/50">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span>{tenant.slug}.mikrochop.com</span>
                <button
                  onClick={() => navigator.clipboard.writeText(`${tenant.slug}.mikrochop.com`)}
                  className="text-sidebar-foreground/30 hover:text-sidebar-foreground transition-colors"
                  title="Copy URL"
                >
                  <Copy className="h-3 w-3" />
                </button>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-sidebar-foreground/40">
                <Hash className="h-3 w-3" />
                <span className="font-mono">{tenant.id}</span>
                <button
                  onClick={() => navigator.clipboard.writeText(tenant.id)}
                  className="text-sidebar-foreground/25 hover:text-sidebar-foreground/50 transition-colors"
                  title="Copy ID"
                >
                  <Copy className="h-2.5 w-2.5" />
                </button>
              </div>
              {tenant.description && (
                <p className="text-xs text-sidebar-foreground/50 max-w-md">{tenant.description}</p>
              )}
            </div>
          </div>
        </div>

        {/* Header actions */}
        <div className="flex items-center gap-2 sm:shrink-0 pl-12 sm:pl-0">
          <Button variant="outline" className="gap-2 rounded-xl border-border/60 h-9 px-3 text-sm">
            <ExternalLink className="h-3.5 w-3.5" /> Visit Store
          </Button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-border/60 focus-visible:ring-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                <Mail className="h-3.5 w-3.5" /> Send Email
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                <Bell className="h-3.5 w-3.5" /> Send Notification
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-border/60" />
              {canReactivate ? (
                <DropdownMenuItem
                  disabled={reactivateMut.isPending}
                  onClick={() => reactivateMut.mutate({ tenantId })}
                  className="gap-2 rounded-lg px-2.5 py-2 text-sm text-growth focus:text-growth focus:bg-growth/10 hover:bg-growth/10 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reactivate
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  disabled={suspendMut.isPending}
                  onClick={() => suspendMut.mutate({ tenantId })}
                  className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer"
                >
                  <Ban className="h-3.5 w-3.5" /> Suspend Tenant
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                disabled={deleteMut.isPending}
                onClick={() => setConfirmDelete(true)}
                className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Tenant
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ── Delete confirm ── */}
      {confirmDelete && (
        <div className="rounded-2xl border border-critical/20 bg-critical/5 p-4 flex items-center gap-4">
          <AlertCircle className="h-5 w-5 text-critical shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-sidebar-foreground">Delete this tenant permanently?</p>
            <p className="text-xs text-sidebar-foreground/50 mt-0.5">This action cannot be undone. All tenant data will be removed.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)} className="rounded-xl h-8 text-xs border-border/60">
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={deleteMut.isPending}
              onClick={() => {
                deleteMut.mutate({ tenantId }, {
                  onSuccess: () => router.push("/dashboard/tenants"),
                });
                setConfirmDelete(false);
              }}
              className="rounded-xl h-8 text-xs bg-critical text-white hover:bg-critical/90"
            >
              {deleteMut.isPending ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </div>
      )}

      {/* ── Stats grid ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard icon={TrendingUp}      label="Revenue"    value={revenueStr}                   iconBg="bg-growth/10"   iconColor="text-growth"   valueColor="text-growth" />
        <StatCard icon={ShoppingCart}    label="Orders"     value={orderCount.toLocaleString()}   iconBg="bg-action/10"   iconColor="text-action" />
        <StatCard icon={Users}           label="Members"    value={memberCount.toLocaleString()}  iconBg="bg-premium/10"  iconColor="text-premium" />
        <StatCard icon={UtensilsCrossed} label="Products"   value={productCount.toString()}       iconBg="bg-warning/10"  iconColor="text-warning" />
        <StatCard
          icon={Star}
          label="Rating"
          value={avgRating > 0 ? avgRating.toFixed(1) : "—"}
          sub={totalReviews > 0 ? `${totalReviews} reviews` : "No reviews yet"}
          iconBg="bg-warning/10"
          iconColor="text-warning"
        />
        <StatCard
          icon={DollarSign}
          label="Avg Order"
          value={avgOrderVal}
          iconBg="bg-growth/10"
          iconColor="text-growth"
        />
      </div>

      {/* ── Status alert banner ── */}
      {(tenant.status === "SUSPENDED" || tenant.status === "PENDING_SETUP" || tenant.status === "INACTIVE") && (
        <div className={`rounded-2xl border p-4 flex items-start gap-3 ${
          tenant.status === "SUSPENDED"     ? "border-critical/20 bg-critical/5" :
          tenant.status === "PENDING_SETUP" ? "border-info/20 bg-info/5" :
                                              "border-border/60 bg-sidebar-accent/20"
        }`}>
          {tenant.status === "SUSPENDED"     && <Ban         className="h-5 w-5 text-critical shrink-0 mt-0.5" />}
          {tenant.status === "PENDING_SETUP" && <AlertCircle className="h-5 w-5 text-info shrink-0 mt-0.5" />}
          {tenant.status === "INACTIVE"      && <XCircle     className="h-5 w-5 text-sidebar-foreground/40 shrink-0 mt-0.5" />}
          <div className="flex-1">
            <p className="text-sm font-semibold text-sidebar-foreground">
              {tenant.status === "SUSPENDED"     && "This tenant has been suspended"}
              {tenant.status === "PENDING_SETUP" && "Tenant setup is incomplete"}
              {tenant.status === "INACTIVE"      && "Tenant is inactive"}
            </p>
            <p className="text-xs text-sidebar-foreground/50 mt-0.5">
              {tenant.status === "SUSPENDED"     && "The store is inaccessible to customers. Resolve the issue before reactivating."}
              {tenant.status === "PENDING_SETUP" && "The tenant has not completed their onboarding setup."}
              {tenant.status === "INACTIVE"      && "The store is not accepting orders."}
            </p>
          </div>
          {canReactivate && (
            <Button
              size="sm"
              disabled={reactivateMut.isPending}
              onClick={() => {
                reactivateMut.mutate({ tenantId }, {
                  onSuccess: () => queryClient.invalidateQueries({ queryKey: platformKeys.tenant(tenantId) }),
                });
              }}
              className="ml-auto shrink-0 rounded-xl h-8 bg-growth text-white hover:bg-growth/90 text-xs"
            >
              {reactivateMut.isPending ? "Reactivating…" : "Reactivate"}
            </Button>
          )}
        </div>
      )}

      {/* ── Body grid ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

        {/* ── Left / Main ── */}
        <div className="lg:col-span-2 space-y-4">

          {/* Owner */}
          <SectionCard title="Owner Information">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoRow icon={Users}  label="Full Name" value={ownerName} />
              <InfoRow icon={Mail}   label="Email"     value={ownerEmail} valueClassName="text-action" />
              <InfoRow icon={Phone}  label="Phone"     value={ownerPhone} />
              <InfoRow icon={MapPin} label="Location"  value={location} />
            </div>
          </SectionCard>

          {/* Store details */}
          <SectionCard title="Store Details">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoRow icon={Globe}     label="Store URL"      value={`${tenant.slug}.mikrochop.com`} valueClassName="text-action" />
              <InfoRow icon={Building2} label="Business Type"  value={businessTypeLabels[tenant.businessType] ?? tenant.businessType ?? "—"} />
              <InfoRow icon={CreditCard} label="Joined"        value={joinedLabel} />
              <InfoRow icon={Clock}     label="Last Active"    value={lastActiveLabel} />
              <InfoRow icon={CreditCard} label="Currency"      value={tenant.currency ?? "—"} />
              <InfoRow icon={Globe}     label="Timezone"       value={tenant.timezone ?? "—"} />
              {tenant.website && (
                <div className="sm:col-span-2">
                  <InfoRow
                    icon={ExternalLink}
                    label="Website"
                    value={tenant.website}
                    valueClassName="text-action"
                    onClick={() => window.open(tenant.website, "_blank")}
                  />
                </div>
              )}
            </div>
          </SectionCard>

          {/* Order types */}
          <SectionCard title="Order Types & Fulfilment">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {orderTypes.map((type) => (
                <div
                  key={type.label}
                  className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center ${
                    type.enabled ? "border-growth/25 bg-growth/5" : "border-border/60 bg-sidebar-accent/20 opacity-50"
                  }`}
                >
                  {type.enabled
                    ? <CheckCircle className="h-5 w-5 text-growth" />
                    : <XCircle    className="h-5 w-5 text-sidebar-foreground/30" />
                  }
                  <span className={`text-xs font-medium ${type.enabled ? "text-growth" : "text-sidebar-foreground/40"}`}>
                    {type.label}
                  </span>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Rating breakdown */}
          <SectionCard title="Rating & Reviews">
            {avgRating > 0 ? (
              <div className="flex items-start gap-6">
                <div className="flex flex-col items-center shrink-0">
                  <p className="text-5xl font-bold font-display text-sidebar-foreground tabular-nums">
                    {avgRating.toFixed(1)}
                  </p>
                  <div className="flex items-center gap-0.5 mt-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < Math.round(avgRating) ? "text-warning fill-warning" : "text-sidebar-foreground/20"}`} />
                    ))}
                  </div>
                  <p className="text-xs text-sidebar-foreground/40 mt-1">{totalReviews} reviews</p>
                </div>
                <div className="flex-1 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => (
                    <div key={star} className="flex items-center gap-2">
                      <span className="text-[11px] text-sidebar-foreground/50 w-2 shrink-0">{star}</span>
                      <Star className="h-2.5 w-2.5 text-warning fill-warning shrink-0" />
                      <div className="flex-1 h-1.5 rounded-full bg-sidebar-foreground/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-warning"
                          style={{
                            width: star === Math.round(avgRating)
                              ? `${ratingPct}%`
                              : star < Math.round(avgRating)
                              ? `${ratingPct * 0.4}%`
                              : `${ratingPct * 0.1}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-6 text-sidebar-foreground/40">
                <Star className="h-8 w-8 text-sidebar-foreground/20" />
                <p className="text-sm">No reviews yet</p>
              </div>
            )}
          </SectionCard>

          {/* Related records */}
          <SectionCard title="Related Records">
            <div className="space-y-1.5">
              {[
                { icon: ShoppingCart,    label: "Orders",         sub: `${orderCount.toLocaleString()} total orders`,      href: `/dashboard/orders?tenant=${tenantId}`,    iconBg: "bg-action/10",   iconColor: "text-action" },
                { icon: Users,           label: "Customers",      sub: `${memberCount.toLocaleString()} registered`,       href: `/dashboard/users?tenant=${tenantId}`,     iconBg: "bg-premium/10",  iconColor: "text-premium" },
                { icon: UtensilsCrossed, label: "Menu / Products",sub: `${productCount} items`,                            href: `/dashboard/products?tenant=${tenantId}`,  iconBg: "bg-warning/10",  iconColor: "text-warning" },
                { icon: FileText,        label: "Receipts",       sub: "View all receipts",                                href: `/dashboard/receipts?tenant=${tenantId}`,  iconBg: "bg-info/10",     iconColor: "text-info" },
                { icon: Truck,           label: "Suppliers",      sub: "Linked suppliers",                                 href: `/dashboard/suppliers?tenant=${tenantId}`, iconBg: "bg-action/10",   iconColor: "text-action" },
                { icon: Star,            label: "Reviews",        sub: `${totalReviews} reviews · avg ${avgRating.toFixed(1)}`, href: `/dashboard/reviews?tenant=${tenantId}`,  iconBg: "bg-warning/10",  iconColor: "text-warning" },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => router.push(item.href)}
                  className="w-full flex items-center gap-3 rounded-xl border border-border/60 bg-sidebar-accent/10 px-3 py-2.5 hover:bg-sidebar-accent/40 hover:border-sidebar-foreground/20 transition-all group"
                >
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}>
                    <item.icon className={`h-3.5 w-3.5 ${item.iconColor}`} />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium text-sidebar-foreground">{item.label}</p>
                    <p className="text-[11px] text-sidebar-foreground/40">{item.sub}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-sidebar-foreground/25 group-hover:text-sidebar-foreground/50 transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* ── Right / Sidebar ── */}
        <div className="space-y-4">

          {/* Quick actions */}
          <SectionCard title="Quick Actions">
            <div className="space-y-2">
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <ExternalLink className="h-4 w-4" /> Visit Store
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <Mail className="h-4 w-4" /> Send Email
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <Bell className="h-4 w-4" /> Send Notification
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/dashboard/audit-logs?tenantId=${tenantId}`)}
                className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground"
              >
                <Shield className="h-4 w-4" /> Audit Logs
              </Button>
              <Separator className="my-2 bg-border/60" />
              {canReactivate ? (
                <Button
                  variant="outline"
                  disabled={reactivateMut.isPending}
                  onClick={() => reactivateMut.mutate({ tenantId })}
                  className="w-full justify-start gap-2.5 rounded-xl border-growth/30 h-10 text-sm text-growth hover:bg-growth/10"
                >
                  <RefreshCw className="h-4 w-4" />
                  {reactivateMut.isPending ? "Reactivating…" : "Reactivate Tenant"}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  disabled={suspendMut.isPending}
                  onClick={() => suspendMut.mutate({ tenantId })}
                  className="w-full justify-start gap-2.5 rounded-xl border-warning/30 h-10 text-sm text-warning hover:bg-warning/10"
                >
                  <Ban className="h-4 w-4" />
                  {suspendMut.isPending ? "Suspending…" : "Suspend Tenant"}
                </Button>
              )}
              <Button
                variant="outline"
                disabled={deleteMut.isPending}
                onClick={() => setConfirmDelete(true)}
                className="w-full justify-start gap-2.5 rounded-xl border-critical/30 h-10 text-sm text-critical hover:bg-critical/10"
              >
                <Trash2 className="h-4 w-4" /> Delete Tenant
              </Button>
            </div>
          </SectionCard>

          {/* Location */}
          <SectionCard title="Location">
            <div className="space-y-3">
              <div className="rounded-xl border border-border/60 bg-sidebar-accent/20 px-3 py-2.5">
                <p className="text-sm font-medium text-sidebar-foreground">
                  {[tenant.city, tenant.state].filter(Boolean).join(", ") || "—"}
                </p>
                <p className="text-[11px] text-sidebar-foreground/50">{tenant.country ?? "—"}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-sidebar-accent/20 px-2.5 py-2">
                  <p className="text-sidebar-foreground/40 text-[10px] uppercase tracking-wider mb-0.5">Currency</p>
                  <p className="font-medium text-sidebar-foreground">{tenant.currency ?? "—"}</p>
                </div>
                <div className="rounded-lg bg-sidebar-accent/20 px-2.5 py-2">
                  <p className="text-sidebar-foreground/40 text-[10px] uppercase tracking-wider mb-0.5">Timezone</p>
                  <p className="font-medium text-sidebar-foreground truncate" title={tenant.timezone}>
                    {tenant.timezone?.split("/").pop()?.replace(/_/g, " ") ?? "—"}
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Platform capabilities */}
          <SectionCard title="Platform Capabilities">
            <div className="space-y-2">
              {orderTypes.map((cap) => (
                <div key={cap.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {cap.enabled
                      ? <Wifi    className="h-3.5 w-3.5 text-growth" />
                      : <WifiOff className="h-3.5 w-3.5 text-sidebar-foreground/30" />
                    }
                    <span className="text-sm text-sidebar-foreground/70">{cap.label}</span>
                  </div>
                  <Badge className={`rounded-full border-0 text-[10px] px-2 ${cap.enabled ? "bg-growth/10 text-growth" : "bg-sidebar-foreground/8 text-sidebar-foreground/40"}`}>
                    {cap.enabled ? "On" : "Off"}
                  </Badge>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Timestamps */}
          <SectionCard title="Timestamps">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-sidebar-accent/50 flex items-center justify-center shrink-0">
                  <CreditCard className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                </div>
                <div>
                  <p className="text-[10px] text-sidebar-foreground/40 uppercase tracking-wider mb-0.5">Joined</p>
                  <p className="text-sm font-medium text-sidebar-foreground">{joinedLabel}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-sidebar-accent/50 flex items-center justify-center shrink-0">
                  <Clock className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                </div>
                <div>
                  <p className="text-[10px] text-sidebar-foreground/40 uppercase tracking-wider mb-0.5">Last Active</p>
                  <p className="text-sm font-medium text-sidebar-foreground">{lastActiveLabel}</p>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Revenue at a glance */}
          <SectionCard title="Revenue at a Glance">
            <div className="space-y-3">
              <div className="rounded-xl border border-growth/20 bg-growth/5 px-4 py-3 flex items-center gap-3">
                <DollarSign className="h-5 w-5 text-growth shrink-0" />
                <div>
                  <p className="text-[10px] text-sidebar-foreground/50 uppercase tracking-wider">Total Revenue</p>
                  <p className="text-xl font-bold font-display text-growth tabular-nums">{revenueStr}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-sidebar-accent/30 px-3 py-2.5 text-center">
                  <p className="text-[10px] text-sidebar-foreground/40 uppercase tracking-wider mb-1">Orders</p>
                  <p className="text-lg font-bold font-display text-sidebar-foreground tabular-nums">{orderCount.toLocaleString()}</p>
                </div>
                <div className="rounded-xl bg-sidebar-accent/30 px-3 py-2.5 text-center">
                  <p className="text-[10px] text-sidebar-foreground/40 uppercase tracking-wider mb-1">Members</p>
                  <p className="text-lg font-bold font-display text-sidebar-foreground tabular-nums">{memberCount.toLocaleString()}</p>
                </div>
              </div>
              <div className="rounded-xl bg-sidebar-accent/30 px-3 py-2.5 flex items-center justify-between">
                <p className="text-xs text-sidebar-foreground/50">Avg order value</p>
                <p className="text-sm font-semibold text-sidebar-foreground tabular-nums">{avgOrderVal}</p>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
