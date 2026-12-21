"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, MoreHorizontal, Mail, Phone, Building2,
  ExternalLink, CheckCircle, XCircle, Clock, User, Tag, AlertTriangle, Send,
} from "lucide-react";
import { Badge }   from "@/components/ui/badge";
import { Button }  from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useInquiry, useRespondToInquiry } from "@/lib/hooks/use-platform";

const statusStyles: Record<string, string> = {
  OPEN:        "bg-action/10 text-action border-action/20",
  IN_PROGRESS: "bg-warning/10 text-warning border-warning/20",
  RESOLVED:    "bg-growth/10 text-growth border-growth/20",
  CLOSED:      "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};

const statusLabels: Record<string, string> = {
  OPEN: "Open", IN_PROGRESS: "In Progress", RESOLVED: "Resolved", CLOSED: "Closed",
};

const priorityStyles: Record<string, string> = {
  URGENT: "bg-critical/10 text-critical border-critical/20",
  HIGH:   "bg-warning/10 text-warning border-warning/20",
  MEDIUM: "bg-info/10 text-info border-info/20",
  LOW:    "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};

const categoryLabels: Record<string, string> = {
  BILLING: "Billing", ACCOUNT: "Account", TECHNICAL: "Technical",
  ORDER: "Order", REFUND: "Refund", PARTNERSHIP: "Partnership",
  FEATURE_REQUEST: "Feature Request", GENERAL: "General",
};

const categoryStyles: Record<string, string> = {
  BILLING:         "bg-premium/10 text-premium border-premium/20",
  ACCOUNT:         "bg-action/10 text-action border-action/20",
  TECHNICAL:       "bg-info/10 text-info border-info/20",
  ORDER:           "bg-growth/10 text-growth border-growth/20",
  REFUND:          "bg-critical/10 text-critical border-critical/20",
  PARTNERSHIP:     "bg-warning/10 text-warning border-warning/20",
  FEATURE_REQUEST: "bg-sidebar-foreground/8 text-sidebar-foreground/60 border-sidebar-foreground/20",
  GENERAL:         "bg-sidebar-foreground/5 text-sidebar-foreground/50 border-sidebar-foreground/20",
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

export default function InquiryDetailPage() {
  const params      = useParams();
  const router      = useRouter();
  const inquiryId   = params.id as string;
  const [reply, setReply] = useState("");

  const { data: inquiry, isLoading, isError } = useInquiry(inquiryId);
  const respondMut  = useRespondToInquiry();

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

  if (isError || !inquiry) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-sidebar-foreground/40">
        <p className="text-lg font-medium">Inquiry not found</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-4 gap-2 rounded-xl">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>
    );
  }

  // Normalise
  const status   = (inquiry.status   ?? "OPEN").toUpperCase();
  const priority = (inquiry.priority ?? "MEDIUM").toUpperCase();
  const category = (inquiry.type ?? inquiry.category ?? "GENERAL").toUpperCase();

  const senderName  = inquiry.user ? `${inquiry.user.firstName ?? ""} ${inquiry.user.lastName ?? ""}`.trim() : (inquiry.senderName ?? "—");
  const senderEmail = inquiry.user?.email  ?? inquiry.senderEmail  ?? "—";
  const senderPhone = inquiry.user?.phone  ?? inquiry.senderPhone  ?? null;
  const tenantName  = inquiry.tenant?.name ?? inquiry.tenantName   ?? null;
  const tenantId    = inquiry.tenantId     ?? inquiry.tenant?.id   ?? null;
  const subject     = inquiry.subject      ?? inquiry.title        ?? "Untitled";
  const message     = inquiry.message      ?? inquiry.body         ?? "";
  const response    = inquiry.response     ?? inquiry.reply        ?? null;
  const assignedTo  = inquiry.assignedTo   ?? (inquiry.assignee ? `${inquiry.assignee.firstName} ${inquiry.assignee.lastName}`.trim() : null);
  const receivedAt  = fmtDate(inquiry.createdAt);
  const respondedAt = inquiry.respondedAt  ? fmtDate(inquiry.respondedAt) : null;

  const isClosed = status === "CLOSED" || status === "RESOLVED";

  const handleSend = (resolve = false) => {
    if (!reply.trim()) return;
    respondMut.mutate({ inquiryId, response: reply }, {
      onSuccess: () => setReply(""),
    });
  };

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
              <h1 className="text-xl font-bold font-display tracking-tight text-sidebar-foreground">{subject}</h1>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={`rounded-full border text-[11px] ${statusStyles[status] ?? ""}`}>{statusLabels[status] ?? status}</Badge>
                <Badge className={`rounded-full border text-[11px] capitalize ${priorityStyles[priority] ?? ""}`}>{priority.toLowerCase()}</Badge>
                <Badge className={`rounded-full border text-[11px] ${categoryStyles[category] ?? ""}`}>{categoryLabels[category] ?? category}</Badge>
              </div>
            </div>

            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-border/60 focus-visible:ring-0 shrink-0">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={4} className="w-48 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                  <Clock className="h-3.5 w-3.5" /> Mark In Progress
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer text-growth focus:text-growth focus:bg-growth/10 hover:bg-growth/10">
                  <CheckCircle className="h-3.5 w-3.5" /> Mark Resolved
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10">
                  <XCircle className="h-3.5 w-3.5" /> Close Inquiry
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Original message */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sidebar-accent/50 text-sm font-bold text-sidebar-foreground/60">
                  {senderName.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-sidebar-foreground">{senderName}</p>
                  <p className="text-[11px] text-sidebar-foreground/50">{senderEmail}</p>
                </div>
              </div>
              <span className="text-[11px] text-sidebar-foreground/40">{receivedAt}</span>
            </div>
            <div className="p-5">
              <p className="text-sm text-sidebar-foreground/80 leading-relaxed whitespace-pre-line">{message}</p>
            </div>
          </div>

          {/* Existing response */}
          {response && (
            <div className="rounded-2xl border border-growth/20 bg-growth/5">
              <div className="px-5 py-4 border-b border-growth/20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10 text-sm font-bold text-action">
                    AO
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-sidebar-foreground">{assignedTo ?? "Support Team"}</p>
                    <p className="text-[11px] text-sidebar-foreground/50">Mikrochop Support</p>
                  </div>
                </div>
                {respondedAt && <span className="text-[11px] text-sidebar-foreground/40">{respondedAt}</span>}
              </div>
              <div className="p-5">
                <p className="text-sm text-sidebar-foreground/80 leading-relaxed">{response}</p>
              </div>
            </div>
          )}

          {/* Reply box */}
          {!isClosed && (
            <div className="rounded-2xl border border-border/60 bg-card">
              <div className="px-5 py-4 border-b border-border/60">
                <h2 className="text-sm font-semibold text-sidebar-foreground">Reply</h2>
              </div>
              <div className="p-5 space-y-4">
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Type your response here..."
                  rows={5}
                  className="w-full rounded-xl border border-border/60 bg-background px-3 py-2.5 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all resize-none"
                />
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-sidebar-foreground/40">
                    Reply will be sent to <span className="font-medium">{senderEmail}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      className="gap-2 rounded-xl border-growth/30 text-growth hover:bg-growth/10 h-9 px-3 text-sm"
                      disabled={!reply.trim() || respondMut.isPending}
                      onClick={() => handleSend(true)}
                    >
                      <CheckCircle className="h-3.5 w-3.5" /> Reply & Resolve
                    </Button>
                    <Button
                      className="gap-2 rounded-xl bg-action text-action-foreground hover:bg-action/90 h-9 px-4 text-sm"
                      disabled={!reply.trim() || respondMut.isPending}
                      onClick={() => handleSend(false)}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {respondMut.isPending ? "Sending…" : "Send Reply"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Sender info */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Sender</h2>
            </div>
            <div className="p-5 space-y-3">
              {[
                { icon: User,         value: senderName },
                { icon: Mail,         value: senderEmail },
                ...(senderPhone ? [{ icon: Phone,    value: senderPhone }] : []),
                ...(tenantName  ? [{ icon: Building2, value: tenantName  }] : []),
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

          {/* Meta */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Details</h2>
            </div>
            <div className="p-5 space-y-3">
              {[
                { label: "Status",      value: statusLabels[status]   ?? status },
                { label: "Priority",    value: priority.charAt(0) + priority.slice(1).toLowerCase() },
                { label: "Category",    value: categoryLabels[category] ?? category },
                { label: "Assigned To", value: assignedTo ?? "Unassigned" },
                { label: "Received",    value: receivedAt },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-xs text-sidebar-foreground/50">{item.label}</span>
                  <span className="text-xs font-medium text-sidebar-foreground/80">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Quick Actions</h2>
            </div>
            <div className="p-4 space-y-2">
              {tenantId && (
                <Button variant="outline" onClick={() => router.push(`/dashboard/tenants/${tenantId}`)} className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                  <ExternalLink className="h-4 w-4" /> View Tenant
                </Button>
              )}
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <Tag className="h-4 w-4" /> Change Category
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <AlertTriangle className="h-4 w-4" /> Change Priority
              </Button>
              <Separator className="my-2 bg-border/60" />
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-growth/30 h-10 text-sm text-growth hover:bg-growth/10">
                <CheckCircle className="h-4 w-4" /> Mark Resolved
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-critical/30 h-10 text-sm text-critical hover:bg-critical/10">
                <XCircle className="h-4 w-4" /> Close Inquiry
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
