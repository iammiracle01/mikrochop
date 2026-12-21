"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Bell, Check, CheckCheck, Search, X, Filter,
  AlertTriangle, Info, CheckCircle2, AlertCircle,
  Building2, ShieldCheck, CreditCard, ShoppingCart,
  Users, Settings, ExternalLink, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePlatformAlerts, useAuditLogs } from "@/lib/hooks/use-platform";

// ── Types ─────────────────────────────────────────────────────────

type Priority = "critical" | "warning" | "info" | "success";
type Category = "system" | "billing" | "tenant" | "order" | "security" | "user";

interface Notification {
  id:           string;
  title:        string;
  message:      string;
  category:     Category;
  priority:     Priority;
  read:         boolean;
  actionLabel:  string | null;
  actionHref:   string | null;
  tenantName:   string | null;
  timestampISO: string;
  timestamp:    string;
}

function relativeTime(iso: string) {
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const mins  = Math.floor(diff / 60_000);
    const hours = Math.floor(diff / 3_600_000);
    const days  = Math.floor(diff / 86_400_000);
    if (mins  < 1)  return "Just now";
    if (mins  < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days  < 7)  return `${days}d ago`;
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  } catch { return "—"; }
}

// Map audit action → notification category/priority
const actionMap: Record<string, { category: Category; priority: Priority }> = {
  SUSPEND:    { category: "tenant",   priority: "warning" },
  REACTIVATE: { category: "tenant",   priority: "success" },
  DELETE:     { category: "tenant",   priority: "critical" },
  UPDATE:     { category: "system",   priority: "info" },
  BAN:        { category: "user",     priority: "critical" },
  CREATE:     { category: "system",   priority: "info" },
};

// ── Config ────────────────────────────────────────────────────────

const priorityConfig: Record<Priority, { icon: React.ElementType; color: string; bg: string; border: string }> = {
  critical: { icon: AlertCircle,  color: "text-critical", bg: "bg-critical/10", border: "border-critical/20" },
  warning:  { icon: AlertTriangle,color: "text-warning",  bg: "bg-warning/10",  border: "border-warning/20" },
  success:  { icon: CheckCircle2, color: "text-growth",   bg: "bg-growth/10",   border: "border-growth/20" },
  info:     { icon: Info,         color: "text-info",     bg: "bg-info/10",     border: "border-info/20" },
};

const categoryConfig: Record<Category, { icon: React.ElementType; label: string }> = {
  system:   { icon: Settings,    label: "System" },
  billing:  { icon: CreditCard,  label: "Billing" },
  tenant:   { icon: Building2,   label: "Tenant" },
  order:    { icon: ShoppingCart,label: "Order" },
  security: { icon: ShieldCheck, label: "Security" },
  user:     { icon: Users,       label: "User" },
};

const categoryFilters = [
  { value: "all", label: "All Categories" },
  ...Object.entries(categoryConfig).map(([v, c]) => ({ value: v, label: c.label })),
];

const priorityFilters = [
  { value: "all",      label: "All Priorities" },
  { value: "critical", label: "Critical" },
  { value: "warning",  label: "Warning" },
  { value: "success",  label: "Success" },
  { value: "info",     label: "Info" },
];

