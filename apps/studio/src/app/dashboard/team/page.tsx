"use client";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Users, UserPlus, Search, X, Check,
  Filter, Mail, ShieldCheck, MoreHorizontal,
  Eye, Pencil, Trash2, Ban,
} from "lucide-react";
import { Badge }    from "@/components/ui/badge";
import { Button }   from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { usePlatformTeam } from "@/lib/hooks/use-platform";

const statusColors: Record<string, string> = {
  active: "bg-growth", inactive: "bg-sidebar-foreground/30", on_leave: "bg-warning",
};
const statusLabels: Record<string, string> = {
  active: "Active", inactive: "Inactive", on_leave: "On Leave",
};
const roleStyles: Record<string, string> = {
  "Super Admin":       "bg-critical/10 text-critical",
  "Admin":             "bg-action/10 text-action",
  "Support Agent":     "bg-info/10 text-info",
  "Finance Manager":   "bg-warning/10 text-warning",
  "Marketing Manager": "bg-premium/10 text-premium",
  "Viewer":            "bg-sidebar-foreground/8 text-sidebar-foreground/60",
};

const roleFilters = [
  { value: "all", label: "All Roles" },
  { value: "Super Admin", label: "Super Admin" },
  { value: "Admin", label: "Admin" },
  { value: "Support Agent", label: "Support Agent" },
  { value: "Finance Manager", label: "Finance Manager" },
  { value: "Marketing Manager", label: "Marketing Manager" },
  { value: "Viewer", label: "Viewer" },
];
const departmentFilters = [
  { value: "all", label: "All Departments" },
  { value: "Engineering", label: "Engineering" },
  { value: "Operations", label: "Operations" },
  { value: "Support", label: "Support" },
  { value: "Finance", label: "Finance" },
  { value: "Marketing", label: "Marketing" },
  { value: "Management", label: "Management" },
];
const statusFilters = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "on_leave", label: "On Leave" },
];

