// app/dashboard/_components/stats-card.tsx
"use client";

import {
  Building2,
  Users,
  LifeBuoy,
  MessageSquare,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge }             from "@/components/ui/badge";
import { Skeleton }           from "@/components/ui/skeleton";
import { usePlatformStats }  from "@/lib/hooks/use-platform";

const CARD_DEFS = [
  {
    key:       "totalTenants",
    label:     "Total Tenants",
    icon:      Building2,
    iconColor: "text-action",
    iconBg:    "bg-action/10",
    format:    (v: number) => v.toLocaleString(),
  },
  {
    key:       "totalUsers",
    label:     "Platform Users",
    icon:      Users,
    iconColor: "text-growth",
    iconBg:    "bg-growth/10",
    format:    (v: number) => v.toLocaleString(),
  },
  {
    key:       "openTickets",
    label:     "Open Tickets",
    icon:      LifeBuoy,
    iconColor: "text-attention",
    iconBg:    "bg-attention/10",
    format:    (v: number) => v.toLocaleString(),
  },
  {
    key:       "totalInquiries",
    label:     "Total Inquiries",
    icon:      MessageSquare,
    iconColor: "text-premium",
    iconBg:    "bg-premium/10",
    format:    (v: number) => v.toLocaleString(),
  },
] as const;

export function StatCards() {
  const { data: stats, isLoading } = usePlatformStats();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {CARD_DEFS.map(({ key, label, icon: Icon, iconColor, iconBg, format }) => (
        <Card
          key={key}
          className="rounded-2xl border-sidebar-border bg-sidebar-accent group hover:border-action/30 transition-colors"
        >
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-sidebar-foreground/50 uppercase tracking-wider">
                {label}
              </span>
              <div className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center`}>
                <Icon className={`w-4 h-4 ${iconColor}`} />
              </div>
            </div>

            {isLoading ? (
              <>
                <Skeleton className="h-8 w-24 mb-2 rounded-lg bg-sidebar-border" />
                <Skeleton className="h-4 w-16 rounded-full bg-sidebar-border" />
              </>
            ) : (
              <>
                <p className="text-2xl font-bold font-display text-sidebar-foreground tracking-tight mb-2">
                  {stats ? format(stats[key] as number) : "—"}
                </p>
                <div className="flex items-center gap-2">
                  <Badge className="rounded-full border-0 text-[10px] h-5 px-1.5 gap-0.5 bg-growth/10 text-growth hover:bg-growth/10">
                    <ArrowUpRight className="w-3 h-3" />
                    Live
                  </Badge>
                  <span className="text-[11px] text-sidebar-foreground/40">from database</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
