"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, MoreHorizontal, CheckCircle, XCircle, Clock, User, Mail,
  Building2, Tag, ExternalLink, Send, Lock,
} from "lucide-react";
import { Badge }   from "@/components/ui/badge";
import { Button }  from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  useTicket,
  useTicketMessages,
  useAddTicketMessage,
  useUpdateTicketStatus,
} from "@/lib/hooks/use-platform";

const statusStyles: Record<string, string> = {
  NEW:         "bg-info/10 text-info border-info/20",
  OPEN:        "bg-action/10 text-action border-action/20",
  IN_PROGRESS: "bg-warning/10 text-warning border-warning/20",
  WAITING:     "bg-premium/10 text-premium border-premium/20",
  RESOLVED:    "bg-growth/10 text-growth border-growth/20",
  CLOSED:      "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};

const statusLabels: Record<string, string> = {
  NEW: "New", OPEN: "Open", IN_PROGRESS: "In Progress",
  WAITING: "Waiting", RESOLVED: "Resolved", CLOSED: "Closed",
};

const priorityStyles: Record<string, string> = {
  URGENT: "bg-critical/10 text-critical border-critical/20",
  HIGH:   "bg-warning/10 text-warning border-warning/20",
  MEDIUM: "bg-info/10 text-info border-info/20",
  LOW:    "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};

const categoryLabels: Record<string, string> = {
  BUG: "Bug", FEATURE: "Feature Request", BILLING: "Billing",
  ACCESS: "Access", PERFORMANCE: "Performance", INTEGRATION: "Integration", OTHER: "Other",
};

const slaStyles: Record<string, { label: string; color: string }> = {
  ON_TRACK: { label: "On Track", color: "text-growth bg-growth/10 border-growth/20" },
  AT_RISK:  { label: "At Risk",  color: "text-warning bg-warning/10 border-warning/20" },
  BREACHED: { label: "Breached", color: "text-critical bg-critical/10 border-critical/20" },
};

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  } catch { return "—"; }
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-sidebar-accent/40 ${className}`} />;
}

export default function TicketDetailPage() {
  const params    = useParams();
  const router    = useRouter();
  const ticketId  = params.id as string;

  const [reply, setReply]           = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const { data: ticket, isLoading, isError } = useTicket(ticketId);
  const { data: threadData, refetch: refetchMessages } = useTicketMessages(ticketId);
  const statusMut  = useUpdateTicketStatus();
  const messageMut = useAddTicketMessage();

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter max-w-5xl">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <div className="space-y-2 flex-1"><SkeletonBlock className="h-6 w-64" /><SkeletonBlock className="h-4 w-32" /></div>
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4"><SkeletonBlock className="h-48 rounded-2xl" /><SkeletonBlock className="h-40 rounded-2xl" /></div>
          <div className="space-y-4"><SkeletonBlock className="h-48 rounded-2xl" /><SkeletonBlock className="h-48 rounded-2xl" /></div>
        </div>
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-sidebar-foreground/40">
        <p className="text-lg font-medium">Ticket not found</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-4 gap-2 rounded-xl">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>
    );
  }

  // Normalise
  const status    = (ticket.status   ?? "OPEN").toUpperCase();
  const priority  = (ticket.priority ?? "MEDIUM").toUpperCase();
  const category  = (ticket.type ?? ticket.category ?? "OTHER").toUpperCase();
  const slaStatus = ticket.slaStatus ? ticket.slaStatus.toUpperCase() : null;

  const reporterName  = ticket.user ? `${ticket.user.firstName ?? ""} ${ticket.user.lastName ?? ""}`.trim() : (ticket.reporterName ?? "—");
  const reporterEmail = ticket.user?.email ?? ticket.reporterEmail ?? "—";
  const tenantName    = ticket.tenant?.name ?? ticket.tenantName ?? null;
  const tenantId      = ticket.tenantId     ?? ticket.tenant?.id ?? null;
  const ticketNumber  = ticket.ticketNumber ?? ticket.reference ?? `#${ticket.id.slice(0, 8).toUpperCase()}`;
  const subject       = ticket.subject ?? ticket.title ?? "Untitled";
  const assignedTo    = ticket.assignedTo ?? (ticket.assignee ? `${ticket.assignee.firstName} ${ticket.assignee.lastName}`.trim() : null);
  const assignedTeam  = ticket.assignedTeam ?? null;
  const tags: string[]= ticket.tags ?? [];
  const messages: any[] = Array.isArray(threadData) ? threadData : (ticket.messages ?? ticket.comments ?? []);

  const isOpen = !["RESOLVED", "CLOSED"].includes(status);

  const changeStatus = (s: string) => statusMut.mutate({ ticketId, status: s });

  return (
    <div className="space-y-6 page-enter max-w-5xl">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-mono text-sidebar-foreground/40">{ticketNumber}</p>
              <h1 className="text-xl font-bold font-display tracking-tight text-sidebar-foreground">{subject}</h1>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={`rounded-full border text-[11px] ${statusStyles[status] ?? ""}`}>{statusLabels[status] ?? status}</Badge>
                <Badge className={`rounded-full border text-[11px] capitalize ${priorityStyles[priority] ?? ""}`}>{priority.toLowerCase()}</Badge>
                {slaStatus && slaStyles[slaStatus] && (
                  <Badge className={`rounded-full border text-[11px] ${slaStyles[slaStatus].color}`}>
                    SLA: {slaStyles[slaStatus].label}
                  </Badge>
                )}
              </div>
            </div>

            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-border/60 focus-visible:ring-0 shrink-0">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={4} className="w-48 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                <DropdownMenuItem
                  disabled={statusMut.isPending}
                  onClick={() => changeStatus("IN_PROGRESS")}
                  className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"
                >
                  <Clock className="h-3.5 w-3.5" /> Mark In Progress
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={statusMut.isPending}
                  onClick={() => changeStatus("RESOLVED")}
                  className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer text-growth focus:text-growth focus:bg-growth/10 hover:bg-growth/10"
                >
                  <CheckCircle className="h-3.5 w-3.5" /> Resolve
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-border/60" />
                <DropdownMenuItem
                  disabled={statusMut.isPending}
                  onClick={() => changeStatus("CLOSED")}
                  className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10"
                >
                  <XCircle className="h-3.5 w-3.5" /> Close
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Messages */}
        <div className="lg:col-span-2 space-y-4">
          {messages.length > 0 ? (
            messages.map((msg: any, i: number) => (
              <div key={msg.id ?? i} className={`rounded-2xl border overflow-hidden ${
                msg.isInternal ? "border-warning/20 bg-warning/5" : "border-border/60 bg-card"
              }`}>
                <div className={`px-5 py-3 border-b flex items-center justify-between ${
                  msg.isInternal ? "border-warning/20" : "border-border/60"
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${
                      msg.senderRole === "Super Admin" || msg.senderRole === "Support" || msg.isAdmin
                        ? "bg-action/10 text-action"
                        : "bg-sidebar-accent/50 text-sidebar-foreground/60"
                    }`}>
                      {(msg.sender ?? msg.author ?? "?").charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-sidebar-foreground">{msg.sender ?? msg.author ?? "—"}</p>
                      <p className="text-[11px] text-sidebar-foreground/40">{msg.senderRole ?? msg.role ?? ""}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {msg.isInternal && (
                      <span className="flex items-center gap-1 text-[10px] font-medium text-warning bg-warning/10 border border-warning/20 px-1.5 py-0.5 rounded-full">
                        <Lock className="h-2.5 w-2.5" /> Internal
                      </span>
                    )}
                    <span className="text-[11px] text-sidebar-foreground/40">
                      {fmtDate(msg.createdAt ?? msg.timestamp)}
                    </span>
                  </div>
                </div>
                <div className="px-5 py-4">
                  <p className="text-sm text-sidebar-foreground/80 leading-relaxed whitespace-pre-line">
                    {msg.message ?? msg.body ?? msg.content ?? ""}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-border/60 bg-card p-8 flex items-center justify-center text-sidebar-foreground/40">
              <p className="text-sm">No messages yet</p>
            </div>
          )}

          {/* Reply box */}
          {isOpen && (
            <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
              <div className="px-5 py-3 border-b border-border/60 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-sidebar-foreground">Reply</h3>
                <button
                  onClick={() => setIsInternal(!isInternal)}
                  className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border transition-all ${
                    isInternal ? "border-warning/30 bg-warning/10 text-warning" : "border-border/60 text-sidebar-foreground/40 hover:text-sidebar-foreground"
                  }`}
                >
                  <Lock className="h-3 w-3" />
                  {isInternal ? "Internal Note" : "Public Reply"}
                </button>
              </div>
              <div className="p-5 space-y-4">
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={isInternal ? "Add an internal note (only visible to admins)..." : "Type your reply..."}
                  rows={4}
                  className="w-full rounded-xl border border-border/60 bg-background px-3 py-2.5 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all resize-none"
                />
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-sidebar-foreground/40">
                    {isInternal
                      ? "This note will only be visible to the admin team"
                      : `Reply will be sent to ${reporterEmail}`
                    }
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      className="gap-2 rounded-xl border-growth/30 text-growth hover:bg-growth/10 h-9 px-3 text-sm"
                      disabled={!reply.trim() || messageMut.isPending}
                      onClick={() => {
                        if (!reply.trim()) return;
                        messageMut.mutate(
                          { ticketId, body: reply, isInternal: false },
                          { onSuccess: () => { setReply(""); refetchMessages(); changeStatus("RESOLVED"); } },
                        );
                      }}
                    >
                      <CheckCircle className="h-3.5 w-3.5" /> Reply & Resolve
                    </Button>
                    <Button
                      className="gap-2 rounded-xl bg-action text-action-foreground hover:bg-action/90 h-9 px-4 text-sm"
                      disabled={!reply.trim() || messageMut.isPending}
                      onClick={() => {
                        if (!reply.trim()) return;
                        messageMut.mutate(
                          { ticketId, body: reply, isInternal },
                          { onSuccess: () => { setReply(""); refetchMessages(); } },
                        );
                      }}
                    >
                      <Send className="h-3.5 w-3.5" /> {isInternal ? "Add Note" : "Send Reply"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Reporter */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h3 className="text-sm font-semibold text-sidebar-foreground">Reporter</h3>
            </div>
            <div className="p-5 space-y-3">
              {[
                { icon: User,      value: reporterName },
                { icon: Mail,      value: reporterEmail },
                ...(tenantName ? [{ icon: Building2, value: tenantName }] : []),
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50">
                    <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                  </div>
                  <span className="text-sm text-sidebar-foreground/70 truncate">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Details */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h3 className="text-sm font-semibold text-sidebar-foreground">Details</h3>
            </div>
            <div className="p-5 space-y-3">
              {[
                { label: "Status",      value: statusLabels[status]     ?? status },
                { label: "Priority",    value: priority.charAt(0) + priority.slice(1).toLowerCase() },
                { label: "Category",    value: categoryLabels[category] ?? category },
                { label: "Assigned To", value: assignedTo ?? "Unassigned" },
                { label: "Team",        value: assignedTeam ?? "—" },
                { label: "Created",     value: fmtDate(ticket.createdAt) },
                ...(ticket.resolvedAt ? [{ label: "Resolved", value: fmtDate(ticket.resolvedAt) }] : []),
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-xs text-sidebar-foreground/50">{item.label}</span>
                  <span className="text-xs font-medium text-sidebar-foreground/80 capitalize">{item.value}</span>
                </div>
              ))}

              {tags.length > 0 && (
                <div className="pt-2 border-t border-border/40">
                  <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-2">Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-sidebar-foreground/5 text-sidebar-foreground/50">{tag}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h3 className="text-sm font-semibold text-sidebar-foreground">Actions</h3>
            </div>
            <div className="p-4 space-y-2">
              {tenantId && (
                <Button variant="outline" onClick={() => router.push(`/dashboard/tenants/${tenantId}`)} className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                  <ExternalLink className="h-4 w-4" /> View Tenant
                </Button>
              )}
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <Tag className="h-4 w-4" /> Change Priority
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <User className="h-4 w-4" /> Reassign
              </Button>
              <Separator className="my-2 bg-border/60" />
              <Button
                variant="outline"
                disabled={statusMut.isPending || status === "RESOLVED"}
                onClick={() => changeStatus("RESOLVED")}
                className="w-full justify-start gap-2.5 rounded-xl border-growth/30 h-10 text-sm text-growth hover:bg-growth/10"
              >
                <CheckCircle className="h-4 w-4" /> Resolve Ticket
              </Button>
              <Button
                variant="outline"
                disabled={statusMut.isPending || status === "CLOSED"}
                onClick={() => changeStatus("CLOSED")}
                className="w-full justify-start gap-2.5 rounded-xl border-critical/30 h-10 text-sm text-critical hover:bg-critical/10"
              >
                <XCircle className="h-4 w-4" /> Close Ticket
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
