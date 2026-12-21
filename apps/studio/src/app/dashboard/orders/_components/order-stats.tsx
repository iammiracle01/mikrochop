"use client";

import { ShoppingCart, Clock, CheckCircle2, XCircle } from "lucide-react";
import { usePlatformRevenue } from "@/lib/hooks/use-platform";

function Skel() {
  return <div className="h-8 w-20 rounded-lg bg-sidebar-foreground/8 animate-pulse" />;
}

export function OrderStats() {
  const { data, isLoading } = usePlatformRevenue(1);

  const orders  = data?.orders  ?? [];
  const revenue = data?.revenue ?? [];
  const totalOrders  = orders.reduce((s, v) => s + v, 0);
  const totalRevenue = revenue.reduce((s, v) => s + v, 0);
  const avgOrder = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const fmt = (n: number) => n >= 1_000_000 ? `₦${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `₦${(n / 1_000).toFixed(0)}K` : `₦${n}`;

  const stats = [
    { label: "Orders (30d)",   value: totalOrders.toLocaleString(), sub: "this period",       icon: ShoppingCart, iconBg: "bg-action/10",   iconColor: "text-action",   subColor: "text-sidebar-foreground/40" },
    { label: "Revenue (30d)",  value: fmt(totalRevenue),            sub: "this period",       icon: CheckCircle2, iconBg: "bg-growth/10",   iconColor: "text-growth",   subColor: "text-growth"                },
    { label: "Avg Order",      value: fmt(avgOrder),                sub: "per order value",   icon: Clock,        iconBg: "bg-warning/10",  iconColor: "text-warning",  subColor: "text-sidebar-foreground/40" },
    { label: "Months Tracked", value: (orders.length).toString(),   sub: "data available",    icon: XCircle,      iconBg: "bg-premium/10",  iconColor: "text-premium",  subColor: "text-sidebar-foreground/40" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-5 transition-all duration-200 hover:shadow-md hover:border-border"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wider text-sidebar-foreground/50">
                {stat.label}
              </p>
              {isLoading ? <Skel /> : (
                <p className="text-3xl font-bold font-display tracking-tight text-sidebar-foreground tabular-nums">
                  {stat.value}
                </p>
              )}
              <p className={`text-xs font-semibold ${stat.subColor}`}>{stat.sub}</p>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.iconBg}`}>
              <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
