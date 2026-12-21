"use client";

import { SearchableFilter } from "../_components/searchable-filter";
import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Truck, Search, X, ArrowUpDown, Check, Building2,
  Filter, MoreHorizontal, Eye, Mail,
} from "lucide-react";
import { Button }  from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { useSuppliers } from "@/lib/hooks/use-platform";
import type { Supplier } from "./_data/suppliers";

// ── Helpers ───────────────────────────────────────────────────────

function fmtDate(iso: string) {
  try { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)); }
  catch { return "—"; }
}

function mapApiSupplier(s: any): Supplier {
  return {
    id:              s.id,
    name:            s.name ?? "—",
    contactPerson:   s.contactPerson ?? "—",
    email:           s.email ?? "—",
    phone:           s.phone ?? "—",
    address:         s.address ?? "—",
    tenantIds:       [s.tenant?.id ?? s.tenantId ?? ""],
    tenantNames:     [s.tenant?.name ?? "—"],
    productsSupplied: (s.ingredients ?? []).map((i: any) => i.name),
    totalProducts:   s._count?.ingredients ?? 0,
    totalOrders:     0,
    totalSpent:      "—",
    totalSpentNum:   0,
    avgLeadTime:     s.paymentTerms ?? "—",
    status:          s.isActive === false ? "inactive" : "active",
    rating:          0,
    lastOrder:       "—",
    createdAt:       fmtDate(s.createdAt),
    createdDate:     s.createdAt,
  };
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    timer.current = setTimeout(() => setDebounced(value), delay);
    return () => { if (timer.current !== null) clearTimeout(timer.current); };
  }, [value, delay]);
  return debounced;
}

// ── Filters ───────────────────────────────────────────────────────

const statusColors: Record<string, string> = {
  active: "bg-growth", inactive: "bg-sidebar-foreground/30", pending: "bg-warning",
};

