"use client";

import {
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";

/* ── Hero KPI — large number with prominent trend ── */
export function HeroKPI({
  label, value, change, trend, prefix,
}: {
  label: string; value: string; change: string;
  trend: "up" | "down" | "flat"; prefix?: string;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wider text-sidebar-foreground/40 mb-1">{label}</p>
      <div className="flex items-baseline gap-3">
        <p className="text-4xl font-bold font-display tracking-tight text-sidebar-foreground tabular-nums">
          {prefix}{value}
        </p>
        <div className={`flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold ${
          trend === "up" ? "bg-growth/10 text-growth" :
          trend === "down" ? "bg-critical/10 text-critical" :
          "bg-sidebar-foreground/10 text-sidebar-foreground/50"
        }`}>
          {trend === "up" && <ArrowUpRight className="h-3 w-3" />}
          {trend === "down" && <ArrowDownRight className="h-3 w-3" />}
          {trend === "flat" && <Minus className="h-3 w-3" />}
          {change}
        </div>
      </div>
    </div>
  );
}

/* ── Compact metric with mini bar ── */
export function MetricWithBar({
  label, value, maxValue, change, trend, color = "bg-action",
}: {
  label: string; value: number; maxValue: number;
  change: string; trend: "up" | "down" | "flat"; color?: string;
}) {
  const pct = maxValue > 0 ? (value / maxValue) * 100 : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-sidebar-foreground/60">{label}</span>
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-bold text-sidebar-foreground tabular-nums">{value.toLocaleString()}</span>
          <span className={`text-[10px] font-medium ${
            trend === "up" ? "text-growth" : trend === "down" ? "text-critical" : "text-sidebar-foreground/30"
          }`}>{change}</span>
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full bg-sidebar-foreground/8 overflow-hidden">
        <div className={`h-1.5 rounded-full ${color} transition-all duration-500`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  );
}

/* ── Donut-style breakdown ── */
export function DonutBreakdown({
  title, items, centerLabel, centerValue,
}: {
  title: string;
  items: { label: string; value: number; color: string; formatted: string }[];
  centerLabel: string; centerValue: string;
}) {
  const total = items.reduce((s, i) => s + Math.abs(i.value), 0);
  let cumulative = 0;

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
      <h3 className="text-sm font-semibold text-sidebar-foreground mb-5">{title}</h3>

      <div className="flex items-center gap-6">
        {/* Visual donut */}
        <div className="relative shrink-0">
          <svg width="120" height="120" viewBox="0 0 120 120" className="transform -rotate-90">
            {items.map((item) => {
              const pct = total > 0 ? (Math.abs(item.value) / total) * 100 : 0;
              const dashArray = `${pct * 3.14} ${314 - pct * 3.14}`;
              const dashOffset = -(cumulative * 3.14);
              cumulative += pct;
              return (
                <circle
                  key={item.label}
                  cx="60" cy="60" r="50"
                  fill="none"
                  strokeWidth="12"
                  className={item.color.replace("bg-", "stroke-")}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-lg font-bold font-display text-sidebar-foreground tabular-nums">{centerValue}</p>
            <p className="text-[10px] text-sidebar-foreground/40">{centerLabel}</p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-2.5 min-w-0">
          {items.map((item) => {
            const pct = total > 0 ? ((Math.abs(item.value) / total) * 100).toFixed(0) : "0";
            return (
              <div key={item.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`h-2.5 w-2.5 rounded-full shrink-0 ${item.color}`} />
                  <span className="text-xs text-sidebar-foreground/60 truncate">{item.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-medium text-sidebar-foreground/80 tabular-nums">{item.formatted}</span>
                  <span className="text-[10px] text-sidebar-foreground/30 w-8 text-right">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── Comparison metric — current vs previous ── */
export function ComparisonMetric({
  label, current, previous, format,
}: {
  label: string; current: number; previous: number;
  format?: (n: number) => string;
}) {
  const fmt = format ?? ((n: number) => n.toLocaleString());
  const change = previous > 0 ? ((current - previous) / previous * 100) : 0;
  const trend = current > previous ? "up" : current < previous ? "down" : "flat";

  return (
    <div className="flex items-center justify-between py-3 border-b border-border/40 last:border-0">
      <span className="text-sm text-sidebar-foreground/60">{label}</span>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-semibold text-sidebar-foreground tabular-nums">{fmt(current)}</p>
          <p className="text-[10px] text-sidebar-foreground/30 tabular-nums">was {fmt(previous)}</p>
        </div>
        <div className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
          trend === "up" ? "bg-growth/10 text-growth" :
          trend === "down" ? "bg-critical/10 text-critical" :
          "bg-sidebar-foreground/10 text-sidebar-foreground/40"
        }`}>
          {trend === "up" && <ArrowUpRight className="h-2.5 w-2.5" />}
          {trend === "down" && <ArrowDownRight className="h-2.5 w-2.5" />}
          {trend === "flat" && <Minus className="h-2.5 w-2.5" />}
          {Math.abs(change).toFixed(1)}%
        </div>
      </div>
    </div>
  );
}

/* ── Inline sparkline using bars ── */
export function Sparkline({ data, color = "bg-action", height = 32 }: {
  data: number[]; color?: string; height?: number;
}) {
  const max = Math.max(...data, 1);

  return (
    <div className="flex items-end gap-px" style={{ height }}>
      {data.map((val, i) => (
        <div
          key={i}
          className={`${color} rounded-t-sm opacity-70 hover:opacity-100 transition-opacity flex-1`}
          style={{ height: `${(val / max) * 100}%`, minWidth: 2 }}
        />
      ))}
    </div>
  );
}

/* ── Ranking row — compact ── */
export function RankRow({
  rank, name, value, subtitle, maxValue, color = "bg-action/60",
}: {
  rank: number; name: string; value: string; subtitle?: string;
  maxValue: number; color?: string;
}) {
  const numVal = parseFloat(value.replace(/[^0-9.]/g, "")) || 0;
  const pct = maxValue > 0 ? (numVal / maxValue) * 100 : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] font-bold text-sidebar-foreground/25 w-4 text-right tabular-nums shrink-0">{rank}</span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">{name}</p>
            {subtitle && <p className="text-[11px] text-sidebar-foreground/40">{subtitle}</p>}
          </div>
        </div>
        <span className="text-sm font-bold text-sidebar-foreground tabular-nums shrink-0">{value}</span>
      </div>
      <div className="pl-6.5">
        <div className="h-1 w-full rounded-full bg-sidebar-foreground/8 overflow-hidden">
          <div className={`h-1 rounded-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}