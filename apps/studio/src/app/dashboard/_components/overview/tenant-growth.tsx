// app/dashboard/_components/overview/tenant-growth.tsx
"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { usePlatformGrowth } from "@/lib/hooks/use-platform";

function buildSparkline(data: number[], width = 100, height = 40) {
  if (!data || data.length < 2) {
    return { linePath: "", areaPath: "", points: [] as { x: number; y: number }[] };
  }
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min;
  const points = data.map((val, i) => ({
    x: (i / (data.length - 1)) * width,
    y: range === 0 ? height / 2 : height - ((val - min) / range) * (height - 4),
  }));
  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  return { linePath, areaPath, points };
}

export function TenantGrowth() {
  const { data, isLoading } = usePlatformGrowth(7);

  if (isLoading || !data) {
    return (
      <Card className="h-full rounded-2xl border-sidebar-border bg-sidebar-accent flex flex-col">
        <CardHeader className="pb-0">
          <h3 className="text-sm font-semibold font-display text-sidebar-foreground">Tenant Growth</h3>
        </CardHeader>
        <CardContent className="pt-4 flex-1 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-sidebar-foreground/30" />
        </CardContent>
      </Card>
    );
  }

  const { labels, tenants, totalTenants } = data;
  const { linePath, areaPath, points } = buildSparkline(tenants);

  const totalAdded    = tenants.reduce((s, n) => s + n, 0);
  const deltas        = tenants.slice(1).map((v, i) => v - tenants[i]);
  const bestDelta     = deltas.length ? Math.max(...deltas) : 0;
  const bestMonthIdx  = deltas.findIndex((d) => d === bestDelta) + 1;
  const bestMonth     = labels[bestMonthIdx] ?? labels[0] ?? "";
  const avgGrowth     = tenants.length > 0 ? totalAdded / tenants.length : 0;
  const nextMilestone = Math.ceil((totalTenants + 1) / 50) * 50;
  const remaining     = nextMilestone - totalTenants;
  const milestoneProgress = Math.min((totalTenants / nextMilestone) * 100, 100);
  const startNew      = tenants[0] ?? 0;
  const endNew        = tenants[tenants.length - 1] ?? 0;
  const pctChange     = startNew > 0 ? Math.round(((endNew - startNew) / startNew) * 100) : 0;

  return (
    <Card className="h-full rounded-2xl border-sidebar-border bg-sidebar-accent flex flex-col">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold font-display text-sidebar-foreground">
            Tenant Growth
          </h3>
          <Badge className="rounded-full border-0 text-[10px] h-5 px-1.5 bg-growth/10 text-growth hover:bg-growth/10 gap-0.5">
            {pctChange >= 0 ? "+" : ""}{pctChange}%
          </Badge>
        </div>
        <p className="text-xs text-sidebar-foreground/50 mt-0.5">
          New tenants over {labels.length} months
        </p>
      </CardHeader>

      <CardContent className="pt-4 flex-1 flex flex-col">
        {/* Sparkline */}
        <div className="mb-4">
          <svg viewBox="0 0 100 40" className="w-full h-20" preserveAspectRatio="none">
            <defs>
              <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   className="[stop-color:var(--growth)]" stopOpacity="0.2" />
                <stop offset="100%" className="[stop-color:var(--growth)]" stopOpacity="0"   />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#growthGrad)" />
            <path
              d={linePath}
              fill="none"
              className="stroke-growth"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {points.length > 0 && (
              <circle
                cx={points[points.length - 1].x}
                cy={points[points.length - 1].y}
                r="2.5"
                className="fill-growth"
              />
            )}
          </svg>
        </div>

        {/* Month labels */}
        <div className="flex justify-between px-1">
          {labels.map((m) => (
            <span key={m} className="text-[10px] text-sidebar-foreground/35">{m}</span>
          ))}
        </div>

        <div className="mt-auto space-y-3 pt-4">
          {/* Summary row */}
          <div className="flex items-center justify-between pt-3 border-t border-sidebar-border/50">
            <div>
              <p className="text-[11px] text-sidebar-foreground/40">New (period)</p>
              <p className="text-sm font-semibold text-sidebar-foreground tabular-nums">{totalAdded}</p>
            </div>
            <div className="text-center">
              <p className="text-[11px] text-sidebar-foreground/40">Total</p>
              <p className="text-sm font-semibold text-sidebar-foreground tabular-nums">{totalTenants}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-sidebar-foreground/40">Best month</p>
              <p className="text-sm font-semibold text-growth tabular-nums">{bestMonth} (+{bestDelta})</p>
            </div>
          </div>

          {/* Milestone progress */}
          <div className="rounded-xl border border-sidebar-border/60 bg-sidebar/40 p-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium uppercase tracking-wide text-sidebar-foreground/45">
                Next milestone
              </p>
              <span className="text-xs font-semibold text-sidebar-foreground tabular-nums">
                {totalTenants}/{nextMilestone}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-sidebar-border/50">
              <div
                className="h-full rounded-full bg-growth transition-all"
                style={{ width: `${milestoneProgress}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-sidebar-foreground/45">
              {remaining > 0
                ? `${remaining} more tenants to reach ${nextMilestone}`
                : "Milestone reached"}
            </p>
          </div>

          {/* Extra insights */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-sidebar-border/50 bg-sidebar/30 p-3">
              <p className="text-[11px] text-sidebar-foreground/40">Avg / month</p>
              <p className="mt-1 text-sm font-semibold text-sidebar-foreground tabular-nums">
                +{avgGrowth.toFixed(1)}
              </p>
            </div>
            <div className="rounded-xl border border-sidebar-border/50 bg-sidebar/30 p-3">
              <p className="text-[11px] text-sidebar-foreground/40">Best month</p>
              <p className="mt-1 text-sm font-semibold text-growth tabular-nums">
                {bestMonth} (+{bestDelta})
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
