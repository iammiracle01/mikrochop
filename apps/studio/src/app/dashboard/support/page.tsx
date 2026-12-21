"use client";
import { TicketStats }     from "./_components/ticket-stats";
import { SearchableFilter } from "../_components/searchable-filter";
import { useState, useMemo } from "react";
import { useRouter }        from "next/navigation";
import {
  MessageSquare, Search, X, ArrowUpDown,
  Check, Building2, Filter, Tag,
} from "lucide-react";
import { Badge }    from "@/components/ui/badge";
import { Button }   from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTickets }  from "@/lib/hooks/use-platform";

const statusFilters = [
  { value: "all",         label: "All" },
  { value: "new",         label: "New" },
  { value: "open",        label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "waiting",     label: "Waiting" },
  { value: "resolved",    label: "Resolved" },
  { value: "closed",      label: "Closed" },
];

const priorityFilters = [
  { value: "all",    label: "All Priorities" },
  { value: "urgent", label: "Urgent" },
  { value: "high",   label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low",    label: "Low" },
];

const categoryFilters = [
  { value: "all",         label: "All Categories" },
  { value: "bug",         label: "Bug" },
  { value: "feature",     label: "Feature Request" },
  { value: "billing",     label: "Billing" },
  { value: "access",      label: "Access" },
  { value: "performance", label: "Performance" },
  { value: "integration", label: "Integration" },
  { value: "other",       label: "Other" },
];

const sorts = [
  { value: "newest",   label: "Created: newest" },
  { value: "oldest",   label: "Created: oldest" },
  { value: "priority", label: "Priority: urgent first" },
  { value: "updated",  label: "Recently updated" },
];

const statusDots: Record<string, string> = {
  new: "bg-info", open: "bg-action", in_progress: "bg-warning",
  waiting: "bg-premium", resolved: "bg-growth", closed: "bg-sidebar-foreground/30",
};
const statusLabels: Record<string, string> = {
  new: "New", open: "Open", in_progress: "In Progress",
  waiting: "Waiting", resolved: "Resolved", closed: "Closed",
};
const statusStyles: Record<string, string> = {
  new:         "bg-info/10 text-info border-info/20",
  open:        "bg-action/10 text-action border-action/20",
  in_progress: "bg-warning/10 text-warning border-warning/20",
  waiting:     "bg-premium/10 text-premium border-premium/20",
  resolved:    "bg-growth/10 text-growth border-growth/20",
  closed:      "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};
const priorityConfig: Record<string, { label: string; color: string }> = {
  urgent: { label: "Urgent", color: "text-critical bg-critical/10 border-critical/20" },
  high:   { label: "High",   color: "text-warning bg-warning/10 border-warning/20" },
  medium: { label: "Medium", color: "text-info bg-info/10 border-info/20" },
  low:    { label: "Low",    color: "text-sidebar-foreground/50 bg-sidebar-foreground/10 border-sidebar-foreground/20" },
};
const categoryLabels: Record<string, string> = {
  bug: "Bug", feature: "Feature", billing: "Billing", access: "Access",
  performance: "Performance", integration: "Integration", other: "Other",
};
const categoryStyles: Record<string, string> = {
  bug:         "bg-critical/10 text-critical",
  feature:     "bg-premium/10 text-premium",
  billing:     "bg-warning/10 text-warning",
  access:      "bg-info/10 text-info",
  performance: "bg-action/10 text-action",
  integration: "bg-growth/10 text-growth",
  other:       "bg-sidebar-foreground/5 text-sidebar-foreground/50",
};
const slaStyles: Record<string, string> = {
  on_track: "text-growth", at_risk: "text-warning", breached: "text-critical",
};
const priorityOrder: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

function mapTicket(raw: any) {
  const createdAt = raw.createdAt ?? raw.createdDate;
  const updatedAt = raw.updatedAt ?? createdAt;
  const d = createdAt ? new Date(createdAt) : new Date();
  const num = raw.ticketNumber ?? raw.number ?? `TKT-${raw.id?.slice(-4) ?? "0000"}`;
  return {
    id:            raw.id,
    ticketNumber:  num,
    subject:       raw.subject ?? raw.title ?? "(No subject)",
    description:   raw.description ?? raw.body ?? "",
    reporterName:  raw.reporterName ?? raw.reporter?.name ?? raw.reporter?.firstName ?? "Unknown",
    reporterEmail: raw.reporterEmail ?? raw.reporter?.email ?? "",
    tenantId:      raw.tenantId ?? null,
    tenantName:    raw.tenantName ?? raw.tenant?.name ?? null,
    category:      raw.category ?? "other",
    priority:      raw.priority ?? "medium",
    status:        raw.status ?? "open",
    assignedTo:    raw.assignedTo ?? raw.assignee?.firstName ?? null,
    slaStatus:     raw.slaStatus ?? null,
    tags:          raw.tags ?? [],
    messages:      raw.messages ?? [],
    createdDate:   createdAt ?? d.toISOString(),
    updatedDate:   updatedAt,
    createdAt:     d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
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
        }`}><Icon className="h-3.5 w-3.5" /><span className="hidden sm:inline">{activeLabel}</span><span className="sm:hidden">{label}</span></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-44 max-h-64 overflow-y-auto rounded-xl border-border/60 bg-card p-1 shadow-lg">
        <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">{label}</DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border/60" />
        {options.map((opt) => (
          <DropdownMenuItem key={opt.value} onClick={() => onChange(opt.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
            value === opt.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
          }`}>{opt.label}{value === opt.value && <Check className="h-3.5 w-3.5 text-action" />}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function SupportPage() {
  const router = useRouter();
  const [search, setSearch]                   = useState("");
  const [statusFilter, setStatusFilter]       = useState("all");
  const [priorityFilter, setPriorityFilter]   = useState("all");
  const [categoryFilter, setCategoryFilter]   = useState("all");
  const [tenantFilter, setTenantFilter]       = useState("all");
  const [sortBy, setSortBy]                   = useState("newest");

  const { data, isLoading } = useTickets({ limit: 500 });

  const tickets = useMemo(() => (data?.data ?? []).map(mapTicket), [data]);

  const tenantOptions = useMemo(() => {
    const seen = new Map<string, string>();
    tickets.forEach((t) => { if (t.tenantId && t.tenantName) seen.set(t.tenantId, t.tenantName); });
    return [
      { value: "all", label: "All Tenants" },
      ...Array.from(seen.entries()).map(([id, name]) => ({ value: id, label: name })),
    ];
  }, [tickets]);

  const counts = useMemo(() => ({
    all:         tickets.length,
    new:         tickets.filter((t) => t.status === "new").length,
    open:        tickets.filter((t) => t.status === "open").length,
    in_progress: tickets.filter((t) => t.status === "in_progress").length,
    waiting:     tickets.filter((t) => t.status === "waiting").length,
    resolved:    tickets.filter((t) => t.status === "resolved").length,
    closed:      tickets.filter((t) => t.status === "closed").length,
  }), [tickets]);

  const activeFiltersCount = [priorityFilter, categoryFilter, tenantFilter].filter((f) => f !== "all").length;

  const filtered = useMemo(() => {
    let result = [...tickets];
    if (search) {
      const s = search.toLowerCase();
      result = result.filter((t) =>
        t.subject.toLowerCase().includes(s) ||
        t.ticketNumber.toLowerCase().includes(s) ||
        t.reporterName.toLowerCase().includes(s) ||
        t.reporterEmail.toLowerCase().includes(s) ||
        (t.tenantName?.toLowerCase().includes(s) ?? false) ||
        t.tags.some((tag: string) => tag.toLowerCase().includes(s))
      );
    }
    if (statusFilter !== "all")   result = result.filter((t) => t.status === statusFilter);
    if (priorityFilter !== "all") result = result.filter((t) => t.priority === priorityFilter);
    if (categoryFilter !== "all") result = result.filter((t) => t.category === categoryFilter);
    if (tenantFilter !== "all")   result = result.filter((t) => t.tenantId === tenantFilter);

    result.sort((a, b) => {
      switch (sortBy) {
        case "newest":   return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
        case "oldest":   return new Date(a.createdDate).getTime() - new Date(b.createdDate).getTime();
        case "priority": return priorityOrder[a.priority] - priorityOrder[b.priority];
        case "updated":  return new Date(b.updatedDate).getTime() - new Date(a.updatedDate).getTime();
        default:         return 0;
      }
    });
    return result;
  }, [tickets, search, statusFilter, priorityFilter, categoryFilter, tenantFilter, sortBy]);

  return (
    <div className="space-y-6 page-enter">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <MessageSquare className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Support Tickets</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">Manage technical support requests and bug reports.</p>
      </div>

      <TicketStats tickets={tickets} />

      <div className="space-y-3">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border/60 bg-card p-1">
          {statusFilters.map((sf) => (
            <button key={sf.value} onClick={() => setStatusFilter(sf.value)} className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
              statusFilter === sf.value ? "bg-action text-action-foreground shadow-sm" : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
            }`}>
              {sf.label}
              <Badge className={`h-4.5 min-w-4.5 rounded-full border-0 px-1 text-[10px] ${
                statusFilter === sf.value ? "bg-action-foreground/20 text-action-foreground" : "bg-sidebar-foreground/10 text-sidebar-foreground/50"
              }`}>{counts[sf.value as keyof typeof counts] ?? 0}</Badge>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
            <input type="text" placeholder="Search tickets, tags, reporter..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
            {search && (<button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <FilterDropdown label="Priority" icon={Filter}   value={priorityFilter} onChange={setPriorityFilter} options={priorityFilters} />
            <FilterDropdown label="Category" icon={Tag}      value={categoryFilter} onChange={setCategoryFilter} options={categoryFilters} />
            <SearchableFilter label="Tenant" icon={Building2} value={tenantFilter}  onChange={setTenantFilter}  options={tenantOptions} />

            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground focus-visible:ring-0 focus-visible:ring-offset-0">
                  <ArrowUpDown className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">{sorts.find((s) => s.value === sortBy)?.label}</span>
                  <span className="lg:hidden">Sort</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={4} className="w-48 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                {sorts.map((s) => (
                  <DropdownMenuItem key={s.value} onClick={() => setSortBy(s.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
                    sortBy === s.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
                  }`}>{s.label}{sortBy === s.value && <Check className="h-3.5 w-3.5 text-action" />}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {activeFiltersCount > 0 && (
              <button onClick={() => { setPriorityFilter("all"); setCategoryFilter("all"); setTenantFilter("all"); }} className="text-xs text-action hover:text-action/80 underline ml-1 whitespace-nowrap">
                Clear {activeFiltersCount} filter{activeFiltersCount > 1 ? "s" : ""}
              </button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/60 bg-card p-4">
              <div className="flex items-start gap-3">
                <Skeleton className="h-10 w-10 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3 rounded" />
                  <Skeleton className="h-3 w-full rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-20 text-sidebar-foreground/30">
          <MessageSquare className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
          <p className="text-sm font-medium">No tickets found</p>
          <p className="text-xs mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((ticket) => (
            <button key={ticket.id} onClick={() => router.push(`/dashboard/support/${ticket.id}`)}
              className="w-full text-left rounded-2xl border border-border/60 bg-card p-4 transition-all duration-150 hover:border-sidebar-foreground/20 hover:shadow-sm group">
              <div className="flex items-start gap-3">
                <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl mt-0.5 ${
                  ticket.priority === "urgent" ? "bg-critical/10" :
                  ticket.priority === "high"   ? "bg-warning/10"  : "bg-sidebar-accent/50"
                }`}>
                  <span className="text-xs font-bold text-sidebar-foreground/50">{ticket.ticketNumber.split("-").pop()}</span>
                  <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${statusDots[ticket.status] ?? "bg-sidebar-foreground/30"}`} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-sidebar-foreground group-hover:text-action transition-colors truncate">
                          {ticket.subject}
                        </p>
                        <Badge className={`rounded-full border text-[10px] hover:opacity-100 ${(priorityConfig[ticket.priority] ?? priorityConfig.medium).color}`}>
                          {(priorityConfig[ticket.priority] ?? priorityConfig.medium).label}
                        </Badge>
                      </div>

                      <p className="text-xs text-sidebar-foreground/50 line-clamp-1">{ticket.description}</p>

                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono text-sidebar-foreground/40">{ticket.ticketNumber}</span>
                        <span className="text-sidebar-foreground/20">·</span>
                        <span className="text-[11px] text-sidebar-foreground/50">{ticket.reporterName}</span>
                        {ticket.tenantName && (
                          <>
                            <span className="text-sidebar-foreground/20">·</span>
                            <span className="text-[11px] text-sidebar-foreground/40">{ticket.tenantName}</span>
                          </>
                        )}
                        {ticket.assignedTo && (
                          <>
                            <span className="text-sidebar-foreground/20">·</span>
                            <span className="text-[11px] text-sidebar-foreground/40">→ {ticket.assignedTo}</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <Badge className={`rounded-full border text-[10px] hover:opacity-100 ${statusStyles[ticket.status] ?? ""}`}>
                          {statusLabels[ticket.status] ?? ticket.status}
                        </Badge>
                        <Badge className={`rounded-full border-0 text-[10px] hover:opacity-100 ${categoryStyles[ticket.category] ?? ""}`}>
                          {categoryLabels[ticket.category] ?? ticket.category}
                        </Badge>
                        {ticket.tags.slice(0, 2).map((tag: string) => (
                          <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-sidebar-foreground/5 text-sidebar-foreground/40">{tag}</span>
                        ))}
                        {ticket.messages.length > 1 && (
                          <span className="text-[10px] text-sidebar-foreground/30">{ticket.messages.length} replies</span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right space-y-1">
                      <span className="text-[11px] text-sidebar-foreground/40">{ticket.createdAt}</span>
                      {ticket.slaStatus && (
                        <p className={`text-[10px] font-medium ${slaStyles[ticket.slaStatus] ?? ""}`}>
                          SLA: {ticket.slaStatus === "on_track" ? "On Track" : ticket.slaStatus === "at_risk" ? "At Risk" : "Breached"}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          ))}

          <p className="text-xs text-sidebar-foreground/40 text-center pt-2">
            Showing {filtered.length} of {tickets.length} tickets
          </p>
        </div>
      )}
    </div>
  );
}
