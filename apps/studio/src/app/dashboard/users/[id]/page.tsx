"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft, Mail, Phone, MapPin, Clock, ShoppingCart, CreditCard,
  Building2, ShieldCheck, Ban, Trash2, MoreHorizontal, Send, KeyRound,
  Users, ExternalLink, RefreshCw, AlertCircle,
} from "lucide-react";
import { Badge }   from "@/components/ui/badge";
import { Button }  from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  usePlatformUser,
  useSuspendUser,
  useBanUser,
  useReactivateUser,
  platformKeys,
} from "@/lib/hooks/use-platform";
import { useQueryClient } from "@tanstack/react-query";

// ── Style maps ────────────────────────────────────────────────────────────────

const statusStyles: Record<string, string> = {
  ACTIVE:    "bg-growth/10 text-growth border-growth/20",
  INACTIVE:  "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
  SUSPENDED: "bg-critical/10 text-critical border-critical/20",
  BANNED:    "bg-critical/10 text-critical border-critical/20",
  INVITED:   "bg-warning/10 text-warning border-warning/20",
};

const roleStyles: Record<string, string> = {
  ADMIN:    "bg-action/10 text-action border-action/20",
  MANAGER:  "bg-info/10 text-info border-info/20",
  STAFF:    "bg-sidebar-foreground/8 text-sidebar-foreground/70 border-sidebar-foreground/20",
  CUSTOMER: "bg-sidebar-foreground/5 text-sidebar-foreground/50 border-sidebar-foreground/20",
};

