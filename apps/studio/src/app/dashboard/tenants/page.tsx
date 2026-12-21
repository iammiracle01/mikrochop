"use client";
import { TenantStats }   from "./_components/tenant-stats";
import { TenantToolbar } from "./_components/tenant-toolbar";
import { TenantTable }   from "./_components/tenant-table";
import { matchesDateRange } from "../lib/utils";
import type { Tenant }   from "./_data/tenants";
import {
  useState,
  useMemo,
  useEffect,
  useRef,
} from "react";
import { useRouter }    from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { Button }       from "@/components/ui/button";
import { Skeleton }     from "@/components/ui/skeleton";
import { useTenants }   from "@/lib/hooks/use-platform";

// ── Map API tenant → component Tenant shape ───────────────────────

function mapApiTenant(t: any): Tenant {
  return {
    id:             t.id,
    name:           t.name,
    slug:           t.slug,
    description:    t.description ?? "",
    businessType:   t.businessType ?? "",
    owner:          t.owner ? `${t.owner.firstName} ${t.owner.lastName}` : "—",
    ownerEmail:     t.owner?.email ?? t.email ?? "",
    phone:          t.phone ?? "",
    website:        t.website ?? "",
    members:        t._count?.members   ?? 0,
    city:           t.city    ?? "",
    state:          t.state   ?? "",
    country:        t.country ?? "",
    plan:           "free",
    status:         t.status,
    enableDineIn:   t.enableDineIn   ?? false,
    enableTakeaway: t.enableTakeaway ?? false,
    enableDelivery: t.enableDelivery ?? false,
    enablePickup:   t.enablePickup   ?? false,
    revenue:        "₦0",
    revenueNum:     0,
    orders:         t._count?.orders    ?? 0,
    customers:      t._count?.customers ?? 0,
    menuItems:      t._count?.products  ?? 0,
    avgRating:      0,
    totalReviews:   t._count?.reviews   ?? 0,
    joined:         new Date(t.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric", month: "short", year: "numeric",
                    }),
    joinedDate:     t.createdAt,
    lastActive:     t.updatedAt,
    currency:       "NGN",
    timezone:       "Africa/Lagos",
  };
}

// ── Debounce helper ───────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    timer.current = setTimeout(() => setDebounced(value), delay);
    return () => { if (timer.current !== null) clearTimeout(timer.current); };
  }, [value, delay]);

  return debounced;
}

// ─────────────────────────────────────────────────────────────────

export default function TenantsPage() {
  const router = useRouter();
  const [search, setSearch]                       = useState("");
  const [activeTab, setActiveTab]                 = useState("all");
  const [businessTypeFilter, setBusinessTypeFilter] = useState("all");
  const [locationFilter, setLocationFilter]       = useState("all");
  const [dateRange, setDateRange]                 = useState("all");
  const [sortBy, setSortBy]                       = useState("newest");
  const [selectedTenants, setSelectedTenants]     = useState<string[]>([]);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useTenants({
    search:       debouncedSearch || undefined,
    status:       activeTab !== "all" ? activeTab : undefined,
    businessType: businessTypeFilter !== "all" ? businessTypeFilter : undefined,
    city:         locationFilter !== "all" ? locationFilter : undefined,
    limit:        100,
  });

  const tenants: Tenant[] = useMemo(
    () => (data?.data ?? []).map(mapApiTenant),
    [data],
  );

  const counts = useMemo(() => ({
    all:           data?.meta.total ?? tenants.length,
    ACTIVE:        tenants.filter((t) => t.status === "ACTIVE").length,
    PENDING_SETUP: tenants.filter((t) => t.status === "PENDING_SETUP").length,
    TRIAL:         tenants.filter((t) => t.status === "TRIAL").length,
    SUSPENDED:     tenants.filter((t) => t.status === "SUSPENDED").length,
    INACTIVE:      tenants.filter((t) => t.status === "INACTIVE").length,
  }), [tenants, data?.meta.total]);

  const activeFiltersCount = [businessTypeFilter, locationFilter, dateRange].filter(
    (f) => f !== "all",
  ).length;

  const filtered = useMemo(() => {
    const result = tenants.filter((t) => matchesDateRange(t.joinedDate, dateRange));
    result.sort((a, b) => {
      switch (sortBy) {
        case "newest":         return new Date(b.joinedDate).getTime() - new Date(a.joinedDate).getTime();
        case "oldest":         return new Date(a.joinedDate).getTime() - new Date(b.joinedDate).getTime();
        case "customers-high": return b.customers - a.customers;
        case "members-high":   return b.members   - a.members;
        case "rating-high":    return b.avgRating  - a.avgRating;
        case "name-az":        return a.name.localeCompare(b.name);
        case "name-za":        return b.name.localeCompare(a.name);
        default:               return 0;
      }
    });
    return result;
  }, [tenants, dateRange, sortBy]);

  const resetFilters = () => {
    setBusinessTypeFilter("all");
    setLocationFilter("all");
    setDateRange("all");
  };

  const toggleSelect    = (id: string) =>
    setSelectedTenants((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const toggleSelectAll = () =>
    setSelectedTenants((prev) =>
      prev.length === filtered.length ? [] : filtered.map((t) => t.id),
    );

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <Building2 className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">
              Tenants
            </h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">
            Manage all restaurant tenants across the Mikrochop platform.
          </p>
        </div>
        <Button
          onClick={() => router.push("/dashboard/tenants/new")}
          className="gap-2 rounded-xl bg-action text-action-foreground hover:bg-action/90 shadow-md shadow-action/20 h-10 px-4 w-fit"
        >
          <Plus className="h-4 w-4" /> Add Tenant
        </Button>
      </div>

      <TenantStats />

      <TenantToolbar
        activeTab={activeTab}         onTabChange={setActiveTab}
        counts={counts}
        search={search}               onSearchChange={setSearch}
        businessTypeFilter={businessTypeFilter} onBusinessTypeChange={setBusinessTypeFilter}
        locationFilter={locationFilter}         onLocationChange={setLocationFilter}
        dateRange={dateRange}         onDateRangeChange={setDateRange}
        sortBy={sortBy}               onSortChange={setSortBy}
        selectedCount={selectedTenants.length}  onClearSelection={() => setSelectedTenants([])}
        activeFiltersCount={activeFiltersCount} onResetFilters={resetFilters}
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl bg-sidebar-border" />
          ))}
        </div>
      ) : (
        <TenantTable
          tenants={filtered}
          selectedTenants={selectedTenants}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
        />
      )}
    </div>
  );
}