function mapMember(raw: any) {
  const createdAt = raw.createdAt ?? raw.joinedDate;
  const d = createdAt ? new Date(createdAt) : new Date();
  const lastLogin = raw.lastLoginAt ? new Date(raw.lastLoginAt) : null;
  const fn = raw.firstName ?? raw.name?.split(" ")[0] ?? "";
  const ln = raw.lastName ?? raw.name?.split(" ").slice(1).join(" ") ?? "";
  const fullName = `${fn} ${ln}`.trim();
  const name = raw.name ?? (fullName || "Unknown");
  const initials = `${fn.charAt(0)}${ln.charAt(0)}`.toUpperCase() || name.charAt(0).toUpperCase();
  return {
    id:               raw.id,
    name,
    email:            raw.email ?? "",
    avatar:           initials,
    phone:            raw.phone ?? "",
    role:             raw.role ?? raw.platformRole ?? "Admin",
    department:       raw.department ?? "Platform",
    status:           (raw.status ?? "active").toLowerCase(),
    ticketsAssigned:  raw._count?.assignedTickets ?? raw.ticketsAssigned ?? 0,
    ticketsResolved:  raw._count?.resolvedTickets ?? raw.ticketsResolved ?? 0,
    joined:           d.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
    lastActive:       lastLogin ? lastLogin.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—",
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

export default function TeamPage() {
  const router = useRouter();
  const [search, setSearch]                     = useState("");
  const [roleFilter, setRoleFilter]             = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter]         = useState("all");

  const { data, isLoading } = usePlatformTeam({ limit: 200 });

  const members = useMemo(() => (data?.data ?? []).map(mapMember), [data]);

  const activeCount = members.filter((m) => m.status === "active").length;
  const activeFiltersCount = [roleFilter, departmentFilter, statusFilter].filter((f) => f !== "all").length;

  const filtered = useMemo(() => {
    let result = [...members];
    if (search) {
      const s = search.toLowerCase();
      result = result.filter((m) =>
        m.name.toLowerCase().includes(s) || m.email.toLowerCase().includes(s) ||
        m.role.toLowerCase().includes(s) || m.department.toLowerCase().includes(s)
      );
    }
    if (roleFilter !== "all")       result = result.filter((m) => m.role === roleFilter);
    if (departmentFilter !== "all") result = result.filter((m) => m.department === departmentFilter);
    if (statusFilter !== "all")     result = result.filter((m) => m.status === statusFilter);
    return result;
  }, [members, search, roleFilter, departmentFilter, statusFilter]);

  return (
    <div className="space-y-6 page-enter">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10"><Users className="h-4.5 w-4.5 text-action" /></div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Platform Team</h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">
            {isLoading ? "Loading…" : `${activeCount} active members managing the Mikrochop platform.`}
          </p>
        </div>
        <Button className="gap-2 rounded-xl bg-action text-action-foreground hover:bg-action/90 shadow-md shadow-action/20 h-10 px-4 w-fit">
          <UserPlus className="h-4 w-4" /> Invite Member
        </Button>
      </div>

      {/* Stats */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border/60">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-4"><Skeleton className="h-3 w-24 mb-2 rounded" /><Skeleton className="h-7 w-12 rounded" /></div>
            ))
          ) : (
            <>
              <div className="p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Total Members</p>
                <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{members.length}</p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Active</p>
                <p className="text-2xl font-bold font-display text-growth tabular-nums">{activeCount}</p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Tickets Assigned</p>
                <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{members.reduce((s, m) => s + m.ticketsAssigned, 0)}</p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Tickets Resolved</p>
                <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{members.reduce((s, m) => s + m.ticketsResolved, 0)}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
          <input type="text" placeholder="Search team members..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
          {search && (<button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <FilterDropdown label="Role"       icon={ShieldCheck} value={roleFilter}       onChange={setRoleFilter}       options={roleFilters} />
          <FilterDropdown label="Department" icon={Users}       value={departmentFilter} onChange={setDepartmentFilter} options={departmentFilters} />
          <FilterDropdown label="Status"     icon={Filter}      value={statusFilter}     onChange={setStatusFilter}     options={statusFilters} />
          {activeFiltersCount > 0 && (
            <button onClick={() => { setRoleFilter("all"); setDepartmentFilter("all"); setStatusFilter("all"); }} className="text-xs text-action hover:text-action/80 underline ml-1 whitespace-nowrap">Clear filters</button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-50">Member</TableHead>
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Role</TableHead>
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Department</TableHead>
                <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Assigned</TableHead>
                <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Resolved</TableHead>
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Joined</TableHead>
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Last Active</TableHead>
                <TableHead className="w-10 px-2 py-3" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i} className="border-border/40">
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
                        <div className="space-y-1"><Skeleton className="h-3.5 w-28 rounded" /><Skeleton className="h-2.5 w-36 rounded" /></div>
                      </div>
                    </TableCell>
                    <TableCell className="px-3 py-3"><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                    <TableCell className="px-3 py-3 hidden md:table-cell"><Skeleton className="h-3.5 w-20 rounded" /></TableCell>
                    <TableCell className="px-3 py-3 hidden lg:table-cell"><Skeleton className="h-3.5 w-8 ml-auto rounded" /></TableCell>
                    <TableCell className="px-3 py-3 hidden lg:table-cell"><Skeleton className="h-3.5 w-8 ml-auto rounded" /></TableCell>
                    <TableCell className="px-3 py-3 hidden xl:table-cell"><Skeleton className="h-3.5 w-20 rounded" /></TableCell>
                    <TableCell className="px-3 py-3 hidden xl:table-cell"><Skeleton className="h-3.5 w-16 rounded" /></TableCell>
                    <TableCell className="px-2 py-3" />
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="h-40 text-center">
                  <p className="text-sm text-sidebar-foreground/40">No team members found</p>
                </TableCell></TableRow>
              ) : (
                filtered.map((member) => (
                  <TableRow key={member.id} onClick={() => router.push(`/dashboard/team/${member.id}`)}
                    className="group border-border/40 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/40">
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-action/10 text-[11px] font-bold text-action">
                          {member.avatar}
                          <span title={statusLabels[member.status]} className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${statusColors[member.status] ?? "bg-sidebar-foreground/30"}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-sidebar-foreground group-hover:text-action transition-colors">{member.name}</p>
                          <p className="truncate text-[11px] text-sidebar-foreground/40">{member.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-3 py-3">
                      <Badge className={`rounded-full border-0 text-[11px] hover:opacity-100 ${roleStyles[member.role] ?? "bg-sidebar-foreground/8 text-sidebar-foreground/60"}`}>{member.role}</Badge>
                    </TableCell>
                    <TableCell className="px-3 py-3 hidden md:table-cell">
                      <span className="text-xs text-sidebar-foreground/60">{member.department}</span>
                    </TableCell>
                    <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">{member.ticketsAssigned}</TableCell>
                    <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">{member.ticketsResolved}</TableCell>
                    <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden xl:table-cell">{member.joined}</TableCell>
                    <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden xl:table-cell">{member.lastActive}</TableCell>
                    <TableCell className="px-2 py-3">
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-0 focus-visible:ring-offset-0"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/team/${member.id}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Eye className="h-3.5 w-3.5" /> View Profile</DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Pencil className="h-3.5 w-3.5" /> Edit Role</DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Mail className="h-3.5 w-3.5" /> Send Email</DropdownMenuItem>
                          <DropdownMenuSeparator className="my-1 bg-border/60" />
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer"><Ban className="h-3.5 w-3.5" /> Deactivate</DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Remove</DropdownMenuItem>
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
          <p className="text-xs text-sidebar-foreground/50">Showing <span className="font-medium text-sidebar-foreground">{filtered.length}</span> of {members.length} members</p>
        </div>
      </div>
    </div>
  );
}
