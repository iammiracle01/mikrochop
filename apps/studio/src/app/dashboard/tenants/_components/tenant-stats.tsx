"use client";

import { Building2, CheckCircle2, PauseCircle, Clock } from "lucide-react";
import { usePlatformStats } from "@/lib/hooks/use-platform";

function Skel() {
  return <div className="h-8 w-20 rounded-lg bg-sidebar-foreground/8 animate-pulse" />;
}

export function TenantStats() {
  const { data, isLoading } = usePlatformStats();

  const total     = data?.totalTenants     ?? 0;
  const active    = data?.activeTenants    ?? 0;
  const suspended = data?.suspendedTenants ?? 0;
  const other     = Math.max(0, total - active - suspended);
  const activePct = total > 0 ? ((active / total) * 100).toFixed(1) : '0';

  const stats = [
    { label: "Total Tenants", value: total,     sub: "on the platform",                     icon: Building2,   iconBg: "bg-action/10",   iconColor: "text-action",   subColor: "text-sidebar-foreground/40" },
    { label: "Active",        value: active,    sub: `${activePct}% of total`,              icon: CheckCircle2,iconBg: "bg-growth/10",   iconColor: "text-growth",   subColor: "text-growth"                },
    { label: "Suspended",     value: suspended, sub: suspended > 0 ? "needs review" : "none suspended", icon: PauseCircle, iconBg: "bg-critical/10", iconColor: "text-critical", subColor: suspended > 0 ? "text-critical" : "text-sidebar-foreground/40" },
    { label: "Other / Setup", value: other,     sub: "pending or inactive",                 icon: Clock,       iconBg: "bg-warning/10",  iconColor: "text-warning",  subColor: "text-warning"               },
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
                  {stat.value.toLocaleString()}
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
