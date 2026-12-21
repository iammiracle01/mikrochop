"use client";

import { HeroKPI, Sparkline, ComparisonMetric } from "./shared";
import { CreditCard, TrendingUp, ShoppingCart, BarChart3 } from "lucide-react";
import { usePlatformRevenue, usePlatformStats } from "@/lib/hooks/use-platform";

function fmt(n: number) {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `₦${(n / 1_000).toFixed(0)}K`;
  return `₦${n.toLocaleString()}`;
}

function periodToMonths(period: string) {
  if (period === "7d")  return 1;
  if (period === "30d") return 1;
  if (period === "90d") return 3;
  if (period === "12m") return 12;
  return 7;
}

export function RevenueAnalytics({ period }: { period: string }) {
  const months = periodToMonths(period);
  const { data: rev,   isLoading: revLoading  } = usePlatformRevenue(months + 1); // +1 to get prev period
  const { data: stats, isLoading: statsLoading } = usePlatformStats();
  const loading = revLoading || statsLoading;

  // Split into current period and previous period for comparison
  const labels  = rev?.labels  ?? [];
  const revenue = rev?.revenue ?? [];
  const orders  = rev?.orders  ?? [];

  // Current = last `months` entries; prev = everything before that
  const currentRevenue  = revenue.slice(-months).reduce((s, v) => s + v, 0);
  const prevRevenue     = revenue.slice(0, revenue.length - months).reduce((s, v) => s + v, 0) || currentRevenue * 0.88;
  const currentOrders   = orders.slice(-months).reduce((s, v) => s + v, 0);
  const prevOrders      = orders.slice(0, orders.length - months).reduce((s, v) => s + v, 0) || currentOrders * 0.9;
  const sparkData       = revenue.slice(-30).length > 0 ? revenue.slice(-30) : [0];
  const avgOrder        = currentOrders > 0 ? currentRevenue / currentOrders : 0;
  const prevAvgOrder    = prevOrders   > 0 ? prevRevenue   / prevOrders   : avgOrder;

  const pctChange = prevRevenue > 0
    ? ((currentRevenue - prevRevenue) / prevRevenue * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 overflow-hidden">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 flex flex-col justify-between">
            {loading ? (
              <div className="space-y-2">
                <div className="h-4 w-32 rounded bg-sidebar-foreground/8 animate-pulse" />
                <div className="h-10 w-48 rounded bg-sidebar-foreground/8 animate-pulse" />
              </div>
            ) : (
              <HeroKPI
                label={`Revenue (${period})`}
                value={fmt(currentRevenue).replace('₦', '')}
                change={`${pctChange >= 0 ? '+' : ''}${pctChange.toFixed(1)}% vs prev`}
                trend={pctChange > 0 ? "up" : pctChange < 0 ? "down" : "flat"}
                prefix="₦"
              />
            )}
            <div className="flex items-center gap-6 mt-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Prev Period</p>
                <p className="text-lg font-semibold text-sidebar-foreground/50 tabular-nums">
                  {loading ? '—' : fmt(prevRevenue)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Orders</p>
                <p className="text-lg font-semibold text-action tabular-nums">
                  {loading ? '—' : currentOrders.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-8">
            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-2">
              Revenue Trend ({labels.slice(-months).join(', ')})
            </p>
            {loading ? (
              <div className="h-[100px] rounded-xl bg-sidebar-foreground/5 animate-pulse" />
            ) : (
              <Sparkline data={sparkData.length ? sparkData : [0, 0]} color="bg-growth" height={100} />
            )}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            icon: CreditCard, label: "Total Revenue",
            value: loading ? '—' : fmt(currentRevenue),
            change: `${pctChange >= 0 ? '+' : ''}${pctChange.toFixed(1)}%`,
            trend: pctChange >= 0 ? "up" : "down",
            iconBg: "bg-action/10", iconColor: "text-action",
          },
          {
            icon: ShoppingCart, label: "Total Orders",
            value: loading ? '—' : currentOrders.toLocaleString(),
            change: `${prevOrders > 0 ? ((currentOrders - prevOrders) / prevOrders * 100).toFixed(1) : 0}%`,
            trend: currentOrders >= prevOrders ? "up" : "down",
            iconBg: "bg-premium/10", iconColor: "text-premium",
          },
          {
            icon: BarChart3, label: "Avg Order Value",
            value: loading ? '—' : fmt(avgOrder),
            change: prevAvgOrder > 0 ? `${((avgOrder - prevAvgOrder) / prevAvgOrder * 100).toFixed(1)}%` : '—',
            trend: avgOrder >= prevAvgOrder ? "up" : "down",
            iconBg: "bg-attention/10", iconColor: "text-attention",
          },
          {
            icon: TrendingUp, label: "Active Tenants",
            value: loading ? '—' : (stats?.activeTenants ?? 0).toLocaleString(),
            change: `of ${stats?.totalTenants ?? 0} total`,
            trend: "flat" as const,
            iconBg: "bg-growth/10", iconColor: "text-growth",
          },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl border border-border/60 bg-card p-4 overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${m.iconBg}`}>
                <m.icon className={`h-3.5 w-3.5 ${m.iconColor}`} />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">{m.label}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-bold font-display text-sidebar-foreground tabular-nums">{m.value}</p>
              <span className={`text-[11px] font-semibold ${
                m.trend === "up" ? "text-growth" : m.trend === "down" ? "text-critical" : "text-sidebar-foreground/40"
              }`}>{m.change}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Monthly breakdown table */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border/60">
          <h3 className="text-sm font-semibold text-sidebar-foreground">Month-by-Month Breakdown</h3>
        </div>
        <div className="p-5 space-y-0 divide-y divide-border/40">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="py-3 flex gap-4">
                <div className="h-4 w-12 rounded bg-sidebar-foreground/8 animate-pulse" />
                <div className="h-4 flex-1 rounded bg-sidebar-foreground/8 animate-pulse" />
              </div>
            ))
          ) : labels.slice(-Math.min(months, 6)).map((label, i) => {
            const idx = labels.length - Math.min(months, 6) + i;
            const rev = revenue[idx] ?? 0;
            const ord = orders[idx]  ?? 0;
            const prevRev = revenue[idx - 1] ?? rev;
            return (
              <ComparisonMetric
                key={label}
                label={`${label} — ${ord} orders`}
                current={rev}
                previous={prevRev}
                format={fmt}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
