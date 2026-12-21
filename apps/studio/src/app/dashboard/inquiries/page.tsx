"use client";
import { InquiryStats } from "./_components/inquiry-stats";
import { SearchableFilter } from "../_components/searchable-filter";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  Search,
  X,
  ArrowUpDown,
  Check,
  Building2,
  Filter,
  Calendar,
} from "lucide-react";
import { Badge }   from "@/components/ui/badge";
import { Button }  from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useInquiries } from "@/lib/hooks/use-platform";

const DAY = 86400000;

const statusFilters = [
  { value: "all",         label: "All" },
  { value: "open",        label: "Open" },
  { value: "in_progress", label: "In Progress" },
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
  { value: "all",             label: "All Categories" },
  { value: "billing",         label: "Billing" },
  { value: "account",         label: "Account" },
  { value: "technical",       label: "Technical" },
  { value: "order",           label: "Order" },
  { value: "refund",          label: "Refund" },
  { value: "partnership",     label: "Partnership" },
  { value: "feature_request", label: "Feature Request" },
  { value: "general",         label: "General" },
];

const senderTypeFilters = [
  { value: "all",          label: "All Senders" },
  { value: "tenant_owner", label: "Tenant Owner" },
  { value: "customer",     label: "Customer" },
  { value: "general",      label: "General" },
];

const dateRanges = [
  { value: "all",   label: "All Time" },
  { value: "today", label: "Today" },
  { value: "7d",    label: "Last 7 days" },
  { value: "30d",   label: "Last 30 days" },
];

const sorts = [
  { value: "newest",   label: "Newest first" },
  { value: "oldest",   label: "Oldest first" },
  { value: "priority", label: "Priority: urgent first" },
];

