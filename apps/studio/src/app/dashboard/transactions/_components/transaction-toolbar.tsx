"use client";
import { SearchableFilter } from "../../_components/searchable-filter";
import {
  Search,
  X,
  Download,
  ArrowUpDown,
  Check,
  Building2,
  Filter,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusChange: (v: string) => void;
  typeFilter: string;
  onTypeChange: (v: string) => void;
  tenantFilter: string;
  onTenantChange: (v: string) => void;
  dateRange: string;
  onDateRangeChange: (v: string) => void;
  sortBy: string;
  onSortChange: (v: string) => void;
  activeFiltersCount: number;
  onResetFilters: () => void;
  statusCounts: Record<string, number>;
}

const statusConfig: Record<string, { label: string; dot: string }> = {
  all: { label: "All", dot: "" },
  completed: { label: "Completed", dot: "bg-growth" },
  pending: { label: "Pending", dot: "bg-warning" },
  failed: { label: "Failed", dot: "bg-critical" },
  reversed: { label: "Reversed", dot: "bg-sidebar-foreground/40" },
};

const typeOptions = [
  { value: "all", label: "All Types" },
  { value: "payment", label: "Payments" },
  { value: "subscription", label: "Subscriptions" },
  { value: "refund", label: "Refunds" },
  { value: "payout", label: "Payouts" },
  { value: "fee", label: "Fees" },
];

const tenantOptions = [
  { value: "all", label: "All Tenants" },
  { value: "1", label: "Mama Put Express" },
  { value: "2", label: "Suya Republic" },
  { value: "3", label: "Jollof Kitchen" },
  { value: "4", label: "Pepper Dem Grill" },
  { value: "6", label: "Eko Street Food" },
  { value: "7", label: "Buka Central" },
  { value: "8", label: "Chop Life Lagos" },
  { value: "9", label: "Naija Bites" },
  { value: "10", label: "The Food Court" },
  { value: "11", label: "Ofada Boy" },
  { value: "12", label: "Calabar Kitchen" },
];

const dateOptions = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "amount-high", label: "Amount: high → low" },
  { value: "amount-low", label: "Amount: low → high" },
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
          <DropdownMenuItem key={opt.value} onClick={() => onChange(opt.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 focus:text-sidebar-foreground hover:bg-sidebar-accent/40 ${
            value === opt.value ? "bg-action/10 text-action font-medium focus:bg-action/15 focus:text-action" : "text-sidebar-foreground/70"
          }`}>{opt.label}{value === opt.value && <Check className="h-3.5 w-3.5 text-action" />}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TransactionToolbar({
  search, onSearchChange, statusFilter, onStatusChange,
  typeFilter, onTypeChange, tenantFilter, onTenantChange,
  dateRange, onDateRangeChange, sortBy, onSortChange,
  activeFiltersCount, onResetFilters, statusCounts,
}: ToolbarProps) {
  const activeSortLabel = sortOptions.find((s) => s.value === sortBy)?.label;
  const statuses = Object.keys(statusConfig) as string[];

  return (
    <div className="space-y-3">
      {/* Status pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        {statuses.map((key) => {
          const cfg = statusConfig[key];
          const count = statusCounts[key] ?? 0;
          const active = statusFilter === key;
          return (
            <button key={key} onClick={() => onStatusChange(key)} className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-all border ${
              active ? "border-action bg-action/10 text-action" : "border-border/60 bg-card text-sidebar-foreground/60 hover:text-sidebar-foreground hover:border-sidebar-foreground/30"
            }`}>
              {cfg.dot && <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />}
              {cfg.label}
              <span className={`text-[10px] ${active ? "text-action/70" : "text-sidebar-foreground/40"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Search + filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
          <input type="text" placeholder="Search reference, tenant, customer, amount..." value={search} onChange={(e) => onSearchChange(e.target.value)}
            className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
          {search && (<button onClick={() => onSearchChange("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <FilterDropdown label="Type" icon={Filter} value={typeFilter} onChange={onTypeChange} options={typeOptions} />
          <SearchableFilter label="Tenant" icon={Building2} value={tenantFilter} onChange={onTenantChange} options={tenantOptions} />
          <FilterDropdown label="Date" icon={Calendar} value={dateRange} onChange={onDateRangeChange} options={dateOptions} />

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground focus-visible:ring-0 focus-visible:ring-offset-0">
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{activeSortLabel}</span>
                <span className="lg:hidden">Sort</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-48 rounded-xl border-border/60 bg-card p-1 shadow-lg">
              {sortOptions.map((s) => (
                <DropdownMenuItem key={s.value} onClick={() => onSortChange(s.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
                  sortBy === s.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
                }`}>{s.label}{sortBy === s.value && <Check className="h-3.5 w-3.5 text-action" />}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground">
            <Download className="h-3.5 w-3.5" /><span className="hidden sm:inline">Export</span>
          </Button>

          {activeFiltersCount > 0 && (
            <button onClick={onResetFilters} className="text-xs text-action hover:text-action/80 underline ml-1 whitespace-nowrap">
              Clear {activeFiltersCount} filter{activeFiltersCount > 1 ? "s" : ""}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}