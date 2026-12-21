"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

interface StatsProps {
  totalInflow: number;
  totalOutflow: number;
  pendingCount: number;
  failedCount: number;
  totalCount: number;
}

export function TransactionStats({ totalInflow, totalOutflow, pendingCount, failedCount, totalCount }: StatsProps) {
  const netFlow = totalInflow - totalOutflow;
  const formatAmount = (n: number) => {
    if (n >= 1000000) return `₦${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `₦${(n / 1000).toFixed(0)}K`;
    return `₦${n}`;
  };

  return (
    <div className="space-y-4">
      {/* Flow bar */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border/60">
          {/* Inflow */}
          <div className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-growth/10">
                <ArrowDownLeft className="h-4 w-4 text-growth" />
              </div>
              <span className="text-xs font-medium uppercase tracking-wider text-sidebar-foreground/50">Inflow</span>
            </div>
            <p className="text-2xl font-bold font-display text-growth tabular-nums">{formatAmount(totalInflow)}</p>
          </div>

          {/* Outflow */}
          <div className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-critical/10">
                <ArrowUpRight className="h-4 w-4 text-critical" />
              </div>
              <span className="text-xs font-medium uppercase tracking-wider text-sidebar-foreground/50">Outflow</span>
            </div>
            <p className="text-2xl font-bold font-display text-critical tabular-nums">{formatAmount(totalOutflow)}</p>
          </div>

          {/* Net */}
          <div className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-action/10">
                <TrendingUp className="h-4 w-4 text-action" />
              </div>
              <span className="text-xs font-medium uppercase tracking-wider text-sidebar-foreground/50">Net Flow</span>
            </div>
            <p className={`text-2xl font-bold font-display tabular-nums ${netFlow >= 0 ? "text-growth" : "text-critical"}`}>
              {netFlow >= 0 ? "+" : ""}{formatAmount(Math.abs(netFlow))}
            </p>
          </div>
        </div>

        {/* Flow bar visual */}
        <div className="px-5 pb-4">
          <div className="h-2 rounded-full bg-sidebar-foreground/10 overflow-hidden flex">
            <div className="h-full bg-growth rounded-l-full transition-all" style={{ width: `${(totalInflow / (totalInflow + totalOutflow)) * 100}%` }} />
            <div className="h-full bg-critical rounded-r-full transition-all" style={{ width: `${(totalOutflow / (totalInflow + totalOutflow)) * 100}%` }} />
          </div>
        </div>
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border/60 bg-card px-4 py-3 flex items-center gap-3">
          <span className="text-lg font-bold font-display text-sidebar-foreground tabular-nums">{totalCount}</span>
          <span className="text-xs text-sidebar-foreground/50">Total</span>
        </div>
        <div className="rounded-xl border border-warning/20 bg-warning/5 px-4 py-3 flex items-center gap-3">
          <Clock className="h-4 w-4 text-warning" />
          <span className="text-lg font-bold font-display text-sidebar-foreground tabular-nums">{pendingCount}</span>
          <span className="text-xs text-warning/70">Pending</span>
        </div>
        <div className="rounded-xl border border-critical/20 bg-critical/5 px-4 py-3 flex items-center gap-3">
          <AlertCircle className="h-4 w-4 text-critical" />
          <span className="text-lg font-bold font-display text-sidebar-foreground tabular-nums">{failedCount}</span>
          <span className="text-xs text-critical/70">Failed</span>
        </div>
      </div>
    </div>
  );
}