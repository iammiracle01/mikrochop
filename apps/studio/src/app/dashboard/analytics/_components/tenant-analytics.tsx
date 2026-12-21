"use client";

import { HeroKPI, Sparkline, ComparisonMetric, MetricWithBar } from "./shared";
import { Building2, UserPlus, Activity, TrendingUp } from "lucide-react";
import { usePlatformGrowth, usePlatformStats } from "@/lib/hooks/use-platform";

function periodToMonths(period: string) {
  if (period === "7d")  return 1;
  if (period === "30d") return 1;
  if (period === "90d") return 3;
  if (period === "12m") return 12;
  return 7;
}

export function TenantAnalytics({ period }: { period: string }) {
  const months = periodToMonths(period);
  const { data: growth, isLoading: growthLoading } = usePlatformGrowth(months + 1);
  const { data: stats,  isLoading: statsLoading  } = usePlatformStats();
  const loading = growthLoading || statsLoading;

  const labels  = growth?.labels  ?? [];
  const tenants = growth?.tenants ?? [];

  const currentPeriodNew = tenants.slice(-months).reduce((s, v) => s + v, 0);
  const prevPeriodNew    = tenants.slice(0, tenants.length - months).reduce((s, v) => s + v, 0) || 0;
  const sparkData        = tenants.slice(-30).length ? tenants.slice(-30) : [0];

  const totalTenants    = growth?.totalTenants    ?? stats?.totalTenants    ?? 0;
  const activeTenants   = stats?.activeTenants    ?? 0;
  const suspendedTenants = stats?.suspendedTenants ?? 0;
  const inactiveOrPending = Math.max(0, totalTenants - activeTenants - suspendedTenants);
  const activeRate       = totalTenants > 0 ? Math.round((activeTenants / totalTenants) * 100) : 0;

  const netChange = currentPeriodNew - prevPeriodNew;
  const netChangePct = prevPeriodNew > 0
    ? ((currentPeriodNew - prevPeriodNew) / prevPeriodNew * 100)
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
                <div className="h-10 w-40 rounded bg-sidebar-foreground/8 animate-pulse" />
              </div>
            ) : (
              <HeroKPI
                label="Total Tenants"
                value={totalTenants.toLocaleString()}
                change={`+${currentPeriodNew} this period`}
                trend={currentPeriodNew > 0 ? "up" : "flat"}
              />
            )}
            <div className="flex items-center gap-6 mt-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Active</p>
                <p className="text-lg font-semibold text-growth tabular-nums">
                  {loading ? '—' : activeTenants}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Suspended</p>
                <p className="text-lg font-semibold text-critical tabular-nums">
                  {loading ? '—' : suspendedTenants}
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-8">
            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-2">
              New Signups ({labels.slice(-months).join(', ')})
            </p>
            {loading ? (
              <div className="h-[100px] rounded-xl bg-sidebar-foreground/5 animate-pulse" />
            ) : (
              <Sparkline data={sparkData} color="bg-action" height={100} />
            )}
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: Building2, label: "Total Tenants",  value: totalTenants,    iconBg: "bg-action/10",   iconColor: "text-action"   },
          { icon: Activity,  label: "Active",          value: activeTenants,   iconBg: "bg-growth/10",   iconColor: "text-growth"   },
          { icon: TrendingUp, label: "Suspended",      value: suspendedTenants, iconBg: "bg-critical/10", iconColor: "text-critical" },
          { icon: UserPlus,  label: `New (${period})`, value: currentPeriodNew, iconBg: "bg-premium/10", iconColor: "text-premium"  },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl border border-border/60 bg-card p-4 overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${m.iconBg}`}>
                <m.icon className={`h-3.5 w-3.5 ${m.iconColor}`} />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">{m.label}</span>
            </div>
            <p className="text-xl font-bold font-display text-sidebar-foreground tabular-nums">
              {loading ? '—' : m.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* Health metrics + comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-4">Platform Health</h3>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-8 rounded bg-sidebar-foreground/8 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <MetricWithBar label="Active Rate"   value={activeRate}          maxValue={100} change={`${activeRate}%`}                trend={activeRate > 80 ? "up" : "down"} color="bg-growth" />
              <MetricWithBar label="Suspended"     value={suspendedTenants}    maxValue={Math.max(totalTenants, 1)} change={`${suspendedTenants}`} trend={suspendedTenants === 0 ? "flat" : "down"} color="bg-critical" />
              <MetricWithBar label="Other / Setup" value={inactiveOrPending}   maxValue={Math.max(totalTenants, 1)} change={`${inactiveOrPending}`} trend="flat" color="bg-sidebar-foreground/30" />
              <MetricWithBar label="Net Growth"    value={Math.max(0, netChange)} maxValue={Math.max(currentPeriodNew, 1)} change={`${netChange >= 0 ? '+' : ''}${netChange}`} trend={netChange >= 0 ? "up" : "down"} color="bg-action" />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-2">Period Comparison</h3>
          {loading ? (
            <div className="space-y-0 divide-y divide-border/40">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="py-3 h-12 rounded bg-sidebar-foreground/8 animate-pulse mb-1" />
              ))}
            </div>
          ) : (
            <>
              <ComparisonMetric label="New Signups"    current={currentPeriodNew} previous={Math.max(prevPeriodNew, 0)} />
              <ComparisonMetric label="Active Tenants" current={activeTenants}    previous={Math.max(activeTenants - netChange, 0)} />
              <ComparisonMetric label="Total Tenants"  current={totalTenants}     previous={Math.max(totalTenants - currentPeriodNew, 0)} />
              <ComparisonMetric
                label="Growth Rate"
                current={netChangePct}
                previous={prevPeriodNew > 0 ? ((prevPeriodNew) / Math.max(totalTenants - currentPeriodNew, 1) * 100) : 0}
                format={(n) => `${n.toFixed(1)}%`}
              />
            </>
          )}
        </div>
      </div>

      {/* Monthly new tenant table */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border/60">
          <h3 className="text-sm font-semibold text-sidebar-foreground">Month-by-Month New Tenants</h3>
        </div>
        <div className="p-5">
          {loading ? (
            <div className="space-y-1">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="py-3 h-10 rounded bg-sidebar-foreground/8 animate-pulse" />
              ))}
            </div>
          ) : (
            labels.slice(-Math.min(months, 6)).map((label, i) => {
              const idx = labels.length - Math.min(months, 6) + i;
              const cur = tenants[idx] ?? 0;
              const prv = tenants[idx - 1] ?? cur;
              return <ComparisonMetric key={label} label={label} current={cur} previous={prv} />;
            })
          )}
        </div>
      </div>
    </div>
  );
}
