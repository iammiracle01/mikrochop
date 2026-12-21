"use client";

import { useParams, useRouter } from "next/navigation";
import {
  Truck, ArrowLeft, Mail, Phone, MapPin, Building2,
  Clock, Package, ExternalLink, CheckCircle, XCircle, AlertCircle, Calendar,
} from "lucide-react";
import { Badge }     from "@/components/ui/badge";
import { Button }    from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useSupplier } from "@/lib/hooks/use-platform";

function fmtDate(iso?: string) {
  if (!iso) return "—";
  try { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)); }
  catch { return "—"; }
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-sidebar-accent/40 ${className}`} />;
}

const statusBadgeStyles: Record<string, string> = {
  ACTIVE:   "bg-growth/10 text-growth border-growth/20",
  INACTIVE: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
  PENDING:  "bg-warning/10 text-warning border-warning/20",
};

export default function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();

  const { data: sup, isLoading, isError } = useSupplier(id);

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <div className="space-y-2">
            <SkeletonBlock className="h-7 w-48" />
            <SkeletonBlock className="h-4 w-32" />
          </div>
        </div>
        <SkeletonBlock className="h-32 rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <SkeletonBlock className="h-56 rounded-2xl" />
          <div className="lg:col-span-2 space-y-4">
            <SkeletonBlock className="h-40 rounded-2xl" />
            <SkeletonBlock className="h-32 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !sup) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sidebar-accent/50">
          <Truck className="h-8 w-8 text-sidebar-foreground/30" />
        </div>
        <p className="text-sm font-medium text-sidebar-foreground/50">Supplier not found</p>
        <Button variant="outline" size="sm" onClick={() => router.back()} className="gap-2 rounded-xl border-border/60">
          <ArrowLeft className="h-3.5 w-3.5" /> Go back
        </Button>
      </div>
    );
  }

  const status: string = sup.isActive === false ? "INACTIVE" : "ACTIVE";
  const tenantId    = sup.tenant?.id   ?? sup.tenantId ?? "";
  const tenantName  = sup.tenant?.name ?? "—";
  const ingredients = sup.ingredients  ?? [];

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}
            className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground mt-0.5 shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">{sup.name}</h1>
              <Badge className={`rounded-full border text-[10px] px-2 py-0.5 ${statusBadgeStyles[status] ?? ""}`}>
                {status.charAt(0) + status.slice(1).toLowerCase()}
              </Badge>
            </div>
            <p className="text-sm text-sidebar-foreground/60">
              {sup.contactPerson ?? "—"} · {sup.address ?? "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border/60">
          {[
            { label: "Ingredients",    value: sup._count?.ingredients ?? ingredients.length },
            { label: "Payment Terms",  value: sup.paymentTerms ?? "—" },
            { label: "Status",         value: status.charAt(0) + status.slice(1).toLowerCase() },
            { label: "Linked Tenant",  value: tenantName },
          ].map((s) => (
            <div key={s.label} className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">{s.label}</p>
              <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Body grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card p-4 space-y-4">
            <h2 className="text-sm font-semibold text-sidebar-foreground">Contact Information</h2>
            <Separator className="bg-border/60" />
            <div className="space-y-3">
              {[
                { icon: Mail,   label: "Email",   value: sup.email   ?? "—", href: sup.email ? `mailto:${sup.email}` : undefined },
                { icon: Phone,  label: "Phone",   value: sup.phone   ?? "—" },
                { icon: MapPin, label: "Address", value: sup.address ?? "—" },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-sidebar-accent/50 flex items-center justify-center shrink-0 mt-0.5">
                    <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/50" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-sidebar-foreground/40 uppercase tracking-wider mb-0.5">{item.label}</p>
                    {item.href
                      ? <a href={item.href} className="text-sm text-action hover:underline break-all">{item.value}</a>
                      : <p className="text-sm text-sidebar-foreground">{item.value}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card p-4 space-y-4">
            <h2 className="text-sm font-semibold text-sidebar-foreground">Timeline</h2>
            <Separator className="bg-border/60" />
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-sidebar-accent/50 flex items-center justify-center shrink-0">
                  <Calendar className="h-3.5 w-3.5 text-sidebar-foreground/50" />
                </div>
                <div>
                  <p className="text-[10px] text-sidebar-foreground/40 uppercase tracking-wider mb-0.5">Member Since</p>
                  <p className="text-sm text-sidebar-foreground">{fmtDate(sup.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-sidebar-accent/50 flex items-center justify-center shrink-0">
                  <Clock className="h-3.5 w-3.5 text-sidebar-foreground/50" />
                </div>
                <div>
                  <p className="text-[10px] text-sidebar-foreground/40 uppercase tracking-wider mb-0.5">Last Updated</p>
                  <p className="text-sm text-sidebar-foreground">{fmtDate(sup.updatedAt)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-4">
          {/* Ingredients supplied */}
          <div className="rounded-2xl border border-border/60 bg-card p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Ingredients Supplied</h2>
              <Badge className="rounded-full bg-action/10 text-action border-0 text-[10px] px-2">
                {sup._count?.ingredients ?? ingredients.length} ingredients
              </Badge>
            </div>
            <Separator className="bg-border/60" />
            {ingredients.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {ingredients.map((ing: any) => (
                  <div key={ing.id} className="flex items-center gap-1.5 rounded-xl border border-border/60 bg-sidebar-accent/20 px-3 py-1.5">
                    <Package className="h-3 w-3 text-sidebar-foreground/40" />
                    <span className="text-xs font-medium text-sidebar-foreground/70">{ing.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-sidebar-foreground/40">No ingredients listed.</p>
            )}
          </div>

          {/* Linked tenant */}
          {tenantId && (
            <div className="rounded-2xl border border-border/60 bg-card p-4 space-y-4">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Linked Tenant</h2>
              <Separator className="bg-border/60" />
              <div onClick={() => router.push(`/dashboard/tenants/${tenantId}`)}
                className="flex items-center justify-between rounded-xl border border-border/60 bg-sidebar-accent/20 px-3 py-2.5 hover:bg-sidebar-accent/40 transition-all cursor-pointer group">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-action/10 flex items-center justify-center shrink-0">
                    <Building2 className="h-3.5 w-3.5 text-action" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-sidebar-foreground">{tenantName}</p>
                    <p className="text-[11px] text-sidebar-foreground/40">ID: {tenantId}</p>
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-sidebar-foreground/30 group-hover:text-action transition-colors" />
              </div>
            </div>
          )}

          {/* Status card */}
          <div className={`rounded-2xl border p-4 flex items-start gap-3 ${
            status === "ACTIVE"   ? "border-growth/20 bg-growth/5" :
            status === "PENDING"  ? "border-warning/20 bg-warning/5" :
            "border-border/60 bg-sidebar-accent/20"
          }`}>
            {status === "ACTIVE"   && <CheckCircle className="h-5 w-5 text-growth shrink-0 mt-0.5" />}
            {status === "PENDING"  && <AlertCircle  className="h-5 w-5 text-warning shrink-0 mt-0.5" />}
            {status === "INACTIVE" && <XCircle      className="h-5 w-5 text-sidebar-foreground/40 shrink-0 mt-0.5" />}
            <div>
              <p className="text-sm font-semibold text-sidebar-foreground">
                {status === "ACTIVE" ? "Supplier is active" : status === "PENDING" ? "Awaiting verification" : "Supplier is inactive"}
              </p>
              <p className="text-xs text-sidebar-foreground/50 mt-0.5">
                {status === "ACTIVE"   && "This supplier is verified and currently fulfilling orders."}
                {status === "PENDING"  && "This supplier is pending review before orders can be placed."}
                {status === "INACTIVE" && "This supplier is not currently accepting orders."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
