"use client";
import { SearchableFilter } from "../_components/searchable-filter";
import {
  useState,
  useMemo,
  Suspense,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  ScrollText,
  Search,
  X,
  Download,
  ArrowUpDown,
  Check,
  Building2,
  Filter,
  User,
  Plus,
  Pencil,
  Trash2,
  LogIn,
  LogOut,
  FileDown,
  FileUp,
  Ban,
  CheckCircle,
  UserPlus,
  UserMinus,
  ChevronDown,
  Calendar,
} from "lucide-react";
import { Badge }  from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton }    from "@/components/ui/skeleton";
import { useAuditLogs } from "@/lib/hooks/use-platform";

const DAY = 86400000;

const actionConfig: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  create:   { label: "Created",    icon: Plus,       color: "text-growth",                     bg: "bg-growth/10" },
  update:   { label: "Updated",    icon: Pencil,     color: "text-action",                     bg: "bg-action/10" },
  delete:   { label: "Deleted",    icon: Trash2,     color: "text-critical",                   bg: "bg-critical/10" },
  login:    { label: "Logged in",  icon: LogIn,      color: "text-info",                       bg: "bg-info/10" },
  logout:   { label: "Logged out", icon: LogOut,     color: "text-sidebar-foreground/50",      bg: "bg-sidebar-foreground/10" },
  export:   { label: "Exported",   icon: FileDown,   color: "text-premium",                    bg: "bg-premium/10" },
  import:   { label: "Imported",   icon: FileUp,     color: "text-premium",                    bg: "bg-premium/10" },
  suspend:  { label: "Suspended",  icon: Ban,        color: "text-critical",                   bg: "bg-critical/10" },
  activate: { label: "Activated",  icon: CheckCircle,color: "text-growth",                     bg: "bg-growth/10" },
  assign:   { label: "Assigned",   icon: UserPlus,   color: "text-action",                     bg: "bg-action/10" },
  revoke:   { label: "Revoked",    icon: UserMinus,  color: "text-warning",                    bg: "bg-warning/10" },
};

const actionFilters = [
  { value: "all", label: "All Actions" },
  { value: "create", label: "Create" },
  { value: "update", label: "Update" },
  { value: "delete", label: "Delete" },
  { value: "login", label: "Login" },
  { value: "logout", label: "Logout" },
  { value: "export", label: "Export" },
  { value: "import", label: "Import" },
  { value: "suspend", label: "Suspend" },
  { value: "activate", label: "Activate" },
  { value: "assign", label: "Assign" },
  { value: "revoke", label: "Revoke" },
];

const resourceFilters = [
  { value: "all", label: "All Resources" },
  { value: "Tenant", label: "Tenant" },
  { value: "User", label: "User" },
  { value: "Product", label: "Product" },
  { value: "Order", label: "Order" },
  { value: "Subscription", label: "Subscription" },
  { value: "TenantMember", label: "Member" },
  { value: "Session", label: "Session" },
  { value: "Report", label: "Report" },
];

const dateRanges = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

const sorts = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

function mapLog(raw: any) {
  const createdAt = raw.createdAt ?? raw.timestampISO ?? raw.timestamp;
  const d = createdAt ? new Date(createdAt) : new Date();
  return {
    id:           raw.id,
    actorId:      raw.actorId ?? raw.actor?.id ?? "",
    actorName:    raw.actorName ?? raw.actor?.firstName ? `${raw.actor.firstName} ${raw.actor.lastName ?? ""}`.trim() : "Unknown",
    actorEmail:   raw.actorEmail ?? raw.actor?.email ?? "",
    actorRole:    raw.actorRole ?? raw.actor?.role ?? "Admin",
    action:       (raw.action ?? "update").toLowerCase(),
    resource:     raw.entity ?? raw.resource ?? "Unknown",
    resourceId:   raw.entityId ?? raw.resourceId ?? null,
    resourceName: raw.entityName ?? raw.resourceName ?? null,
    tenantId:     raw.tenantId ?? null,
    tenantName:   raw.tenantName ?? raw.tenant?.name ?? null,
    description:  raw.description ?? raw.details ?? "",
    ipAddress:    raw.ipAddress ?? raw.ip ?? "—",
    userAgent:    raw.userAgent ?? "—",
    metadata:     raw.metadata ?? null,
    timestampISO: createdAt ?? d.toISOString(),
    timestamp:    d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    time:         d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
  };
}