const statusStyles: Record<string, string> = {
  open:        "bg-action/10 text-action border-action/20",
  in_progress: "bg-warning/10 text-warning border-warning/20",
  resolved:    "bg-growth/10 text-growth border-growth/20",
  closed:      "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};

const statusDots: Record<string, string> = {
  open:        "bg-action",
  in_progress: "bg-warning",
  resolved:    "bg-growth",
  closed:      "bg-sidebar-foreground/30",
};

const statusLabels: Record<string, string> = {
  open: "Open", in_progress: "In Progress", resolved: "Resolved", closed: "Closed",
};

const priorityOrder: Record<string, number> = {
  urgent: 0, high: 1, medium: 2, low: 3,
};

const categoryLabels: Record<string, string> = {
  billing: "Billing", account: "Account", technical: "Technical",
  order: "Order", refund: "Refund", partnership: "Partnership",
  feature_request: "Feature Request", general: "General",
};

const categoryStyles: Record<string, string> = {
  billing:         "bg-premium/10 text-premium",
  account:         "bg-action/10 text-action",
  technical:       "bg-info/10 text-info",
  order:           "bg-growth/10 text-growth",
  refund:          "bg-critical/10 text-critical",
  partnership:     "bg-warning/10 text-warning",
  feature_request: "bg-sidebar-foreground/8 text-sidebar-foreground/60",
  general:         "bg-sidebar-foreground/5 text-sidebar-foreground/50",
};

function mapInquiry(raw: any) {
  const createdAt = raw.createdAt ?? raw.receivedDate ?? raw.receivedAt;
  const d = createdAt ? new Date(createdAt) : new Date();
  return {
    id:           raw.id,
    subject:      raw.subject ?? "(No subject)",
    message:      raw.message ?? raw.body ?? "",
    senderName:   raw.senderName ?? raw.sender?.name ?? "Unknown",
    senderEmail:  raw.senderEmail ?? raw.sender?.email ?? "",
    senderPhone:  raw.senderPhone ?? null,
    senderType:   raw.senderType ?? "general",
    tenantId:     raw.tenantId ?? null,
    tenantName:   raw.tenantName ?? raw.tenant?.name ?? null,
    orderId:      raw.orderId ?? null,
    category:     raw.category ?? "general",
    priority:     raw.priority ?? "medium",
    status:       raw.status ?? "open",
    assignedTo:   raw.assignedTo ?? raw.assignee?.firstName ?? null,
    receivedAt:   d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    receivedDate: createdAt ?? d.toISOString(),
    updatedAt:    raw.updatedAt ?? d.toISOString(),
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

export default function InquiriesPage() {
  const router = useRouter();
  const [search, setSearch]                 = useState("");
  const [statusFilter, setStatusFilter]     = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [senderTypeFilter, setSenderTypeFilter] = useState("all");
  const [tenantFilter, setTenantFilter]     = useState("all");
  const [dateRange, setDateRange]           = useState("all");
  const [sortBy, setSortBy]                 = useState("newest");

  const { data, isLoading } = useInquiries({ limit: 500 });

  const inquiries = useMemo(() => (data?.data ?? []).map(mapInquiry), [data]);

  const tenantOptions = useMemo(() => {
    const seen = new Map<string, string>();
    inquiries.forEach((i) => { if (i.tenantId && i.tenantName) seen.set(i.tenantId, i.tenantName); });
    return [
      { value: "all", label: "All Tenants" },
      ...Array.from(seen.entries()).map(([id, name]) => ({ value: id, label: name })),
    ];
  }, [inquiries]);

  const counts = useMemo(() => ({
    all:         inquiries.length,
    open:        inquiries.filter((i) => i.status === "open").length,
    in_progress: inquiries.filter((i) => i.status === "in_progress").length,
    resolved:    inquiries.filter((i) => i.status === "resolved").length,
    closed:      inquiries.filter((i) => i.status === "closed").length,
  }), [inquiries]);

  const activeFiltersCount = [priorityFilter, categoryFilter, senderTypeFilter, tenantFilter, dateRange].filter((f) => f !== "all").length;

  const filtered = useMemo(() => {
    let result = [...inquiries];

    if (search) {
      const s = search.toLowerCase();
      result = result.filter((i) =>
        i.subject.toLowerCase().includes(s) ||
        i.senderName.toLowerCase().includes(s) ||
        i.senderEmail.toLowerCase().includes(s) ||
        (i.tenantName?.toLowerCase().includes(s) ?? false) ||
        i.message.toLowerCase().includes(s)
      );
    }

    if (statusFilter !== "all")     result = result.filter((i) => i.status === statusFilter);
    if (priorityFilter !== "all")   result = result.filter((i) => i.priority === priorityFilter);
    if (categoryFilter !== "all")   result = result.filter((i) => i.category === categoryFilter);
    if (senderTypeFilter !== "all") result = result.filter((i) => i.senderType === senderTypeFilter);
    if (tenantFilter !== "all")     result = result.filter((i) => i.tenantId === tenantFilter);

    if (dateRange !== "all") {
      const now = Date.now();
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
      result = result.filter((i) => {
        const time = new Date(i.receivedDate).getTime();
        switch (dateRange) {
          case "today": return time >= todayStart.getTime();
          case "7d":    return time >= now - 7 * DAY;
          case "30d":   return time >= now - 30 * DAY;
          default:      return true;
        }
      });
    }

    result.sort((a, b) => {
      switch (sortBy) {
        case "newest":   return new Date(b.receivedDate).getTime() - new Date(a.receivedDate).getTime();
        case "oldest":   return new Date(a.receivedDate).getTime() - new Date(b.receivedDate).getTime();
        case "priority": return priorityOrder[a.priority] - priorityOrder[b.priority];
        default:         return 0;
      }
    });

    return result;
  }, [inquiries, search, statusFilter, priorityFilter, categoryFilter, senderTypeFilter, tenantFilter, dateRange, sortBy]);

  const resetFilters = () => {
    setPriorityFilter("all"); setCategoryFilter("all");
    setSenderTypeFilter("all"); setTenantFilter("all"); setDateRange("all");
  };

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <MessageSquare className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Inquiries</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">
          Manage inbound messages from tenants, customers, and the public.
        </p>
      </div>

      <InquiryStats inquiries={inquiries} />

      {/* Toolbar */}
      <div className="space-y-3">
        {/* Status tabs */}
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

        {/* Search + filters */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
            <input type="text" placeholder="Search by subject, sender, tenant..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
            {search && (<button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <FilterDropdown label="Priority"  icon={Filter}   value={priorityFilter}   onChange={setPriorityFilter}   options={priorityFilters} />
            <FilterDropdown label="Category"  icon={Filter}   value={categoryFilter}   onChange={setCategoryFilter}   options={categoryFilters} />
            <FilterDropdown label="Sender"    icon={Filter}   value={senderTypeFilter} onChange={setSenderTypeFilter} options={senderTypeFilters} />
            <SearchableFilter label="Tenant"  icon={Building2} value={tenantFilter}    onChange={setTenantFilter}    options={tenantOptions} />
            <FilterDropdown label="Date"      icon={Calendar} value={dateRange}        onChange={setDateRange}        options={dateRanges} />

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
              <button onClick={resetFilters} className="text-xs text-action hover:text-action/80 underline ml-1 whitespace-nowrap">
                Clear {activeFiltersCount} filter{activeFiltersCount > 1 ? "s" : ""}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Inquiries list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/60 bg-card p-4">
              <div className="flex items-start gap-4">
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
        <div className="rounded-2xl border border-border/60 bg-card flex flex-col items-center justify-center py-16 text-sidebar-foreground/40">
          <MessageSquare className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
          <p className="text-sm font-medium">No inquiries found</p>
          <p className="text-xs mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((inquiry) => (
            <button
              key={inquiry.id}
              onClick={() => router.push(`/dashboard/inquiries/${inquiry.id}`)}
              className="w-full text-left rounded-2xl border border-border/60 bg-card p-4 transition-all duration-150 hover:border-sidebar-foreground/20 hover:shadow-sm group"
            >
              <div className="flex items-start gap-4">
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-accent/50 text-sm font-bold text-sidebar-foreground/60 mt-0.5">
                  {inquiry.senderName.charAt(0)}
                  <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${statusDots[inquiry.status] ?? "bg-sidebar-foreground/30"}`} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-sidebar-foreground group-hover:text-action transition-colors truncate">
                          {inquiry.subject}
                        </p>
                        {inquiry.priority === "urgent" && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-critical bg-critical/10 border border-critical/20 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                            Urgent
                          </span>
                        )}
                        {inquiry.priority === "high" && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-warning bg-warning/10 border border-warning/20 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                            High
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-sidebar-foreground/50 line-clamp-1">{inquiry.message}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-medium text-sidebar-foreground/70">{inquiry.senderName}</span>
                        <span className="text-sidebar-foreground/20 text-[11px]">·</span>
                        <span className="text-[11px] text-sidebar-foreground/50">{inquiry.senderEmail}</span>
                        {inquiry.tenantName && (
                          <>
                            <span className="text-sidebar-foreground/20 text-[11px]">·</span>
                            <span className="text-[11px] text-sidebar-foreground/50">{inquiry.tenantName}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-2">
                      <span className="text-[11px] text-sidebar-foreground/40 whitespace-nowrap">{inquiry.receivedAt}</span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        <Badge className={`rounded-full border text-[10px] hover:opacity-100 ${statusStyles[inquiry.status] ?? ""}`}>
                          {statusLabels[inquiry.status] ?? inquiry.status}
                        </Badge>
                        <Badge className={`rounded-full border-0 text-[10px] hover:opacity-100 ${categoryStyles[inquiry.category] ?? ""}`}>
                          {categoryLabels[inquiry.category] ?? inquiry.category}
                        </Badge>
                      </div>
                      {inquiry.assignedTo && (
                        <span className="text-[10px] text-sidebar-foreground/40">→ {inquiry.assignedTo}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          ))}

          <p className="text-xs text-sidebar-foreground/40 text-center pt-2">
            Showing {filtered.length} of {inquiries.length} inquiries
          </p>
        </div>
      )}
    </div>
  );
}