function FilterDropdown({ label, icon: Icon, value, onChange, options }: {
  label: string; icon: React.ElementType; value: string;
  onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  const activeLabel = options.find((o) => o.value === value)?.label;
  const isFiltered = value !== "all";
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`gap-1.5 rounded-lg h-9 px-3 text-xs font-medium focus-visible:ring-0 ${
          isFiltered ? "border-action/40 bg-action/5 text-action" : "border-border/60 text-sidebar-foreground/70"
        }`}>
          <Icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{activeLabel}</span>
          <span className="sm:hidden">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
        <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">{label}</DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border/60" />
        {options.map((opt) => (
          <DropdownMenuItem key={opt.value} onClick={() => onChange(opt.value)}
            className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer ${
              value === opt.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
            }`}>
            {opt.label}
            {value === opt.value && <Check className="h-3.5 w-3.5 text-action" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─────────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const router = useRouter();

  const { data: alertsData, isLoading: alertsLoading } = usePlatformAlerts();
  const { data: auditData,  isLoading: auditLoading  } = useAuditLogs({ limit: 30 } as any);

  const isLoading = alertsLoading || auditLoading;

  // Build notifications from real data
  const baseNotifications = useMemo<Notification[]>(() => {
    const list: Notification[] = [];

    // Active alerts → critical/warning notifications (always unread)
    for (const alert of alertsData?.alerts ?? []) {
      const priority: Priority = alert.severity === "critical" ? "critical"
                                : alert.severity === "warning"  ? "warning"
                                : "info";
      const href = alert.action?.toLowerCase().includes("ticket")  ? "/dashboard/support"
                 : alert.action?.toLowerCase().includes("tenant")  ? "/dashboard/tenants"
                 : alert.action?.toLowerCase().includes("inquir")  ? "/dashboard/inquiries"
                 : null;
      list.push({
        id:           `alert-${alert.id}`,
        title:        alert.title,
        message:      alert.description,
        category:     "system",
        priority,
        read:         false,
        actionLabel:  alert.action ?? null,
        actionHref:   href,
        tenantName:   null,
        timestampISO: new Date().toISOString(),
        timestamp:    "Active now",
      });
    }

    // Recent audit logs → activity notifications
    for (const log of auditData?.data ?? []) {
      const map  = actionMap[log.action] ?? { category: "system" as Category, priority: "info" as Priority };
      const actor = log.user
        ? `${log.user.firstName ?? ""} ${log.user.lastName ?? ""}`.trim() || log.user.email
        : "System";
      list.push({
        id:           `audit-${log.id}`,
        title:        `${log.action} — ${log.entity}`,
        message:      `${actor} performed ${log.action.toLowerCase()} on ${log.entity}${log.entityId ? ` (${log.entityId.slice(0, 8)}…)` : ""}`,
        category:     map.category,
        priority:     map.priority,
        read:         true,
        actionLabel:  null,
        actionHref:   null,
        tenantName:   null,
        timestampISO: log.createdAt,
        timestamp:    relativeTime(log.createdAt),
      });
    }

    return list;
  }, [alertsData, auditData]);

  const [readState, setReadState] = useState<Record<string, boolean>>({});
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const notifications = useMemo(
    () => baseNotifications
      .filter((n) => !dismissed.has(n.id))
      .map((n) => ({ ...n, read: readState[n.id] ?? n.read })),
    [baseNotifications, readState, dismissed],
  );

  const [search,         setSearch]         = useState("");
  const [readFilter,     setReadFilter]     = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = useMemo(() => {
    let result = [...notifications];
    if (search) {
      const s = search.toLowerCase();
      result = result.filter((n) => n.title.toLowerCase().includes(s) || n.message.toLowerCase().includes(s));
    }
    if (readFilter === "unread")   result = result.filter((n) => !n.read);
    if (readFilter === "read")     result = result.filter((n) =>  n.read);
    if (categoryFilter !== "all")  result = result.filter((n) => n.category === categoryFilter);
    if (priorityFilter !== "all")  result = result.filter((n) => n.priority === priorityFilter);
    return result;
  }, [notifications, search, readFilter, categoryFilter, priorityFilter]);

  const markAsRead = (id: string) => setReadState((p) => ({ ...p, [id]: true }));
  const markAllRead = () => {
    const patch: Record<string, boolean> = {};
    notifications.forEach((n) => { patch[n.id] = true; });
    setReadState((p) => ({ ...p, ...patch }));
  };
  const dismiss = (id: string) => setDismissed((p) => new Set([...p, id]));

  const activeFiltersCount = [categoryFilter, priorityFilter].filter((f) => f !== "all").length + (readFilter !== "all" ? 1 : 0);

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <Bell className="h-4.5 w-4.5 text-action" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-critical px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Notifications</h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "All caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" onClick={markAllRead} className="gap-2 rounded-xl border-border/60 h-9 px-3 text-sm w-fit">
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </Button>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
          <input type="text" placeholder="Search notifications…" value={search} onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none focus:border-action/50 focus:ring-2 focus:ring-action/20 transition-all" />
          {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40"><X className="h-3.5 w-3.5" /></button>}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center rounded-lg border border-border/60 bg-card p-0.5">
            {[{ value: "all", label: "All" }, { value: "unread", label: "Unread" }, { value: "read", label: "Read" }].map((opt) => (
              <button key={opt.value} onClick={() => setReadFilter(opt.value)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${readFilter === opt.value ? "bg-action text-action-foreground shadow-sm" : "text-sidebar-foreground/50"}`}>
                {opt.label}
              </button>
            ))}
          </div>
          <FilterDropdown label="Category" icon={Filter}         value={categoryFilter} onChange={setCategoryFilter} options={categoryFilters} />
          <FilterDropdown label="Priority" icon={AlertTriangle}  value={priorityFilter} onChange={setPriorityFilter} options={priorityFilters} />
          {activeFiltersCount > 0 && (
            <button onClick={() => { setReadFilter("all"); setCategoryFilter("all"); setPriorityFilter("all"); }} className="text-xs text-action underline ml-1">
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Feed */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-sidebar-foreground/30 gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading notifications…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-20 text-sidebar-foreground/30">
          <Bell className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
          <p className="text-sm font-medium">No notifications found</p>
          <p className="text-xs mt-1">Try adjusting your filters.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((notif) => {
            const pc = priorityConfig[notif.priority];
            const cc = categoryConfig[notif.category];
            const PriorityIcon  = pc.icon;
            const CategoryIcon  = cc.icon;

            return (
              <div key={notif.id} className={`rounded-xl border transition-all duration-150 ${
                notif.read ? "border-border/40 bg-card/60" : `${pc.border} ${pc.bg}`
              }`}>
                <div className="flex items-start gap-3 p-4">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl mt-0.5 ${
                    notif.read ? "bg-sidebar-accent/50" : pc.bg
                  }`}>
                    <PriorityIcon className={`h-4 w-4 ${notif.read ? "text-sidebar-foreground/40" : pc.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className={`text-sm font-semibold ${notif.read ? "text-sidebar-foreground/60" : "text-sidebar-foreground"}`}>
                            {notif.title}
                          </p>
                          {!notif.read && <span className="h-2 w-2 rounded-full bg-action shrink-0" />}
                        </div>
                        <p className={`text-xs leading-relaxed ${notif.read ? "text-sidebar-foreground/40" : "text-sidebar-foreground/60"}`}>
                          {notif.message}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap pt-0.5">
                          <div className="flex items-center gap-1">
                            <CategoryIcon className="h-3 w-3 text-sidebar-foreground/30" />
                            <span className="text-[11px] text-sidebar-foreground/40">{cc.label}</span>
                          </div>
                          {notif.tenantName && (
                            <><span className="text-sidebar-foreground/20">·</span><span className="text-[11px] text-sidebar-foreground/40">{notif.tenantName}</span></>
                          )}
                          <span className="text-sidebar-foreground/20">·</span>
                          <span className="text-[11px] text-sidebar-foreground/30">{notif.timestamp}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {notif.actionHref && (
                          <Button variant="ghost" size="icon" onClick={() => { markAsRead(notif.id); router.push(notif.actionHref!); }}
                            className="h-7 w-7 rounded-lg text-sidebar-foreground/30 hover:text-action hover:bg-action/10" title={notif.actionLabel ?? "View"}>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {!notif.read && (
                          <Button variant="ghost" size="icon" onClick={() => markAsRead(notif.id)}
                            className="h-7 w-7 rounded-lg text-sidebar-foreground/30 hover:text-growth hover:bg-growth/10" title="Mark as read">
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => dismiss(notif.id)}
                          className="h-7 w-7 rounded-lg text-sidebar-foreground/30 hover:text-critical hover:bg-critical/10" title="Dismiss">
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    {notif.actionLabel && notif.actionHref && (
                      <button onClick={() => { markAsRead(notif.id); router.push(notif.actionHref!); }}
                        className="mt-2 text-xs font-medium text-action hover:text-action/80 transition-colors inline-flex items-center gap-1">
                        {notif.actionLabel}
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <p className="text-xs text-sidebar-foreground/40 text-center pt-2">
            Showing {filtered.length} of {notifications.length} notifications
          </p>
        </div>
      )}
    </div>
  );
}
