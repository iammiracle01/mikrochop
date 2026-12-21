// app/dashboard/_components/overview/revenue-chart.tsx
"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { usePlatformRevenue } from "@/lib/hooks/use-platform";

function fmtAmount(n: number) {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `₦${(n / 1_000).toFixed(0)}K`;
  return `₦${n.toFixed(0)}`;
}

export function RevenueChart() {
  const { data, isLoading } = usePlatformRevenue(7);

  if (isLoading || !data) {
    return (
      <Card className="rounded-2xl border-sidebar-border bg-sidebar-accent">
        <CardHeader className="pb-0">
          <h3 className="text-sm font-semibold font-display text-sidebar-foreground">Revenue Overview</h3>
        </CardHeader>
        <CardContent className="pt-6 pb-4 flex items-center justify-center h-52">
          <Loader2 className="h-5 w-5 animate-spin text-sidebar-foreground/30" />
        </CardContent>
      </Card>
    );
  }

  const { labels, revenue, orders } = data;
  const maxValue = Math.max(...revenue, 1);

  const totalRevenue  = revenue.reduce((s, n) => s + n, 0);
  const totalOrders   = orders.reduce((s, n) => s + n, 0);

  return (
    <Card className="rounded-2xl border-sidebar-border bg-sidebar-accent">
      <CardHeader className="pb-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold font-display text-sidebar-foreground">
              Revenue Overview
            </h3>
            <p className="text-xs text-sidebar-foreground/50 mt-0.5">
              Monthly revenue · {totalOrders} orders · {fmtAmount(totalRevenue)} total
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-4 mr-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-action" />
                <span className="text-[11px] text-sidebar-foreground/50">Revenue</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-premium/60" />
                <span className="text-[11px] text-sidebar-foreground/50">Orders</span>
              </div>
            </div>
            <Button
              variant="ghost"
              className="h-8 rounded-xl text-xs text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/80 border border-sidebar-border px-3"
            >
              Last {labels.length} months
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6 pb-4">
        <div className="flex items-end gap-3 sm:gap-5 h-52 px-2">
          {labels.map((month, i) => {
            const revHeight  = ((revenue[i] ?? 0) / maxValue) * 100;
            const maxOrders  = Math.max(...orders, 1);
            const ordHeight  = ((orders[i] ?? 0) / maxOrders) * 60;

            return (
              <div key={month} className="flex-1 flex flex-col items-center gap-2 group">
                <div className="w-full flex items-end justify-center gap-1 h-44">
                  {/* Revenue bar */}
                  <div
                    className="w-full max-w-5 rounded-t-lg bg-action/80 group-hover:bg-action transition-all duration-200 relative"
                    style={{ height: `${revHeight || 2}%` }}
                  >
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Badge className="rounded-lg bg-sidebar text-sidebar-foreground border border-sidebar-border shadow-md text-[10px] px-1.5 py-0.5 whitespace-nowrap">
                        {fmtAmount(revenue[i] ?? 0)}
                      </Badge>
                    </div>
                  </div>
                  {/* Orders bar */}
                  <div
                    className="w-full max-w-5 rounded-t-lg bg-premium/30 group-hover:bg-premium/50 transition-all duration-200"
                    style={{ height: `${ordHeight || 2}%` }}
                  />
                </div>
                <span className="text-[11px] text-sidebar-foreground/40 group-hover:text-sidebar-foreground/70 transition-colors">
                  {month}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
