// app/dashboard/_components/overview/system-health.tsx
"use client";

import { Server, Database, Globe, Loader2, Shield, Package, Image, MessageSquare, Radio } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePlatformHealth } from "@/lib/hooks/use-platform";

const statusConfig = {
  operational: {
    label:       "Operational",
    dotColor:    "bg-growth",
    badgeColor:  "bg-growth/10 text-growth hover:bg-growth/10",
    latencyColor:"text-sidebar-foreground/70",
  },
  degraded: {
    label:       "Degraded",
    dotColor:    "bg-attention",
    badgeColor:  "bg-attention/10 text-attention hover:bg-attention/10",
    latencyColor:"text-attention",
  },
  down: {
    label:       "Down",
    dotColor:    "bg-critical",
    badgeColor:  "bg-critical/10 text-critical hover:bg-critical/10",
    latencyColor:"text-critical",
  },
};

const SERVICE_ROWS = [
  { key: "gateway",  name: "API Gateway",       icon: Globe    },
  { key: "db",       name: "Database",           icon: Database },
  { key: "platform", name: "Platform Service",   icon: Server   },
  { key: "auth",     name: "Auth Service",       icon: Shield   },
  { key: "tenant",   name: "Tenant Service",     icon: Package  },
  { key: "media",    name: "Media Service",      icon: Image    },
  { key: "redis",    name: "Redis Cache",        icon: MessageSquare },
  { key: "rabbitmq", name: "Message Queue",      icon: Radio    },
] as const;

export function SystemHealth() {
  const { data, isLoading } = usePlatformHealth();

  const services = SERVICE_ROWS.map(({ key, name, icon }) => {
    const raw = data ? (data as any)[key] : undefined;
    const status: "operational" | "degraded" | "down" =
      raw?.status === "operational" ? "operational"
      : raw?.status === "degraded"  ? "degraded"
      : raw?.status === "down"      ? "down"
      : "operational";
    return { name, icon, status, latency: raw?.latency ?? null };
  });

  const allOperational = services.every((s) => s.status === "operational");
  const hasDown        = services.some((s) => s.status === "down");

  return (
    <Card className="h-full rounded-2xl border-sidebar-border bg-sidebar-accent flex flex-col">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold font-display text-sidebar-foreground">
            System Health
          </h3>
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-sidebar-foreground/30" />
          ) : (
            <Badge
              className={`rounded-full border-0 text-[10px] h-5 px-2 gap-1 ${
                allOperational
                  ? "bg-growth/10 text-growth hover:bg-growth/10"
                  : hasDown
                  ? "bg-critical/10 text-critical hover:bg-critical/10"
                  : "bg-attention/10 text-attention hover:bg-attention/10"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  allOperational ? "bg-growth" : hasDown ? "bg-critical" : "bg-attention"
                }`}
              />
              {allOperational ? "All Systems Go" : hasDown ? "Service Down" : "Partial Degradation"}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-4 flex-1 overflow-y-auto">
        <div className="space-y-1">
          {services.map(({ name, icon: Icon, status, latency }) => {
            const config = statusConfig[status];
            return (
              <div
                key={name}
                className="flex items-center gap-3 p-2 -mx-1 rounded-xl hover:bg-sidebar/50 transition-colors group cursor-default"
              >
                <div className="w-7 h-7 rounded-lg bg-sidebar-foreground/5 flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5 text-sidebar-foreground/50 group-hover:text-sidebar-foreground/70" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotColor}`} />
                    <span className="text-[13px] font-medium text-sidebar-foreground truncate">
                      {name}
                    </span>
                  </div>
                </div>

                {latency && (
                  <div className="hidden sm:block text-right shrink-0">
                    <p className="text-[10px] text-sidebar-foreground/35">Latency</p>
                    <p className={`text-[11px] font-medium ${config.latencyColor}`}>{latency}</p>
                  </div>
                )}

                <Badge className={`rounded-full border-0 text-[9px] h-5 px-1.5 shrink-0 ${config.badgeColor}`}>
                  {config.label}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
