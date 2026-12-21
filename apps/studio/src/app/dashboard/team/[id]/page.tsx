"use client";

import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, Mail, Phone, ShieldCheck, Building2, Clock, MoreHorizontal,
  Pencil, Ban, Trash2, MessageSquare, CheckCircle, ExternalLink, Users,
} from "lucide-react";
import { Badge }   from "@/components/ui/badge";
import { Button }  from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useTeamMember } from "@/lib/hooks/use-platform";

const statusStyles: Record<string, string> = {
  ACTIVE:   "bg-growth/10 text-growth border-growth/20",
  INACTIVE: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
  ON_LEAVE: "bg-warning/10 text-warning border-warning/20",
};

const statusLabels: Record<string, string> = {
  ACTIVE: "Active", INACTIVE: "Inactive", ON_LEAVE: "On Leave",
};

const roleStyles: Record<string, string> = {
  ADMIN:   "bg-action/10 text-action border-action/20",
  SUPPORT: "bg-info/10 text-info border-info/20",
  FINANCE: "bg-warning/10 text-warning border-warning/20",
  VIEWER:  "bg-sidebar-foreground/8 text-sidebar-foreground/60 border-sidebar-foreground/20",
};

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso));
  } catch { return "—"; }
}

function fmtRelative(iso?: string | null) {
  if (!iso) return "—";
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 2)  return "just now";
    if (mins < 60) return `${mins} mins ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs  < 24) return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  } catch { return "—"; }
}

function initials(first?: string, last?: string) {
  return [(first ?? "")[0], (last ?? "")[0]].filter(Boolean).join("").toUpperCase() || "?";
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-sidebar-accent/40 ${className}`} />;
}

export default function TeamMemberDetailPage() {
  const params   = useParams();
  const router   = useRouter();
  const memberId = params.id as string;

  const { data: member, isLoading, isError } = useTeamMember(memberId);

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter max-w-5xl">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <SkeletonBlock className="h-14 w-14 rounded-2xl" />
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-48" />
            <SkeletonBlock className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonBlock key={i} className="h-20 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkeletonBlock className="h-64 rounded-2xl" />
          <SkeletonBlock className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !member) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-sidebar-foreground/40">
        <p className="text-lg font-medium">Team member not found</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-4 gap-2 rounded-xl">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>
    );
  }

  // Normalise API response
  const fullName      = `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() || member.username || "—";
  const memberInitials= initials(member.firstName, member.lastName);
  const role          = member.role          ?? "ADMIN";
  const status        = member.status        ?? "ACTIVE";
  const email         = member.email         ?? "—";
  const phone         = member.phone         ?? "—";
  const department    = member.department    ?? "Platform";
  const joinedLabel   = fmtDate(member.createdAt);
  const lastActive    = fmtRelative(member.lastLoginAt ?? member.updatedAt);

  const ticketsAssigned = member._count?.assignedTickets  ?? member.ticketsAssigned  ?? 0;
  const ticketsResolved = member._count?.resolvedTickets  ?? member.ticketsResolved  ?? 0;

  return (
    <div className="space-y-6 page-enter max-w-5xl">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}
            className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-action/10 text-base font-bold text-action">
              {memberInitials}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">{fullName}</h1>
                <Badge className={`rounded-full border text-[11px] ${roleStyles[role] ?? "bg-sidebar-foreground/8 text-sidebar-foreground/60 border-sidebar-foreground/20"}`}>
                  {role.charAt(0) + role.slice(1).toLowerCase()}
                </Badge>
                <Badge className={`rounded-full border text-[11px] ${statusStyles[status] ?? ""}`}>
                  {statusLabels[status] ?? status}
                </Badge>
              </div>
              <p className="text-sm text-sidebar-foreground/50">{email} · {department}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          <Button variant="outline" className="gap-2 rounded-xl border-border/60 h-9 px-3 text-sm">
            <Mail className="h-3.5 w-3.5" /> Email
          </Button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-border/60 focus-visible:ring-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                <Pencil className="h-3.5 w-3.5" /> Edit Role
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push("/dashboard/roles")}
                className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> View Permissions
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-border/60" />
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer">
                <Ban className="h-3.5 w-3.5" /> Deactivate
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer">
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { icon: MessageSquare, label: "Assigned",    value: ticketsAssigned.toString(), iconBg: "bg-action/10",   iconColor: "text-action" },
          { icon: CheckCircle,   label: "Resolved",    value: ticketsResolved.toString(), iconBg: "bg-growth/10",   iconColor: "text-growth" },
          { icon: Users,         label: "Role",        value: role.charAt(0) + role.slice(1).toLowerCase(), iconBg: "bg-warning/10", iconColor: "text-warning" },
          { icon: Clock,         label: "Last Active", value: lastActive,                 iconBg: "bg-info/10",     iconColor: "text-info" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border/60 bg-card p-4">
            <div className="flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconBg}`}>
                <stat.icon className={`h-4 w-4 ${stat.iconColor}`} />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/40">{stat.label}</p>
                <p className="text-lg font-bold font-display text-sidebar-foreground truncate max-w-[100px]">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Member info */}
        <div className="rounded-2xl border border-border/60 bg-card">
          <div className="px-5 py-4 border-b border-border/60">
            <h2 className="text-sm font-semibold text-sidebar-foreground">Member Information</h2>
          </div>
          <div className="p-5 space-y-4">
            {[
              { icon: Mail,       label: "Email",       value: email },
              { icon: Phone,      label: "Phone",       value: phone },
              { icon: ShieldCheck,label: "Role",        value: role.charAt(0) + role.slice(1).toLowerCase() },
              { icon: Building2,  label: "Department",  value: department },
              { icon: Clock,      label: "Joined",      value: joinedLabel },
              { icon: Clock,      label: "Last Active", value: lastActive },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50">
                    <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                  </div>
                  <span className="text-xs text-sidebar-foreground/50">{item.label}</span>
                </div>
                <span className="text-sm font-medium text-sidebar-foreground/80">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Ticket Activity</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-sidebar-foreground/60">Assigned</span>
                <span className="text-sm font-semibold text-sidebar-foreground">{ticketsAssigned}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-sidebar-foreground/60">Resolved</span>
                <span className="text-sm font-semibold text-growth">{ticketsResolved}</span>
              </div>
              {ticketsAssigned > 0 && (
                <>
                  <div className="h-1.5 w-full rounded-full bg-sidebar-foreground/10 overflow-hidden">
                    <div
                      className="h-1.5 rounded-full bg-growth transition-all"
                      style={{ width: `${Math.min((ticketsResolved / ticketsAssigned) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-sidebar-foreground/40">
                    {((ticketsResolved / ticketsAssigned) * 100).toFixed(0)}% resolution rate
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Quick Actions</h2>
            </div>
            <div className="p-4 space-y-2">
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <Mail className="h-4 w-4" /> Send Email
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <Pencil className="h-4 w-4" /> Change Role
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/dashboard/audit-logs?search=${encodeURIComponent(fullName)}`)}
                className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground"
              >
                <ExternalLink className="h-4 w-4" /> View Audit Logs
              </Button>
              <Separator className="my-2 bg-border/60" />
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-warning/30 h-10 text-sm text-warning hover:bg-warning/10">
                <Ban className="h-4 w-4" /> Deactivate
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-critical/30 h-10 text-sm text-critical hover:bg-critical/10">
                <Trash2 className="h-4 w-4" /> Remove from Team
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
