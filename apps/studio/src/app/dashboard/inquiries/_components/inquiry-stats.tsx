"use client";
import {
  MessageSquare,
  AlertCircle,
  Clock,
  CheckCircle2,
} from "lucide-react";

interface InquiryLike {
  status:   string;
  priority: string;
}

interface StatsProps {
  inquiries: InquiryLike[];
}

export function InquiryStats({ inquiries }: StatsProps) {
  const open       = inquiries.filter((i) => i.status === "open").length;
  const inProgress = inquiries.filter((i) => i.status === "in_progress").length;
  const urgent     = inquiries.filter((i) => i.priority === "urgent" && i.status !== "closed" && i.status !== "resolved").length;
  const resolved   = inquiries.filter((i) => i.status === "resolved" || i.status === "closed").length;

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
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{open}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">awaiting response</p>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-warning/10">
              <Clock className="h-3.5 w-3.5 text-warning" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">In Progress</span>
          </div>
          <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{inProgress}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">being handled</p>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-critical/10">
              <AlertCircle className="h-3.5 w-3.5 text-critical" />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Urgent</span>
          </div>
          <p className="text-2xl font-bold font-display text-critical tabular-nums">{urgent}</p>
          <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">need immediate attention</p>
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
