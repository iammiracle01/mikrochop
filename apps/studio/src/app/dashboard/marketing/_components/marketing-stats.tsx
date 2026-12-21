"use client";

import type { Campaign } from "../_data/marketing";
import {
  Megaphone,
  Eye,
  MousePointer,
  TrendingUp,
} from "lucide-react";

interface StatsProps {
  campaigns: Campaign[];
}

export function MarketingStats({ campaigns }: StatsProps) {
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const totalImpressions = campaigns.reduce((s, c) => s + c.impressions, 0);
  const totalConversions = campaigns.reduce((s, c) => s + c.conversions, 0);
  const totalRevenue = campaigns.reduce((s, c) => s + c.revenueNum, 0);

  const formatNum = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return n.toString();
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border/60">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-action/10">
              <Megaphone className="h-3.5 w-3.5 text-action" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Active</span>
          </div>
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{activeCampaigns}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{campaigns.length} total campaigns</p>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-info/10">
              <Eye className="h-3.5 w-3.5 text-info" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Impressions</span>
          </div>
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{formatNum(totalImpressions)}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">across all campaigns</p>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-premium/10">
              <MousePointer className="h-3.5 w-3.5 text-premium" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Conversions</span>
          </div>
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{formatNum(totalConversions)}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">total conversions</p>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-growth/10">
              <TrendingUp className="h-3.5 w-3.5 text-growth" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Revenue</span>
          </div>
          <p className="text-2xl font-bold font-display text-growth tabular-nums">₦{formatNum(totalRevenue)}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">from campaigns</p>
        </div>
      </div>
    </div>
  );
}