const roleLabels: Record<string, string> = {
  ADMIN: "Admin", MANAGER: "Manager", STAFF: "Staff", CUSTOMER: "Customer",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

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
    if (mins < 2)   return "just now";
    if (mins < 60)  return `${mins} mins ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs  < 24)  return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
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

// ── Page ─────────────────────────────────────────────────────────────────────

export default function UserDetailPage() {
  const params  = useParams();
  const router  = useRouter();
  const userId  = params.id as string;
  const queryClient = useQueryClient();

  const { data: user, isLoading, isError } = usePlatformUser(userId);
  const suspendMut    = useSuspendUser();
  const banMut        = useBanUser();
  const reactivateMut = useReactivateUser();

  const [confirmBan,  setConfirmBan]  = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <SkeletonBlock className="h-14 w-14 rounded-2xl" />
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-48" />
            <SkeletonBlock className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <SkeletonBlock className="h-64 rounded-2xl" />
          </div>
          <SkeletonBlock className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-sidebar-foreground/40">
        <p className="text-lg font-medium">User not found</p>
        <Button variant="outline" onClick={() => router.back()} className="mt-4 gap-2 rounded-xl">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>
    );
  }

  // ── Normalise API response ──────────────────────────────────────────────────
  const fullName     = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.username || "—";
  const userInitials = initials(user.firstName, user.lastName);
  const role         = user.role ?? "CUSTOMER";
  const status       = user.status ?? "ACTIVE";
  const email        = user.email ?? "—";
  const phone        = user.phone ?? "—";
  const location     = [user.city, user.state, user.country].filter(Boolean).join(", ") || "—";
  const tenantName   = user.tenant?.name ?? user.tenantName ?? "—";
  const tenantId     = user.tenantId ?? user.tenant?.id ?? null;

  const orderCount   = user._count?.orders ?? user.orders ?? 0;
  const totalSpent   = user.totalSpent ?? 0;
  const currency     = user.tenant?.currency ?? "NGN";
  const spentLabel   = totalSpent > 0
    ? `${currency === "NGN" ? "₦" : "$"}${totalSpent.toLocaleString()}`
    : "—";

  const joinedLabel    = fmtDate(user.createdAt);
  const lastLoginLabel = fmtRelative(user.lastLoginAt ?? user.updatedAt);

  const isSuspended  = status === "SUSPENDED";
  const isBanned     = status === "BANNED";
  const canReactivate = isSuspended || isBanned;
  const isCustomer   = role === "CUSTOMER";

  return (
    <div className="space-y-6 page-enter">

      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}
            className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-action/10 text-base font-bold text-action">
              {userInitials}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">
                  {fullName}
                </h1>
                <Badge className={`rounded-full border text-[11px] ${roleStyles[role] ?? ""}`}>
                  {roleLabels[role] ?? role}
                </Badge>
                <Badge className={`rounded-full border text-[11px] capitalize ${statusStyles[status] ?? ""}`}>
                  {status.toLowerCase()}
                </Badge>
              </div>
              <p className="text-sm text-sidebar-foreground/50">{email}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          <Button variant="outline" className="gap-2 rounded-xl border-border/60 h-9 px-3 text-sm">
            <Mail className="h-3.5 w-3.5" /> Send Email
          </Button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-border/60 focus-visible:ring-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-48 rounded-xl border-border/60 bg-card p-1 shadow-lg">
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                <ShieldCheck className="h-3.5 w-3.5" /> Change Role
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                <KeyRound className="h-3.5 w-3.5" /> Reset Password
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                <Send className="h-3.5 w-3.5" /> Resend Invite
              </DropdownMenuItem>
              {tenantId && (
                <DropdownMenuItem
                  onClick={() => router.push(`/dashboard/tenants/${tenantId}`)}
                  className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View Tenant
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator className="my-1 bg-border/60" />
              {canReactivate ? (
                <DropdownMenuItem
                  disabled={reactivateMut.isPending}
                  onClick={() => reactivateMut.mutate({ userId })}
                  className="gap-2 rounded-lg px-2.5 py-2 text-sm text-growth focus:text-growth focus:bg-growth/10 hover:bg-growth/10 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reactivate User
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  disabled={suspendMut.isPending}
                  onClick={() => suspendMut.mutate({ userId })}
                  className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer"
                >
                  <Ban className="h-3.5 w-3.5" /> Suspend User
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                disabled={banMut.isPending}
                onClick={() => setConfirmBan(true)}
                className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Ban User
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ── Ban confirm ── */}
      {confirmBan && (
        <div className="rounded-2xl border border-critical/20 bg-critical/5 p-4 flex items-center gap-4">
          <AlertCircle className="h-5 w-5 text-critical shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-sidebar-foreground">Ban this user?</p>
            <p className="text-xs text-sidebar-foreground/50 mt-0.5">The user will be permanently blocked from accessing the platform.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button size="sm" variant="outline" onClick={() => setConfirmBan(false)} className="rounded-xl h-8 text-xs border-border/60">Cancel</Button>
            <Button
              size="sm"
              disabled={banMut.isPending}
              onClick={() => {
                banMut.mutate({ userId }, {
                  onSuccess: () => {
                    queryClient.invalidateQueries({ queryKey: platformKeys.user(userId) });
                    setConfirmBan(false);
                  },
                });
              }}
              className="rounded-xl h-8 text-xs bg-critical text-white hover:bg-critical/90"
            >
              {banMut.isPending ? "Banning…" : "Ban User"}
            </Button>
          </div>
        </div>
      )}

      {/* ── Status banner ── */}
      {(isSuspended || isBanned) && (
        <div className="rounded-2xl border border-critical/20 bg-critical/5 p-4 flex items-center gap-3">
          <Ban className="h-5 w-5 text-critical shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-sidebar-foreground">
              {isBanned ? "This user has been banned" : "This user is suspended"}
            </p>
            <p className="text-xs text-sidebar-foreground/50 mt-0.5">
              {isBanned ? "The user is permanently blocked from the platform." : "The user cannot log in. Reactivate to restore access."}
            </p>
          </div>
          <Button
            size="sm"
            disabled={reactivateMut.isPending}
            onClick={() => reactivateMut.mutate({ userId })}
            className="ml-auto shrink-0 rounded-xl h-8 bg-growth text-white hover:bg-growth/90 text-xs"
          >
            {reactivateMut.isPending ? "Reactivating…" : "Reactivate"}
          </Button>
        </div>
      )}

      {/* ── Stats — customers only ── */}
      {isCustomer && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { icon: ShoppingCart, label: "Orders",     value: orderCount.toLocaleString(), iconBg: "bg-action/10",   iconColor: "text-action" },
            { icon: CreditCard,   label: "Total Spent", value: spentLabel,                 iconBg: "bg-growth/10",   iconColor: "text-growth" },
            { icon: Building2,    label: "Tenant",      value: tenantName,                 iconBg: "bg-premium/10",  iconColor: "text-premium" },
            { icon: Clock,        label: "Last Login",  value: lastLoginLabel,             iconBg: "bg-warning/10",  iconColor: "text-warning" },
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
      )}

      {/* ── Content ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">

          {/* User info */}
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">User Information</h2>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { icon: Users,      label: "Full Name",   value: fullName },
                  { icon: Mail,       label: "Email",       value: email },
                  { icon: Phone,      label: "Phone",       value: phone },
                  { icon: MapPin,     label: "Location",    value: location },
                  { icon: Building2,  label: "Tenant",      value: tenantName },
                  { icon: ShieldCheck,label: "Role",        value: roleLabels[role] ?? role },
                  { icon: CreditCard, label: "Joined",      value: joinedLabel },
                  { icon: Clock,      label: "Last Login",  value: lastLoginLabel },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50">
                      <item.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-sidebar-foreground/40">{item.label}</p>
                      <p className="text-sm font-medium text-sidebar-foreground/80 truncate">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order history — customers only */}
          {isCustomer && (
            <div className="rounded-2xl border border-border/60 bg-card">
              <div className="px-5 py-4 border-b border-border/60">
                <h2 className="text-sm font-semibold text-sidebar-foreground">Order History</h2>
              </div>
              <div className="flex items-center justify-center py-12 text-sidebar-foreground/30">
                <p className="text-sm">Order history will appear here</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Quick Actions</h2>
            </div>
            <div className="p-4 space-y-2">
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <Mail className="h-4 w-4" /> Send Email
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <ShieldCheck className="h-4 w-4" /> Change Role
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">
                <KeyRound className="h-4 w-4" /> Reset Password
              </Button>
              {tenantId && (
                <Button
                  variant="outline"
                  onClick={() => router.push(`/dashboard/tenants/${tenantId}`)}
                  className="w-full justify-start gap-2.5 rounded-xl border-border/60 h-10 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground"
                >
                  <ExternalLink className="h-4 w-4" /> View Tenant
                </Button>
              )}
              <Separator className="my-2 bg-border/60" />
              {canReactivate ? (
                <Button
                  variant="outline"
                  disabled={reactivateMut.isPending}
                  onClick={() => reactivateMut.mutate({ userId })}
                  className="w-full justify-start gap-2.5 rounded-xl border-growth/30 h-10 text-sm text-growth hover:bg-growth/10"
                >
                  <RefreshCw className="h-4 w-4" />
                  {reactivateMut.isPending ? "Reactivating…" : "Reactivate User"}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  disabled={suspendMut.isPending}
                  onClick={() => suspendMut.mutate({ userId })}
                  className="w-full justify-start gap-2.5 rounded-xl border-warning/30 h-10 text-sm text-warning hover:bg-warning/10"
                >
                  <Ban className="h-4 w-4" />
                  {suspendMut.isPending ? "Suspending…" : "Suspend User"}
                </Button>
              )}
              <Button
                variant="outline"
                disabled={banMut.isPending}
                onClick={() => setConfirmBan(true)}
                className="w-full justify-start gap-2.5 rounded-xl border-critical/30 h-10 text-sm text-critical hover:bg-critical/10"
              >
                <Trash2 className="h-4 w-4" /> Ban User
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Recent Activity</h2>
            </div>
            <div className="p-4 space-y-3">
              {[
                { action: "Logged in",       time: lastLoginLabel },
                { action: "Account created", time: joinedLabel },
              ].map((log, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-action/50" />
                  <div className="min-w-0">
                    <p className="text-sm text-sidebar-foreground/70">{log.action}</p>
                    <p className="text-[11px] text-sidebar-foreground/40">{log.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
