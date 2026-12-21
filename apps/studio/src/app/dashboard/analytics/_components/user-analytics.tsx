"use client";

import { HeroKPI, Sparkline, ComparisonMetric, MetricWithBar } from "./shared";
import { Users, UserPlus, Activity, UserCheck } from "lucide-react";
import { usePlatformGrowth, usePlatformStats } from "@/lib/hooks/use-platform";

function periodToMonths(period: string) {
  if (period === "7d")  return 1;
  if (period === "30d") return 1;
  if (period === "90d") return 3;
  if (period === "12m") return 12;
  return 7;
}

export function UserAnalytics({ period }: { period: string }) {
  const months = periodToMonths(period);
  const { data: growth, isLoading: growthLoading } = usePlatformGrowth(months + 1);
  const { data: stats,  isLoading: statsLoading  } = usePlatformStats();
  const loading = growthLoading || statsLoading;

  const labels = growth?.labels ?? [];
  const users  = growth?.users  ?? [];

  const currentNew = users.slice(-months).reduce((s, v) => s + v, 0);
  const prevNew    = users.slice(0, users.length - months).reduce((s, v) => s + v, 0) || 0;
  const sparkData  = users.slice(-30).length ? users.slice(-30) : [0];
  const totalUsers = growth?.totalUsers ?? stats?.totalUsers ?? 0;
  const maxMonthly = Math.max(...users, 1);

  const pctChange = prevNew > 0 ? ((currentNew - prevNew) / prevNew * 100) : 0;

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
                label="Total Users"
                value={totalUsers.toLocaleString()}
                change={`+${currentNew} new (${period})`}
                trend={currentNew > 0 ? "up" : "flat"}
              />
            )}
            <div className="flex items-center gap-6 mt-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">This Period</p>
                <p className="text-lg font-semibold text-premium tabular-nums">
                  {loading ? '—' : `+${currentNew}`}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">vs Prev</p>
                <p className={`text-lg font-semibold tabular-nums ${pctChange >= 0 ? 'text-growth' : 'text-critical'}`}>
                  {loading ? '—' : `${pctChange >= 0 ? '+' : ''}${pctChange.toFixed(1)}%`}
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-8">
            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-2">
              User Signups ({labels.slice(-months).join(', ')})
            </p>
            {loading ? (
              <div className="h-[100px] rounded-xl bg-sidebar-foreground/5 animate-pulse" />
            ) : (
              <Sparkline data={sparkData} color="bg-premium" height={100} />
            )}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: Users,     label: "Total Users",     value: loading ? '—' : totalUsers.toLocaleString(),   iconBg: "bg-premium/10",           iconColor: "text-premium"              },
          { icon: UserPlus,  label: `New (${period})`,  value: loading ? '—' : `+${currentNew}`,              iconBg: "bg-action/10",            iconColor: "text-action"               },
          { icon: Activity,  label: "Prev Period",      value: loading ? '—' : `+${prevNew}`,                 iconBg: "bg-sidebar-foreground/8", iconColor: "text-sidebar-foreground/50" },
          { icon: UserCheck, label: "Growth Rate",      value: loading ? '—' : `${pctChange.toFixed(1)}%`,   iconBg: pctChange >= 0 ? "bg-growth/10" : "bg-critical/10", iconColor: pctChange >= 0 ? "text-growth" : "text-critical" },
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

      {/* Monthly signups + comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-4">Monthly Signup Volume</h3>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-8 rounded bg-sidebar-foreground/8 animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-4">
              {labels.slice(-Math.min(months + 1, 6)).map((label, i) => {
                const idx = labels.length - Math.min(months + 1, 6) + i;
                const u   = users[idx] ?? 0;
                return (
                  <MetricWithBar
                    key={label}
                    label={label}
                    value={u}
                    maxValue={maxMonthly}
                    change={`${u} new users`}
                    trend="flat"
                    color="bg-premium"
                  />
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-2">Period Comparison</h3>
          {loading ? (
            <div className="space-y-1">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="py-3 h-12 rounded bg-sidebar-foreground/8 animate-pulse mb-1" />)}
            </div>
          ) : (
            <>
              <ComparisonMetric label="New Signups" current={currentNew} previous={Math.max(prevNew, 0)} />
              <ComparisonMetric label="Total Users"  current={totalUsers} previous={Math.max(totalUsers - currentNew, 0)} />
              <ComparisonMetric
                label="Signups/Day"
                current={parseFloat((currentNew / Math.max(months * 30, 1)).toFixed(2))}
                previous={parseFloat((prevNew   / Math.max(months * 30, 1)).toFixed(2))}
                format={(n) => `${n.toFixed(1)}/day`}
              />
              <ComparisonMetric
                label="Growth Rate"
                current={parseFloat(pctChange.toFixed(1))}
                previous={prevNew > 0 ? parseFloat((((prevNew) / Math.max(totalUsers - currentNew, 1)) * 100).toFixed(1)) : 0}
                format={(n) => `${n.toFixed(1)}%`}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
