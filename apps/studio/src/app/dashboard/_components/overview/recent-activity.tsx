"use client";

import {
  Building2, UserPlus, CreditCard,
  MessageSquare, ShoppingCart, Settings, Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge }   from "@/components/ui/badge";
import { Button }  from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuditLogs } from "@/lib/hooks/use-platform";
import { useRouter } from "next/navigation";
import { useMemo } from "react";

// ── Map audit entity/action → icon + colour ────────────────────────────────

const entityIconMap: Record<string, React.ElementType> = {
  TENANT:  Building2,
  USER:    UserPlus,
  ORDER:   ShoppingCart,
  PAYMENT: CreditCard,
  TICKET:  MessageSquare,
  INQUIRY: MessageSquare,
  SYSTEM:  Settings,
};

const actionColorMap: Record<string, { icon: string; badge: string | null; label: string | null }> = {
  CREATE:     { icon: "text-growth",    badge: "bg-growth/10 text-growth",    label: "New" },
  UPDATE:     { icon: "text-action",    badge: null,                           label: null },
  DELETE:     { icon: "text-critical",  badge: "bg-critical/10 text-critical", label: "Deleted" },
  SUSPEND:    { icon: "text-warning",   badge: "bg-warning/10 text-warning",   label: "Suspended" },
  REACTIVATE: { icon: "text-growth",    badge: "bg-growth/10 text-growth",     label: "Reactivated" },
  LOGIN:      { icon: "text-info",      badge: null,                           label: null },
  ESCALATE:   { icon: "text-attention", badge: "bg-attention/10 text-attention", label: "Urgent" },
  RESOLVE:    { icon: "text-growth",    badge: "bg-growth/10 text-growth",     label: "Resolved" },
};

function fmtRelative(iso?: string | null) {
  if (!iso) return "";
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 2)   return "just now";
    if (mins < 60)  return `${mins} min ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs  < 24)  return `${hrs} hr ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  } catch { return ""; }
}

function humanise(action: string, entity: string) {
  const a = action.charAt(0) + action.slice(1).toLowerCase();
  const e = entity.charAt(0) + entity.slice(1).toLowerCase();
  return `${e} ${a.toLowerCase()}d`;
}

export function RecentActivity() {
  const router = useRouter();
  const { data, isLoading } = useAuditLogs({ limit: 8 });

  const activities = useMemo(() => {
    if (!data?.data) return [];
    return data.data.map((log: any) => {
      const entity  = (log.entity   ?? "SYSTEM").toUpperCase();
      const action  = (log.action   ?? "UPDATE").toUpperCase();
      const Icon    = entityIconMap[entity] ?? Settings;
      const colors  = actionColorMap[action] ?? { icon: "text-sidebar-foreground/50", badge: null, label: null };
      const actor   = log.actor ? `${log.actor.firstName ?? ""} ${log.actor.lastName ?? ""}`.trim() : "System";
      const target  = log.tenantName ?? log.entityName ?? log.targetId ?? "";
      const title   = log.description ?? humanise(action, entity);
      const sub     = [actor, target].filter(Boolean).join(" · ");

      return { Icon, iconColor: colors.icon, iconBg: `${colors.icon.replace("text-", "bg-")}/10`, title, sub, time: fmtRelative(log.createdAt), badge: colors.label ? { label: colors.label, color: colors.badge! } : null };
    });
  }, [data]);

  return (
    <Card className="h-full rounded-2xl border-sidebar-border bg-sidebar-accent flex flex-col">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold font-display text-sidebar-foreground">Recent Activity</h3>
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard/audit-logs")}
            className="h-7 rounded-lg text-[11px] text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/80 px-2"
          >
            View all
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-4 flex-1">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="h-5 w-5 animate-spin text-sidebar-foreground/30" />
          </div>
        ) : activities.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-sidebar-foreground/40">
            <p className="text-sm">No recent activity</p>
          </div>
        ) : (
          <div className="space-y-0">
            {activities.map((activity, i) => {
              const Icon = activity.Icon;
              return (
                <div key={i}>
                  <div className="flex items-start gap-3 py-3 group cursor-pointer hover:bg-sidebar/50 -mx-2 px-2 rounded-xl transition-colors">
                    <div className={`w-8 h-8 rounded-xl ${activity.iconBg} flex items-center justify-center shrink-0 mt-0.5`}>
                      <Icon className={`w-4 h-4 ${activity.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-sidebar-foreground truncate">{activity.title}</p>
                        {activity.badge && (
                          <Badge className={`rounded-full border-0 text-[9px] h-4 px-1.5 shrink-0 ${activity.badge.color} hover:${activity.badge.color}`}>
                            {activity.badge.label}
                          </Badge>
                        )}
                      </div>
                      {activity.sub && (
                        <p className="text-xs text-sidebar-foreground/50 truncate">{activity.sub}</p>
                      )}
                    </div>
                    <span className="text-[11px] text-sidebar-foreground/35 whitespace-nowrap shrink-0 mt-0.5">{activity.time}</span>
                  </div>
                  {i < activities.length - 1 && <Separator className="bg-sidebar-border/50" />}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
