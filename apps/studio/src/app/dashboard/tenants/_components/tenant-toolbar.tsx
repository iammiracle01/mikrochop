"use client";
import { SearchableFilter } from "../../_components/searchable-filter";
import {
  Search,
  X,
  Download,
  Trash2,
  Ban,
  CheckCircle,
  ArrowUpDown,
  Check,
  MapPin,
  Building2,
  Calendar,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  activeTab: string;
  onTabChange: (tab: string) => void;
  counts: Record<string, number>;
  search: string;
  onSearchChange: (v: string) => void;
  businessTypeFilter: string;
  onBusinessTypeChange: (v: string) => void;
  locationFilter: string;
  onLocationChange: (v: string) => void;
  dateRange: string;
  onDateRangeChange: (v: string) => void;
  sortBy: string;
  onSortChange: (v: string) => void;
  selectedCount: number;
  onClearSelection: () => void;
  activeFiltersCount: number;
  onResetFilters: () => void;
}

const tabs = [
  { value: "all", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "PENDING_SETUP", label: "Pending" },
  { value: "TRIAL", label: "Trial" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "INACTIVE", label: "Inactive" },
];

const businessTypes = [
  { value: "all", label: "All Types" },
  { value: "RESTAURANT", label: "Restaurant" },
  { value: "CAFE", label: "Cafe" },
  { value: "BAKERY", label: "Bakery" },
  { value: "FOOD_TRUCK", label: "Food Truck" },
  { value: "CLOUD_KITCHEN", label: "Cloud Kitchen" },
  { value: "BAR", label: "Bar" },
];

const locations = [
  { value: "all", label: "All Locations" },
  { value: "Lagos", label: "Lagos" },
  { value: "Abuja", label: "Abuja" },
  { value: "Port Harcourt", label: "Port Harcourt" },
  { value: "Ibadan", label: "Ibadan" },
  { value: "Enugu", label: "Enugu" },
  { value: "Kano", label: "Kano" },
  { value: "Abeokuta", label: "Abeokuta" },
  { value: "Calabar", label: "Calabar" },
];

const dateRanges = [
  { value: "all", label: "All Time" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 3 months" },
  { value: "6m", label: "Last 6 months" },
  { value: "1y", label: "Last year" },
  { value: "older", label: "Older than 1 year" },
];

const sorts = [
  { value: "newest", label: "Joined: newest" },
  { value: "oldest", label: "Joined: oldest" },
  { value: "customers-high", label: "Most customers" },
  { value: "members-high", label: "Most members" },
  { value: "rating-high", label: "Highest rated" },
  { value: "name-az", label: "Name: A → Z" },
  { value: "name-za", label: "Name: Z → A" },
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

export function TenantToolbar({
  activeTab, onTabChange, counts, search, onSearchChange,
  businessTypeFilter, onBusinessTypeChange,
  locationFilter, onLocationChange, dateRange, onDateRangeChange,
  sortBy, onSortChange, selectedCount, onClearSelection,
  activeFiltersCount, onResetFilters,
}: ToolbarProps) {
  const activeSortLabel = sorts.find((s) => s.value === sortBy)?.label;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border/60 bg-card p-1">
        {tabs.map((tab) => (
          <button key={tab.value} onClick={() => onTabChange(tab.value)} className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
            activeTab === tab.value ? "bg-action text-action-foreground shadow-sm" : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`}>
            {tab.label}
            <Badge className={`h-4.5 min-w-4.5 rounded-full border-0 px-1 text-[10px] ${
              activeTab === tab.value ? "bg-action-foreground/20 text-action-foreground" : "bg-sidebar-foreground/10 text-sidebar-foreground/50"
            }`}>{counts[tab.value] ?? 0}</Badge>
          </button>
        ))}
      </div>

      {selectedCount > 0 ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-action/30 bg-action/5 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-sidebar-foreground">{selectedCount} selected</span>
            <button onClick={onClearSelection} className="text-xs text-sidebar-foreground/50 hover:text-sidebar-foreground underline">Clear</button>
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" className="gap-1 rounded-lg border-growth/30 text-growth hover:bg-growth/10 h-7 text-xs px-2"><CheckCircle className="h-3 w-3" /> Activate</Button>
            <Button variant="outline" size="sm" className="gap-1 rounded-lg border-warning/30 text-warning hover:bg-warning/10 h-7 text-xs px-2"><Ban className="h-3 w-3" /> Suspend</Button>
            <Button variant="outline" size="sm" className="gap-1 rounded-lg border-critical/30 text-critical hover:bg-critical/10 h-7 text-xs px-2"><Trash2 className="h-3 w-3" /> Delete</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
            <input type="text" placeholder="Search by name, owner, slug, city..." value={search} onChange={(e) => onSearchChange(e.target.value)}
              className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
            {search && (<button onClick={() => onSearchChange("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <FilterDropdown label="Type" icon={Building2} value={businessTypeFilter} onChange={onBusinessTypeChange} options={businessTypes} />
            <SearchableFilter label="Location" icon={MapPin} value={locationFilter} onChange={onLocationChange} options={locations} />
            <FilterDropdown label="Joined" icon={Calendar} value={dateRange} onChange={onDateRangeChange} options={dateRanges} />

            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground focus-visible:ring-0 focus-visible:ring-offset-0">
                  <ArrowUpDown className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">{activeSortLabel}</span>
                  <span className="lg:hidden">Sort</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={4} className="w-48 max-h-64 overflow-y-auto rounded-xl border-border/60 bg-card p-1 shadow-lg">
                <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">Sort by</DropdownMenuLabel>
                <DropdownMenuSeparator className="my-1 bg-border/60" />
                {sorts.map((s) => (
                  <DropdownMenuItem key={s.value} onClick={() => onSortChange(s.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 focus:text-sidebar-foreground hover:bg-sidebar-accent/40 ${
                    sortBy === s.value ? "bg-action/10 text-action font-medium focus:bg-action/15 focus:text-action" : "text-sidebar-foreground/70"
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
      )}
    </div>
  );
}