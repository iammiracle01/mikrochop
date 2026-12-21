// app/dashboard/_components/overview/platform-alerts.tsx
"use client";

import {
  AlertTriangle, ShieldAlert, MessageSquare, Building2,
  ArrowRight, X, Loader2,
} from "lucide-react";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePlatformAlerts } from "@/lib/hooks/use-platform";
import type { PlatformAlert } from "@/lib/api/platform-api";

const severityConfig = {
  critical: {
    border:     "border-l-critical",
    bg:         "bg-critical/5",
    iconColor:  "text-critical",
    badgeColor: "bg-critical/10 text-critical hover:bg-critical/10",
  },
  warning: {
    border:     "border-l-attention",
    bg:         "bg-attention/5",
    iconColor:  "text-attention",
    badgeColor: "bg-attention/10 text-attention hover:bg-attention/10",
  },
  info: {
    border:     "border-l-info",
    bg:         "bg-info/5",
    iconColor:  "text-info",
    badgeColor: "bg-info/10 text-info hover:bg-info/10",
  },
};

const actionRoutes: Record<string, string> = {
  "urgent-tickets":  "/dashboard/support",
  "pending-setup":   "/dashboard/tenants?status=PENDING_SETUP",
  "open-inquiries":  "/dashboard/inquiries?status=OPEN",
  "suspended":       "/dashboard/tenants?status=SUSPENDED",
};

function alertIcon(id: string) {
  if (id === "urgent-tickets")  return MessageSquare;
  if (id === "pending-setup")   return Building2;
  if (id === "open-inquiries")  return MessageSquare;
  if (id === "suspended")       return ShieldAlert;
  return AlertTriangle;
}

export function PlatformAlerts() {
  const router  = useRouter();
  const { data, isLoading } = usePlatformAlerts();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const alerts: PlatformAlert[] = useMemo(
    () => (data?.alerts ?? []).filter((a) => !dismissed.has(a.id)),
    [data, dismissed],
  );

  const dismiss = (id: string) =>
    setDismissed((prev) => new Set([...prev, id]));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-16">
        <Loader2 className="h-4 w-4 animate-spin text-sidebar-foreground/30" />
      </div>
    );
  }

  if (alerts.length === 0) return null;

  return (
    <Card className="rounded-2xl border-sidebar-border bg-sidebar-accent">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-attention" />
            <h3 className="text-sm font-semibold font-display text-sidebar-foreground">
              Active Alerts
            </h3>
          </div>
          <Badge className="rounded-full border-0 text-[10px] h-5 px-2 bg-attention/10 text-attention hover:bg-attention/10">
            {alerts.length} active
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-4 space-y-2">
        {alerts.map((alert) => {
          const config = severityConfig[alert.severity] ?? severityConfig.warning;
          const Icon   = alertIcon(alert.id);
          const href   = actionRoutes[alert.id];
          return (
            <div
              key={alert.id}
              className={`flex items-start gap-3 p-3 rounded-xl border-l-[3px] ${config.border} ${config.bg} group transition-colors`}
            >
              <div className="w-8 h-8 rounded-xl bg-sidebar-accent flex items-center justify-center shrink-0 mt-0.5">
                <Icon className={`w-4 h-4 ${config.iconColor}`} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-sidebar-foreground">{alert.title}</p>
                  <button
                    onClick={() => dismiss(alert.id)}
                    className="h-5 w-5 rounded-md flex items-center justify-center text-sidebar-foreground/30 hover:text-sidebar-foreground/60 hover:bg-sidebar-accent transition-colors shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-xs text-sidebar-foreground/50 mt-0.5">{alert.description}</p>
                <div className="flex items-center justify-end mt-2">
                  <Button
                    variant="ghost"
                    onClick={() => href && router.push(href)}
                    className="h-6 rounded-lg text-[11px] px-2 gap-1 text-action hover:text-action hover:bg-action/10"
                  >
                    {alert.action}
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