const statusFilters = [
  { value: "all",      label: "All" },
  { value: "ACTIVE",   label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

const sorts = [
  { value: "name-az",    label: "Name: A → Z" },
  { value: "orders-high",label: "Most orders" },
  { value: "newest",     label: "Newest first" },
];

function FilterDropdown({ label, icon: Icon, value, onChange, options }: {
  label: string; icon: React.ElementType; value: string;
  onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  const activeLabel = options.find((o) => o.value === value)?.label;
  const isFiltered  = value !== "all";
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`gap-1.5 rounded-lg h-9 px-3 text-xs font-medium focus-visible:ring-0 ${
          isFiltered ? "border-action/40 bg-action/5 text-action hover:bg-action/10" : "border-border/60 text-sidebar-foreground/70 hover:text-sidebar-foreground"
        }`}>
          <Icon className="h-3.5 w-3.5" /><span className="hidden sm:inline">{activeLabel}</span><span className="sm:hidden">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
        <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">{label}</DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border/60" />
        {options.map((opt) => (
          <DropdownMenuItem key={opt.value} onClick={() => onChange(opt.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
            value === opt.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
          }`}>
            {opt.label}{value === opt.value && <Check className="h-3.5 w-3.5 text-action" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─────────────────────────────────────────────────────────────────

export default function SuppliersPage() {
  const router = useRouter();
  const [search, setSearch]           = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tenantFilter, setTenantFilter] = useState("all");
  const [sortBy, setSortBy]           = useState("name-az");

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useSuppliers({
    search:   debouncedSearch || undefined,
    status:   statusFilter !== "all" ? statusFilter : undefined,
    tenantId: tenantFilter !== "all" ? tenantFilter : undefined,
    limit:    200,
  });

  const suppliers: Supplier[] = useMemo(() => (data?.data ?? []).map(mapApiSupplier), [data]);

  const tenantOptions = useMemo(() => {
    const seen = new Map<string, string>();
    suppliers.forEach((s) => { if (s.tenantIds[0]) seen.set(s.tenantIds[0], s.tenantNames[0] ?? "—"); });
    return [{ value: "all", label: "All Tenants" }, ...Array.from(seen.entries()).map(([id, name]) => ({ value: id, label: name }))];
  }, [suppliers]);

  const filtered = useMemo(() => {
    return [...suppliers].sort((a, b) => {
      switch (sortBy) {
        case "name-az":     return a.name.localeCompare(b.name);
        case "orders-high": return b.totalOrders - a.totalOrders;
        case "newest":      return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
        default:            return 0;
      }
    });
  }, [suppliers, sortBy]);

  return (
    <div className="space-y-6 page-enter">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
            <Truck className="h-4.5 w-4.5 text-action" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Suppliers</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">Manage ingredient and product suppliers across tenants.</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
          <input type="text" placeholder="Search suppliers..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
          {search && (<button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <FilterDropdown label="Status" icon={Filter} value={statusFilter} onChange={setStatusFilter} options={statusFilters} />
          <SearchableFilter label="Tenant" icon={Building2} value={tenantFilter} onChange={setTenantFilter} options={tenantOptions} />
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground focus-visible:ring-0">
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{sorts.find((s) => s.value === sortBy)?.label}</span>
                <span className="lg:hidden">Sort</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-48 rounded-xl border-border/60 bg-card p-1 shadow-lg">
              {sorts.map((s) => (
                <DropdownMenuItem key={s.value} onClick={() => setSortBy(s.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
                  sortBy === s.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
                }`}>
                  {s.label}{sortBy === s.value && <Check className="h-3.5 w-3.5 text-action" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-50">Supplier</TableHead>
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Tenant</TableHead>
                <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Restocks</TableHead>
                <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Ingredients</TableHead>
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Lead Time</TableHead>
                <TableHead className="w-10 px-2 py-3" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i} className="border-border/40">
                    <TableCell colSpan={6} className="px-3 py-3">
                      <Skeleton className="h-10 w-full rounded-lg bg-sidebar-border" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center">
                    <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                      <Truck className="h-8 w-8 text-sidebar-foreground/20" />
                      <p className="text-sm font-medium">No suppliers found</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((sup) => (
                  <TableRow key={sup.id} onClick={() => router.push(`/dashboard/suppliers/${sup.id}`)}
                    className="group border-border/40 transition-all hover:bg-sidebar-accent/40 cursor-pointer">
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-action/10 text-xs font-bold text-action">
                          {sup.name.charAt(0).toUpperCase()}
                          <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${statusColors[sup.status] ?? "bg-sidebar-foreground/30"}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-sidebar-foreground truncate">{sup.name}</p>
                          <p className="text-[11px] text-sidebar-foreground/40">{sup.contactPerson} · {sup.address}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-3 py-3 hidden md:table-cell">
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sidebar-foreground/5 text-sidebar-foreground/50">
                        {sup.tenantNames[0] ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">
                      {sup.totalOrders}
                    </TableCell>
                    <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">
                      {sup.totalProducts}
                    </TableCell>
                    <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/60 hidden xl:table-cell">
                      {sup.avgLeadTime}
                    </TableCell>
                    <TableCell className="px-2 py-3">
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()}
                            className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenuItem onClick={() => router.push(`/dashboard/suppliers/${sup.id}`)}
                            className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                            <Eye className="h-3.5 w-3.5" /> View Details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="my-1 bg-border/60" />
                          <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                            <Mail className="h-3.5 w-3.5" /> Email
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between border-t border-border/60 px-4 py-3">
          <p className="text-xs text-sidebar-foreground/50">
            Showing <span className="font-medium text-sidebar-foreground">{filtered.length}</span>{" "}
            of <span className="font-medium text-sidebar-foreground">{data?.meta.total ?? filtered.length}</span> suppliers
          </p>
        </div>
      </div>
    </div>
  );
}
