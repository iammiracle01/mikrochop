"use client";

import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, ExternalLink, EyeOff, Trash2, MoreHorizontal,
  Building2, Tag, ShoppingCart, Star, Clock, Hash, Copy,
} from "lucide-react";
import { Badge }     from "@/components/ui/badge";
import { Button }    from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProduct } from "@/lib/hooks/use-platform";

function fmtMoney(n: number)  { return `₦${Number(n).toLocaleString()}`; }
function fmtDate(iso?: string) {
  if (!iso) return "—";
  try { return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(iso)); }
  catch { return "—"; }
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-sidebar-accent/40 ${className}`} />;
}

const statusStyles: Record<string, string> = {
  ACTIVE:        "bg-growth/10 text-growth border-growth/20",
  OUT_OF_STOCK:  "bg-critical/10 text-critical border-critical/20",
  INACTIVE:      "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
  DRAFT:         "bg-warning/10 text-warning border-warning/20",
};

const statusLabels: Record<string, string> = {
  ACTIVE: "Active", OUT_OF_STOCK: "Out of Stock", INACTIVE: "Hidden", DRAFT: "Draft",
};

export default function ProductDetailPage() {
  const params    = useParams();
  const router    = useRouter();
  const productId = params.id as string;

  const { data: product, isLoading, isError } = useProduct(productId);

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter max-w-5xl">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <SkeletonBlock className="h-14 w-14 rounded-2xl" />
          <div className="space-y-2">
            <SkeletonBlock className="h-7 w-56" />
            <SkeletonBlock className="h-4 w-32" />
          </div>
        </div>
        <SkeletonBlock className="h-28 rounded-2xl" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonBlock key={i} className="h-20 rounded-2xl" />)}
        </div>
        <SkeletonBlock className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-sidebar-foreground/40">
        <p className="text-lg font-medium">Product not found</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-4 gap-2 rounded-xl">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>
    );
  }

  const status     = (product.status ?? "ACTIVE").toUpperCase();
  const price      = Number(product.price ?? 0);
  const tenantId   = product.tenant?.id   ?? product.tenantId ?? "";
  const tenantName = product.tenant?.name ?? "—";
  const category   = product.category?.name ?? "Uncategorised";
  const orders     = product._count?.orderItems ?? 0;
  const reviews    = 0;
  const imgUrl     = product.images?.[0]?.url ?? null;

  return (
    <div className="space-y-6 page-enter max-w-5xl">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}
            className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl overflow-hidden bg-action/10 text-lg font-bold text-action">
              {imgUrl
                ? <img src={imgUrl} alt={product.name} className="h-full w-full object-cover" />
                : product.name?.charAt(0).toUpperCase() ?? "P"}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">{product.name}</h1>
                <Badge className={`rounded-full border text-[11px] ${statusStyles[status] ?? ""}`}>
                  {statusLabels[status] ?? status}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-sm text-sidebar-foreground/50">
                <span className="font-mono text-xs">{product.id}</span>
                <button onClick={() => navigator.clipboard.writeText(product.id)}
                  className="text-sidebar-foreground/30 hover:text-sidebar-foreground transition-colors">
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          <Button variant="outline" onClick={() => router.push(`/dashboard/tenants/${tenantId}`)}
            className="gap-2 rounded-xl border-border/60 h-9 px-3 text-sm">
            <ExternalLink className="h-3.5 w-3.5" /> View Tenant
          </Button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-border/60 focus-visible:ring-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer">
                <EyeOff className="h-3.5 w-3.5" /> Hide Product
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-border/60" />
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer">
                <Trash2 className="h-3.5 w-3.5" /> Delete Product
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Price hero */}
      <div className="rounded-2xl border border-action/20 bg-action/5 p-6 text-center">
        <p className="text-xs font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Price</p>
        <p className="text-4xl font-bold font-display text-sidebar-foreground tabular-nums">{fmtMoney(price)}</p>
        <p className="text-xs text-sidebar-foreground/40 mt-1">NGN</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { icon: ShoppingCart, label: "Total Orders", value: orders.toLocaleString(), iconBg: "bg-action/10",   iconColor: "text-action" },
          { icon: Star,         label: "Reviews",       value: reviews > 0 ? `${reviews}` : "—",                iconBg: "bg-warning/10",  iconColor: "text-warning" },
          { icon: Tag,          label: "Category",      value: category,                                         iconBg: "bg-premium/10",  iconColor: "text-premium" },
          { icon: Building2,    label: "Tenant",        value: tenantName,                                        iconBg: "bg-info/10",     iconColor: "text-info" },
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

      {/* Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card">
          <div className="px-5 py-4 border-b border-border/60">
            <h2 className="text-sm font-semibold text-sidebar-foreground">Product Details</h2>
          </div>
          <div className="p-5 space-y-4">
            {[
              { icon: Hash,      label: "Product ID", value: product.id, mono: true },
              { icon: Building2, label: "Tenant",     value: tenantName },
              { icon: Tag,       label: "Category",   value: category },
              { icon: Clock,     label: "Created",    value: fmtDate(product.createdAt) },
              { icon: Clock,     label: "Updated",    value: fmtDate(product.updatedAt) },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50">
                    <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                  </div>
                  <span className="text-xs text-sidebar-foreground/50">{item.label}</span>
                </div>
                <span className={`text-sm font-medium text-sidebar-foreground/80 truncate max-w-40 ${(item as any).mono ? "font-mono text-xs" : ""}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          {product.description && (
            <div className="rounded-2xl border border-border/60 bg-card">
              <div className="px-5 py-4 border-b border-border/60">
                <h2 className="text-sm font-semibold text-sidebar-foreground">Description</h2>
              </div>
              <div className="p-5">
                <p className="text-sm text-sidebar-foreground/70 leading-relaxed">{product.description}</p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Quick Actions</h2>
            </div>
            <div className="p-4 space-y-2">
              <Button variant="outline" onClick={() => router.push(`/dashboard/tenants/${tenantId}`)}
                className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <ExternalLink className="h-4 w-4" /> View Tenant
              </Button>
              <Separator className="my-2 bg-border/60" />
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-warning/30 h-10 text-sm text-warning hover:bg-warning/10">
                <EyeOff className="h-4 w-4" /> Hide Product
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-critical/30 h-10 text-sm text-critical hover:bg-critical/10">
                <Trash2 className="h-4 w-4" /> Delete Product
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
