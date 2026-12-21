"use client";
import { MessageSquare, Clock, AlertCircle, CheckCircle2 } from "lucide-react";

interface TicketLike {
  status:    string;
  priority:  string;
  slaStatus: string | null;
}

interface StatsProps {
  tickets: TicketLike[];
}

export function TicketStats({ tickets }: StatsProps) {
  const openTickets = tickets.filter((t) => ["new", "open", "in_progress", "waiting"].includes(t.status)).length;
  const urgentOpen  = tickets.filter((t) => t.priority === "urgent" && !["resolved", "closed"].includes(t.status)).length;
  const slaAtRisk   = tickets.filter((t) => t.slaStatus === "at_risk" || t.slaStatus === "breached").length;
  const resolved    = tickets.filter((t) => t.status === "resolved" || t.status === "closed").length;

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border/60">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-action/10">
              <MessageSquare className="h-3.5 w-3.5 text-action" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Open</span>
          </div>
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{openTickets}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{tickets.length} total tickets</p>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-critical/10">
              <AlertCircle className="h-3.5 w-3.5 text-critical" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Urgent</span>
          </div>
          <p className="text-2xl font-bold font-display text-critical tabular-nums">{urgentOpen}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">need immediate attention</p>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-warning/10">
              <Clock className="h-3.5 w-3.5 text-warning" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">SLA at Risk</span>
          </div>
          <p className="text-2xl font-bold font-display text-warning tabular-nums">{slaAtRisk}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">approaching deadline</p>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-growth/10">
              <CheckCircle2 className="h-3.5 w-3.5 text-growth" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Resolved</span>
          </div>
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{resolved}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">closed or resolved</p>
        </div>
      </div>
    </div>
  );
}
