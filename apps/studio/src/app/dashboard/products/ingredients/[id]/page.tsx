"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Boxes, Building2, Package, Truck,
  AlertTriangle, TrendingDown, ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useIngredient } from "@/lib/hooks/use-platform";

function fmtDate(iso: string) {
  try { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso)); }
  catch { return "—"; }
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-border/40 last:border-0">
      <span className="text-xs text-sidebar-foreground/50 shrink-0">{label}</span>
      <span className="text-sm font-medium text-sidebar-foreground text-right">{value ?? "—"}</span>
    </div>
  );
}

export default function IngredientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router  = useRouter();
  const { data: ingredient, isLoading } = useIngredient(id);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48 rounded-lg bg-sidebar-border" />
        <Skeleton className="h-48 w-full rounded-xl bg-sidebar-border" />
        <Skeleton className="h-48 w-full rounded-xl bg-sidebar-border" />
      </div>
    );
  }

  if (!ingredient) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-sidebar-foreground/40 gap-4">
        <Boxes className="h-10 w-10" />
        <p className="text-lg font-medium">Ingredient not found</p>
        <Button variant="outline" onClick={() => router.back()} className="rounded-xl">Go back</Button>
      </div>
    );
  }

  const isLow = ingredient.currentStock != null && ingredient.reorderPoint != null
    && ingredient.currentStock <= ingredient.reorderPoint;

  return (
    <div className="space-y-6 page-enter">
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1.5 rounded-lg text-sidebar-foreground/60 hover:text-sidebar-foreground h-8 px-2">
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </Button>

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <Boxes className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">{ingredient.name}</h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">Added {fmtDate(ingredient.createdAt)}</p>
        </div>
        {isLow && (
          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-warning/20 bg-warning/10 px-3 py-1 text-sm font-semibold text-warning">
            <TrendingDown className="h-3.5 w-3.5" /> Low Stock
          </span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        {/* Left */}
        <div className="space-y-4">
          {/* Stock summary */}
          <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3 bg-sidebar-accent/20">
              <Package className="h-4 w-4 text-sidebar-foreground/40" />
              <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Stock</span>
            </div>
            <div className="grid grid-cols-3 divide-x divide-border/60 p-4">
              {[
                { label: "Current",  value: ingredient.currentStock ?? "—", highlight: isLow },
                { label: "Reorder",  value: ingredient.reorderPoint ?? "—", highlight: false },
                { label: "Unit",     value: ingredient.unit ?? "—",          highlight: false },
              ].map(({ label, value, highlight }) => (
                <div key={label} className="px-4 first:pl-0 last:pr-0 text-center">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/40">{label}</p>
                  <p className={`text-2xl font-bold font-display mt-1 ${highlight ? "text-warning" : "text-sidebar-foreground"}`}>{value}</p>
                </div>
              ))}
            </div>
            {isLow && (
              <div className="flex items-center gap-2 border-t border-warning/20 bg-warning/5 px-4 py-2.5">
                <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" />
                <p className="text-xs text-warning">Stock is at or below reorder point. Consider restocking.</p>
              </div>
            )}
          </div>

          {/* Products using this ingredient */}
          {ingredient.products && ingredient.products.length > 0 && (
            <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3 bg-sidebar-accent/20">
                <Package className="h-4 w-4 text-sidebar-foreground/40" />
                <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Used in Products</span>
                <span className="ml-auto text-xs text-sidebar-foreground/40">{ingredient._count?.products ?? ingredient.products.length}</span>
              </div>
              <div className="divide-y divide-border/40">
                {ingredient.products.map((pi: any) => (
                  <div key={pi.id} className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-sm text-sidebar-foreground">{pi.product?.name ?? pi.name ?? "—"}</span>
                    {pi.quantity != null && <span className="text-xs text-sidebar-foreground/40">{pi.quantity} {ingredient.unit}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right */}
        <div className="space-y-4">
          {/* Tenant */}
          <div className="rounded-xl border border-border/60 bg-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="h-4 w-4 text-sidebar-foreground/40" />
              <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Tenant</span>
            </div>
            <p className="font-semibold text-sidebar-foreground">{ingredient.tenant?.name ?? "—"}</p>
            {ingredient.tenant?.slug && <p className="text-xs text-sidebar-foreground/40 mt-0.5">{ingredient.tenant.slug}</p>}
            {ingredient.tenant?.id && (
              <Button variant="ghost" size="sm" onClick={() => router.push(`/dashboard/tenants/${ingredient.tenant.id}`)}
                className="mt-2 h-7 gap-1 text-xs text-action hover:text-action/80 px-0">
                View tenant <ExternalLink className="h-3 w-3" />
              </Button>
            )}
          </div>

          {/* Details */}
          <div className="rounded-xl border border-border/60 bg-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Boxes className="h-4 w-4 text-sidebar-foreground/40" />
              <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Details</span>
            </div>
            <DetailRow label="Unit"          value={ingredient.unit} />
            <DetailRow label="Current Stock" value={ingredient.currentStock} />
            <DetailRow label="Reorder Point" value={ingredient.reorderPoint} />
            <DetailRow label="Cost per Unit" value={ingredient.costPerUnit ? `₦${Number(ingredient.costPerUnit).toLocaleString()}` : null} />
            <DetailRow label="Expiry Days"   value={ingredient.expiryDays} />
            <DetailRow label="Added"         value={fmtDate(ingredient.createdAt)} />
          </div>

          {/* Supplier */}
          {ingredient.supplier && (
            <div className="rounded-xl border border-border/60 bg-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Truck className="h-4 w-4 text-sidebar-foreground/40" />
                <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Supplier</span>
              </div>
              <p className="font-semibold text-sidebar-foreground">{ingredient.supplier.name}</p>
              <Button variant="ghost" size="sm" onClick={() => router.push(`/dashboard/suppliers/${ingredient.supplier.id}`)}
                className="mt-2 h-7 gap-1 text-xs text-action hover:text-action/80 px-0">
                View supplier <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
