"use client";

import { HeroKPI, Sparkline, ComparisonMetric, MetricWithBar } from "./shared";
import { ShoppingCart, TrendingUp, Receipt, BarChart3 } from "lucide-react";
import { usePlatformRevenue } from "@/lib/hooks/use-platform";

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

export function OrderAnalytics({ period }: { period: string }) {
  const months = periodToMonths(period);
  const { data: rev, isLoading } = usePlatformRevenue(months + 1);

  const labels  = rev?.labels  ?? [];
  const orders  = rev?.orders  ?? [];
  const revenue = rev?.revenue ?? [];

  const currentOrders  = orders.slice(-months).reduce((s, v) => s + v, 0);
  const prevOrders     = orders.slice(0, orders.length - months).reduce((s, v) => s + v, 0) || currentOrders * 0.9;
  const currentRevenue = revenue.slice(-months).reduce((s, v) => s + v, 0);
  const prevRevenue    = revenue.slice(0, revenue.length - months).reduce((s, v) => s + v, 0) || currentRevenue * 0.9;
  const sparkData      = orders.slice(-30).length ? orders.slice(-30) : [0];
  const avgOrder       = currentOrders > 0 ? currentRevenue / currentOrders : 0;
  const prevAvgOrder   = prevOrders   > 0 ? prevRevenue   / prevOrders   : avgOrder;
  const maxMonthlyOrd  = Math.max(...orders, 1);

  const pctChange = prevOrders > 0 ? ((currentOrders - prevOrders) / prevOrders * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 overflow-hidden">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 flex flex-col justify-between">
            {isLoading ? (
              <div className="space-y-2">
                <div className="h-4 w-32 rounded bg-sidebar-foreground/8 animate-pulse" />
                <div className="h-10 w-40 rounded bg-sidebar-foreground/8 animate-pulse" />
              </div>
            ) : (
              <HeroKPI
                label={`Orders (${period})`}
                value={currentOrders.toLocaleString()}
                change={`${pctChange >= 0 ? '+' : ''}${pctChange.toFixed(1)}% vs prev`}
                trend={pctChange > 0 ? "up" : pctChange < 0 ? "down" : "flat"}
              />
            )}
            <div className="flex items-center gap-6 mt-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Revenue</p>
                <p className="text-lg font-semibold text-growth tabular-nums">
                  {isLoading ? '—' : fmt(currentRevenue)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Avg Value</p>
                <p className="text-lg font-semibold text-sidebar-foreground/70 tabular-nums">
                  {isLoading ? '—' : fmt(avgOrder)}
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-8">
            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-2">
              Order Trend ({labels.slice(-months).join(', ')})
            </p>
            {isLoading ? (
              <div className="h-[100px] rounded-xl bg-sidebar-foreground/5 animate-pulse" />
            ) : (
              <Sparkline data={sparkData} color="bg-action" height={100} />
            )}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: ShoppingCart, label: "Total Orders",    value: isLoading ? '—' : currentOrders.toLocaleString(),  iconBg: "bg-action/10",            iconColor: "text-action"              },
          { icon: Receipt,      label: "Total Revenue",   value: isLoading ? '—' : fmt(currentRevenue),             iconBg: "bg-growth/10",            iconColor: "text-growth"              },
          { icon: BarChart3,    label: "Avg Order Value", value: isLoading ? '—' : fmt(avgOrder),                   iconBg: "bg-premium/10",           iconColor: "text-premium"             },
          { icon: TrendingUp,   label: "Prev Period",     value: isLoading ? '—' : prevOrders.toLocaleString(),     iconBg: "bg-sidebar-foreground/8", iconColor: "text-sidebar-foreground/50" },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl border border-border/60 bg-card p-4 overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${m.iconBg}`}>
                <m.icon className={`h-3.5 w-3.5 ${m.iconColor}`} />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">{m.label}</span>
            </div>
            <p className="text-xl font-bold font-display text-sidebar-foreground tabular-nums">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Monthly bars + comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-4">Monthly Order Volume</h3>
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-8 rounded bg-sidebar-foreground/8 animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-4">
              {labels.slice(-Math.min(months + 1, 6)).map((label, i) => {
                const idx = labels.length - Math.min(months + 1, 6) + i;
                const ord = orders[idx] ?? 0;
                return (
                  <MetricWithBar
                    key={label}
                    label={`${label} — ${fmt(revenue[idx] ?? 0)}`}
                    value={ord}
                    maxValue={maxMonthlyOrd}
                    change={`${ord} orders`}
                    trend="flat"
                    color="bg-action"
                  />
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-2">Period Comparison</h3>
          {isLoading ? (
            <div className="space-y-1">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="py-3 h-12 rounded bg-sidebar-foreground/8 animate-pulse mb-1" />)}
            </div>
          ) : (
            <>
              <ComparisonMetric label="Total Orders"    current={currentOrders}  previous={Math.round(prevOrders)} />
              <ComparisonMetric label="Total Revenue"   current={currentRevenue} previous={prevRevenue} format={fmt} />
              <ComparisonMetric label="Avg Order Value" current={avgOrder}       previous={prevAvgOrder} format={fmt} />
              <ComparisonMetric
                label="Orders/Day"
                current={parseFloat((currentOrders / Math.max(months * 30, 1)).toFixed(1))}
                previous={parseFloat((prevOrders   / Math.max(months * 30, 1)).toFixed(1))}
                format={(n) => `${n.toFixed(1)}/day`}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
