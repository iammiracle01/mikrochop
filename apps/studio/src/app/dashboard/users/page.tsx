"use client";

import { UserStats }   from "./_components/user-stats";
import { UserToolbar } from "./_components/user-toolbar";
import { UserTable }   from "./_components/user-table";
import { matchesDateRange } from "../lib/utils";
import type { User }   from "./_data/users";
import {
  useState,
  useMemo,
  useEffect,
  useRef,
} from "react";
import { useRouter }  from "next/navigation";
import { Users, UserPlus } from "lucide-react";
import { Button }     from "@/components/ui/button";
import { Skeleton }   from "@/components/ui/skeleton";
import { usePlatformUsers } from "@/lib/hooks/use-platform";

// ── Map API user → component User shape ──────────────────────────

function mapApiUser(u: any): User {
  const membership = u.memberships?.[0];
  return {
    id:            u.id,
    name:          `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim(),
    firstName:     u.firstName ?? "",
    lastName:      u.lastName  ?? "",
    email:         u.email,
    username:      u.username ?? u.email?.split("@")[0] ?? "",
    avatar:        u.avatar ?? `${(u.firstName ?? "?")[0]}${(u.lastName ?? "?")[0]}`.toUpperCase(),
    phone:         u.phone ?? "",
    location:      "",
    // platform-level role (ADMIN, USER, etc.)
    role:          (u.role ?? "USER").toLowerCase(),
    status:        (u.status ?? "ACTIVE").toLowerCase(),
    provider:      (u.provider ?? "LOCAL").toLowerCase(),
    emailVerified: u.emailVerified ?? false,
    // tenant membership
    tenant:        membership?.tenant?.name ?? "—",
    tenantId:      membership?.tenant?.id   ?? "",
    tenantRole:    membership?.role         ?? "",   // OWNER | ADMIN | MANAGER | CASHIER | KITCHEN | STAFF
    position:      membership?.position     ?? "",
    orders:        u._count?.orders ?? 0,
    spent:         "₦0",
    spentNum:      0,
    lastLogin:     u.lastLoginAt
      ? new Date(u.lastLoginAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      : "Never",
    joined:   new Date(u.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
    joinedDate: u.createdAt,
  };
}

// ── Debounce ──────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    timer.current = setTimeout(() => setDebounced(value), delay);
    return () => { if (timer.current !== null) clearTimeout(timer.current); };
  }, [value, delay]);
  return debounced;
}

// ── User type classification ──────────────────────────────────────
// "platform"  — role === ADMIN (platform-level admins, team members)
// "staff"     — has a tenant membership
// "customers" — role === USER and no tenant membership
// "all"       — everyone

function classifyUserType(user: User): "platform" | "staff" | "customer" {
  if (user.role === "admin" || user.role === "super_admin") return "platform";
  if (user.tenantId) return "staff";
  return "customer";
}

// ─────────────────────────────────────────────────────────────────

export default function UsersPage() {
  const router = useRouter();
  const [search, setSearch]             = useState("");
  const [activeTab, setActiveTab]       = useState("all");      // status tab
  const [typeTab, setTypeTab]           = useState("all");      // type classification
  const [roleFilter, setRoleFilter]     = useState("all");
  const [tenantFilter, setTenantFilter] = useState("all");
  const [dateRange, setDateRange]       = useState("all");
  const [sortBy, setSortBy]             = useState("newest");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = usePlatformUsers({
    search: debouncedSearch || undefined,
    status: activeTab !== "all" ? activeTab.toUpperCase() : undefined,
    limit:  200,
  });

  const users: User[] = useMemo(
    () => (data?.data ?? []).map(mapApiUser),
    [data],
  );

  // Type counts (computed client-side from the full batch)
  const typeCounts = useMemo(() => ({
    all:      users.length,
    platform: users.filter((u) => classifyUserType(u) === "platform").length,
    staff:    users.filter((u) => classifyUserType(u) === "staff").length,
    customer: users.filter((u) => classifyUserType(u) === "customer").length,
  }), [users]);

  const statusCounts = useMemo(() => ({
    all:       data?.meta.total ?? users.length,
    active:    users.filter((u) => u.status === "active").length,
    inactive:  users.filter((u) => u.status === "inactive").length,
    suspended: users.filter((u) => u.status === "suspended").length,
    invited:   users.filter((u) => u.status === "invited").length,
  }), [users, data?.meta.total]);

  const activeFiltersCount = [roleFilter, tenantFilter, dateRange].filter(
    (f) => f !== "all",
  ).length;

  const filtered = useMemo(() => {
    const result = users.filter((u) => {
      const matchType   = typeTab === "all"      || classifyUserType(u) === typeTab;
      const matchTenant = tenantFilter === "all" || u.tenantId === tenantFilter;
      const matchDate   = matchesDateRange(u.joinedDate, dateRange);
      return matchType && matchTenant && matchDate;
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case "newest":  return new Date(b.joinedDate).getTime() - new Date(a.joinedDate).getTime();
        case "oldest":  return new Date(a.joinedDate).getTime() - new Date(b.joinedDate).getTime();
        case "name-az": return a.name.localeCompare(b.name);
        case "name-za": return b.name.localeCompare(a.name);
        default:        return 0;
      }
    });
    return result;
  }, [users, typeTab, tenantFilter, dateRange, sortBy]);

  const resetFilters    = () => { setRoleFilter("all"); setTenantFilter("all"); setDateRange("all"); };
  const toggleSelect    = (id: string) =>
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const toggleSelectAll = () =>
    setSelectedUsers((prev) =>
      prev.length === filtered.length ? [] : filtered.map((u) => u.id),
    );

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <Users className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">
              Users
            </h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">
            Manage platform users — admins, tenant staff, and customers.
          </p>
        </div>
        <Button
          onClick={() => router.push("/dashboard/users/new")}
          className="gap-2 rounded-xl bg-action text-action-foreground hover:bg-action/90 shadow-md shadow-action/20 h-10 px-4 w-fit"
        >
          <UserPlus className="h-4 w-4" /> Add User
        </Button>
      </div>

      <UserStats />

      {/* Type classification tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-sidebar-accent border border-sidebar-border w-fit">
        {([
          { key: "all",      label: "All Users" },
          { key: "platform", label: "Platform" },
          { key: "staff",    label: "Tenant Staff" },
          { key: "customer", label: "Customers" },
        ] as const).map(({ key, label }) => (
          <button
            key={key}
            onClick={() => { setTypeTab(key); setSelectedUsers([]); }}
            className={`
              flex items-center gap-1.5 px-3 h-7 rounded-lg text-xs font-medium transition-all
              ${typeTab === key
                ? "bg-action text-action-foreground shadow-sm"
                : "text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar/50"
              }
            `}
          >
            {label}
            <span className={`text-[10px] tabular-nums ${typeTab === key ? "text-action-foreground/70" : "text-sidebar-foreground/35"}`}>
              {typeCounts[key]}
            </span>
          </button>
        ))}
      </div>

      <UserToolbar
        activeTab={activeTab}       onTabChange={(t) => { setActiveTab(t); setSelectedUsers([]); }}
        counts={statusCounts}
        search={search}             onSearchChange={setSearch}
        roleFilter={roleFilter}     onRoleChange={setRoleFilter}
        tenantFilter={tenantFilter} onTenantChange={setTenantFilter}
        dateRange={dateRange}       onDateRangeChange={setDateRange}
        sortBy={sortBy}             onSortChange={setSortBy}
        selectedCount={selectedUsers.length} onClearSelection={() => setSelectedUsers([])}
        activeFiltersCount={activeFiltersCount} onResetFilters={resetFilters}
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl bg-sidebar-border" />
          ))}
        </div>
      ) : (
        <UserTable
          users={filtered}
          activeType={typeTab}
          selectedUsers={selectedUsers}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
        />
      )}
    </div>
  );
}