function FilterDropdown({ label, icon: Icon, value, onChange, options }: {
  label: string; icon: React.ElementType; value: string;
  onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  const activeLabel = options.find((o) => o.value === value)?.label;
  const isFiltered = value !== "all";
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`gap-1.5 rounded-lg h-9 px-3 text-xs font-medium focus-visible:ring-0 focus-visible:ring-offset-0 ${
          isFiltered ? "border-action/40 bg-action/5 text-action hover:bg-action/10" : "border-border/60 text-sidebar-foreground/70 hover:text-sidebar-foreground"
        }`}>
          <Icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{activeLabel}</span>
          <span className="sm:hidden">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-44 max-h-64 overflow-y-auto rounded-xl border-border/60 bg-card p-1 shadow-lg">
        <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">{label}</DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border/60" />
        {options.map((opt) => (
          <DropdownMenuItem key={opt.value} onClick={() => onChange(opt.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
            value === opt.value ? "bg-action/10 text-action font-medium focus:bg-action/15 focus:text-action" : "text-sidebar-foreground/70"
          }`}>{opt.label}{value === opt.value && <Check className="h-3.5 w-3.5 text-action" />}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AuditLogsContent() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [actionFilter, setActionFilter] = useState("all");
  const [resourceFilter, setResourceFilter] = useState("all");
  const [tenantFilter, setTenantFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const { data, isLoading } = useAuditLogs({ limit: 500 });

  const logs = useMemo(() => (data?.data ?? []).map(mapLog), [data]);

  const tenantOptions = useMemo(() => {
    const seen = new Map<string, string>();
    logs.forEach((l) => {
      if (l.tenantId && l.tenantName) seen.set(l.tenantId, l.tenantName);
    });
    return [
      { value: "all",      label: "All Tenants" },
      { value: "platform", label: "Platform (no tenant)" },
      ...Array.from(seen.entries()).map(([id, name]) => ({ value: id, label: name })),
    ];
  }, [logs]);

  const actorFilters = useMemo(() => {
    const seen = new Map<string, string>();
    logs.forEach((l) => { if (l.actorId && l.actorName) seen.set(l.actorId, l.actorName); });
    return [
      { value: "all", label: "All Actors" },
      ...Array.from(seen.entries()).map(([id, name]) => ({ value: id, label: name })),
    ];
  }, [logs]);

  const activeFiltersCount = [actionFilter, resourceFilter, tenantFilter, actorFilter, dateRange].filter((f) => f !== "all").length;

  const filtered = useMemo(() => {
    let result = [...logs];

    if (search) {
      const s = search.toLowerCase();
      result = result.filter((l) =>
        l.description.toLowerCase().includes(s) ||
        l.actorName.toLowerCase().includes(s) ||
        l.actorEmail.toLowerCase().includes(s) ||
        (l.resourceName?.toLowerCase().includes(s) ?? false) ||
        (l.tenantName?.toLowerCase().includes(s) ?? false) ||
        l.resource.toLowerCase().includes(s) ||
        l.ipAddress.includes(s)
      );
    }

    if (actionFilter !== "all")   result = result.filter((l) => l.action === actionFilter);
    if (resourceFilter !== "all") result = result.filter((l) => l.resource === resourceFilter);
    if (actorFilter !== "all")    result = result.filter((l) => l.actorId === actorFilter);

    if (tenantFilter !== "all") {
      if (tenantFilter === "platform") {
        result = result.filter((l) => l.tenantId === null);
      } else {
        result = result.filter((l) => l.tenantId === tenantFilter);
      }
    }

    if (dateRange !== "all") {
      const now = Date.now();
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
      const yesterdayStart = new Date(todayStart.getTime() - DAY);
      result = result.filter((l) => {
        const time = new Date(l.timestampISO).getTime();
        switch (dateRange) {
          case "today":     return time >= todayStart.getTime();
          case "yesterday": return time >= yesterdayStart.getTime() && time < todayStart.getTime();
          case "7d":        return time >= now - 7 * DAY;
          case "30d":       return time >= now - 30 * DAY;
          default:          return true;
        }
      });
    }

    result.sort((a, b) => {
      const aTime = new Date(a.timestampISO).getTime();
      const bTime = new Date(b.timestampISO).getTime();
      return sortBy === "newest" ? bTime - aTime : aTime - bTime;
    });

    return result;
  }, [logs, search, actionFilter, resourceFilter, tenantFilter, actorFilter, dateRange, sortBy]);

  const resetFilters = () => {
    setActionFilter("all"); setResourceFilter("all");
    setTenantFilter("all"); setActorFilter("all"); setDateRange("all");
  };

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <ScrollText className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Audit Logs</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">
          Complete history of all actions performed across the Mikrochop platform.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
          <input type="text" placeholder="Search by action, actor, resource, IP..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
          {search && (<button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <FilterDropdown label="Action"   icon={Filter}   value={actionFilter}   onChange={setActionFilter}   options={actionFilters} />
          <FilterDropdown label="Resource" icon={Filter}   value={resourceFilter} onChange={setResourceFilter} options={resourceFilters} />
          <SearchableFilter label="Tenant" icon={Building2} value={tenantFilter}  onChange={setTenantFilter}  options={tenantOptions} />
          <SearchableFilter label="Actor"  icon={User}     value={actorFilter}    onChange={setActorFilter}    options={actorFilters} />
          <FilterDropdown label="Date"     icon={Calendar} value={dateRange}      onChange={setDateRange}      options={dateRanges} />

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground focus-visible:ring-0 focus-visible:ring-offset-0">
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{sorts.find((s) => s.value === sortBy)?.label}</span>
                <span className="lg:hidden">Sort</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-40 rounded-xl border-border/60 bg-card p-1 shadow-lg">
              {sorts.map((s) => (
                <DropdownMenuItem key={s.value} onClick={() => setSortBy(s.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
                  sortBy === s.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
                }`}>{s.label}{sortBy === s.value && <Check className="h-3.5 w-3.5 text-action" />}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground">
            <Download className="h-3.5 w-3.5" /><span className="hidden sm:inline">Export</span>
          </Button>

          {activeFiltersCount > 0 && (
            <button onClick={resetFilters} className="text-xs text-action hover:text-action/80 underline ml-1 whitespace-nowrap">
              Clear {activeFiltersCount} filter{activeFiltersCount > 1 ? "s" : ""}
            </button>
          )}
        </div>
      </div>

      {/* Log entries */}
      {isLoading ? (
        <div className="rounded-2xl border border-border/60 bg-card overflow-hidden divide-y divide-border/40">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="px-4 py-3 flex items-start gap-3">
              <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-3/4 rounded" />
                <Skeleton className="h-3 w-1/2 rounded" />
              </div>
              <Skeleton className="h-4 w-16 rounded shrink-0" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-border/60 bg-card flex flex-col items-center justify-center py-16 text-sidebar-foreground/40">
          <ScrollText className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
          <p className="text-sm font-medium">No logs found</p>
          <p className="text-xs mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/60 bg-card overflow-hidden divide-y divide-border/40">
          {filtered.map((log) => {
            const cfg = actionConfig[log.action] ?? actionConfig.update;
            const ActionIcon = cfg.icon;
            const isExpanded = expandedLog === log.id;

            return (
              <button
                key={log.id}
                onClick={() => setExpandedLog(isExpanded ? null : log.id)}
                className="w-full text-left px-4 py-3 transition-colors hover:bg-sidebar-accent/30 group"
              >
                <div className="flex items-start gap-3">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.bg} mt-0.5`}>
                    <ActionIcon className={`h-3.5 w-3.5 ${cfg.color}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm text-sidebar-foreground">
                          <span className="font-medium">{log.actorName}</span>
                          <span className="text-sidebar-foreground/50"> {cfg.label.toLowerCase()} </span>
                          <span className="font-medium">{log.resource}</span>
                          {log.resourceName && (
                            <span className="text-sidebar-foreground/50">: {log.resourceName}</span>
                          )}
                        </p>
                        <p className="text-xs text-sidebar-foreground/50">{log.description}</p>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        <div className="text-right">
                          <p className="text-[11px] text-sidebar-foreground/40">{log.timestamp}</p>
                          <p className="text-[10px] text-sidebar-foreground/30">{log.time}</p>
                        </div>
                        <ChevronDown className={`h-3.5 w-3.5 text-sidebar-foreground/30 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <Badge className={`rounded-full border-0 text-[10px] ${cfg.bg} ${cfg.color}`}>{cfg.label}</Badge>
                      <span className="text-[10px] text-sidebar-foreground/30">{log.resource}</span>
                      {log.tenantName && (
                        <>
                          <span className="text-sidebar-foreground/20">·</span>
                          <span className="text-[10px] text-sidebar-foreground/40">{log.tenantName}</span>
                        </>
                      )}
                      <span className="text-sidebar-foreground/20">·</span>
                      <span className="text-[10px] text-sidebar-foreground/30">{log.actorRole}</span>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 rounded-xl bg-sidebar-accent/30 p-3 space-y-2 text-xs" onClick={(e) => e.stopPropagation()}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sidebar-foreground/50">Actor</span>
                            <span className="font-medium text-sidebar-foreground/80">{log.actorName} ({log.actorEmail})</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sidebar-foreground/50">Role</span>
                            <span className="font-medium text-sidebar-foreground/80">{log.actorRole}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sidebar-foreground/50">IP Address</span>
                            <span className="font-mono text-sidebar-foreground/80">{log.ipAddress}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sidebar-foreground/50">User Agent</span>
                            <span className="text-sidebar-foreground/80">{log.userAgent}</span>
                          </div>
                          {log.resourceId && (
                            <div className="flex items-center justify-between">
                              <span className="text-sidebar-foreground/50">Resource ID</span>
                              <span className="font-mono text-sidebar-foreground/80">{log.resourceId}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-sidebar-foreground/50">Timestamp</span>
                            <span className="text-sidebar-foreground/80">{log.timestampISO} at {log.time}</span>
                          </div>
                        </div>

                        {log.metadata && (
                          <div className="pt-2 border-t border-border/40">
                            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-1.5">Metadata</p>
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(log.metadata).map(([key, val]) => (
                                <span key={key} className="text-[10px] px-2 py-0.5 rounded-full bg-sidebar-foreground/5 text-sidebar-foreground/60 font-mono">
                                  {key}: {String(val)}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <p className="text-xs text-sidebar-foreground/40 text-center">
        Showing {filtered.length} of {logs.length} log entries
      </p>
    </div>
  );
}

export default function AuditLogsPage() {
  return (
    <Suspense fallback={null}>
      <AuditLogsContent />
    </Suspense>
  );
}
