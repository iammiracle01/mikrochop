"use client";
import { roles, permissions, categoryLabels } from "./_data/roles";
import { useState } from "react";
import {
  ShieldCheck,
  Plus,
  Search,
  X,
  Users,
  Lock,
  Building2,
  ShoppingCart,
  Package,
  CreditCard,
  ArrowLeftRight,
  Megaphone,
  Settings,
  Check,
  ChevronDown,
  Pencil,
  Trash2,
  Copy,
  MoreHorizontal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const categoryIconMap: Record<string, React.ElementType> = {
  tenants: Building2, users: Users, orders: ShoppingCart, products: Package,
  subscriptions: CreditCard, transactions: ArrowLeftRight, marketing: Megaphone, system: Settings,
};

const categoryColors: Record<string, string> = {
  tenants: "bg-action/10 text-action", users: "bg-premium/10 text-premium",
  orders: "bg-growth/10 text-growth", products: "bg-warning/10 text-warning",
  subscriptions: "bg-info/10 text-info", transactions: "bg-growth/10 text-growth",
  marketing: "bg-premium/10 text-premium", system: "bg-sidebar-foreground/10 text-sidebar-foreground/60",
};

const levelLabels: Record<number, { label: string; color: string }> = {
  0: { label: "Full Access", color: "bg-critical/10 text-critical border-critical/20" },
  1: { label: "High Access", color: "bg-warning/10 text-warning border-warning/20" },
  2: { label: "Standard", color: "bg-info/10 text-info border-info/20" },
  3: { label: "Limited", color: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20" },
};

// Group permissions by category
const permissionsByCategory = Object.entries(
  permissions.reduce((acc, p) => {
    if (!acc[p.category]) acc[p.category] = [];
    acc[p.category].push(p);
    return acc;
  }, {} as Record<string, typeof permissions>)
);

export default function RolesPage() {
  const [search, setSearch] = useState("");
  const [expandedRole, setExpandedRole] = useState<string | null>(null);

  const filteredRoles = search
    ? roles.filter((r) =>
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.description.toLowerCase().includes(search.toLowerCase()) ||
        r.slug.toLowerCase().includes(search.toLowerCase())
      )
    : roles;

  const totalMembers = roles.reduce((s, r) => s + r.memberCount, 0);

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <ShieldCheck className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Roles & Access</h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">
            Manage platform roles and permissions for admin team members.
          </p>
        </div>

        <Button className="gap-2 rounded-xl bg-action text-action-foreground hover:bg-action/90 shadow-md shadow-action/20 h-10 px-4 w-fit">
          <Plus className="h-4 w-4" /> Create Role
        </Button>
      </div>

      {/* Summary */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="grid grid-cols-3 divide-x divide-border/60">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-action/10">
                <ShieldCheck className="h-3.5 w-3.5 text-action" />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Roles</span>
            </div>
            <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{roles.length}</p>
          </div>
          <div className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-premium/10">
                <Users className="h-3.5 w-3.5 text-premium" />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Members</span>
            </div>
            <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{totalMembers}</p>
          </div>
          <div className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-warning/10">
                <Lock className="h-3.5 w-3.5 text-warning" />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">Permissions</span>
            </div>
            <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{permissions.length}</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
        <input type="text" placeholder="Search roles..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
        {search && (<button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
      </div>

      {/* Role cards */}
      {filteredRoles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-20 text-sidebar-foreground/30">
          <ShieldCheck className="h-8 w-8 mb-3 text-sidebar-foreground/20" />
          <p className="text-sm font-medium">No roles found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRoles.map((role) => {
            const isExpanded = expandedRole === role.id;
            const level = levelLabels[role.level] ?? levelLabels[3];
            const permCount = role.permissions.length;
            const totalPerms = permissions.length;
            const permPct = ((permCount / totalPerms) * 100).toFixed(0);

            return (
              <div key={role.id} className="rounded-2xl border border-border/60 bg-card overflow-hidden transition-all duration-200 hover:border-border">
                {/* Role header */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-action/10">
                        <ShieldCheck className="h-5 w-5 text-action" />
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-bold font-display text-sidebar-foreground">{role.name}</h3>
                          <Badge className={`rounded-full border text-[10px] ${level.color}`}>{level.label}</Badge>
                          {role.isSystem && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sidebar-foreground/5 text-sidebar-foreground/40 border border-sidebar-foreground/10">System</span>
                          )}
                        </div>
                        <p className="text-xs text-sidebar-foreground/50">{role.description}</p>
                        <div className="flex items-center gap-4 pt-1">
                          <div className="flex items-center gap-1.5">
                            <Users className="h-3 w-3 text-sidebar-foreground/40" />
                            <span className="text-xs text-sidebar-foreground/50">{role.memberCount} member{role.memberCount !== 1 ? "s" : ""}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Lock className="h-3 w-3 text-sidebar-foreground/40" />
                            <span className="text-xs text-sidebar-foreground/50">{permCount} of {totalPerms} permissions ({permPct}%)</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="outline" size="sm" onClick={() => setExpandedRole(isExpanded ? null : role.id)}
                        className="gap-1.5 rounded-lg border-border/60 h-8 px-2.5 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground">
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                        {isExpanded ? "Hide" : "Permissions"}
                      </Button>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg border-border/60 focus-visible:ring-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                          <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Pencil className="h-3.5 w-3.5" /> Edit Role</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Copy className="h-3.5 w-3.5" /> Duplicate</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Users className="h-3.5 w-3.5" /> View Members</DropdownMenuItem>
                          {!role.isSystem && (
                            <>
                              <DropdownMenuSeparator className="my-1 bg-border/60" />
                              <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  {/* Permission coverage bar */}
                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-sidebar-foreground/8 overflow-hidden">
                      <div className="h-1.5 rounded-full bg-action/60 transition-all duration-500" style={{ width: `${permPct}%` }} />
                    </div>
                    <span className="text-[11px] text-sidebar-foreground/40 tabular-nums shrink-0">{permPct}%</span>
                  </div>
                </div>

                {/* Expanded permissions */}
                {isExpanded && (
                  <div className="border-t border-border/60 bg-sidebar-accent/10">
                    <div className="p-5 space-y-5">
                      {permissionsByCategory.map(([category, perms]) => {
                        const Icon = categoryIconMap[category] ?? Settings;
                        const hasAny = perms.some((p) => role.permissions.includes(p.id));
                        const hasAll = perms.every((p) => role.permissions.includes(p.id));

                        return (
                          <div key={category}>
                            <div className="flex items-center gap-2 mb-3">
                              <div className={`flex h-6 w-6 items-center justify-center rounded-lg ${categoryColors[category]}`}>
                                <Icon className="h-3 w-3" />
                              </div>
                              <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/60">{categoryLabels[category]}</span>
                              {hasAll && <Badge className="rounded-full border-0 text-[9px] bg-growth/10 text-growth">All</Badge>}
                              {!hasAny && <Badge className="rounded-full border-0 text-[9px] bg-sidebar-foreground/10 text-sidebar-foreground/40">None</Badge>}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {perms.map((perm) => {
                                const hasPermission = role.permissions.includes(perm.id);
                                return (
                                  <div key={perm.id} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 border transition-colors ${
                                    hasPermission
                                      ? "border-growth/20 bg-growth/5"
                                      : "border-border/40 bg-card/50"
                                  }`}>
                                    <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                                      hasPermission ? "bg-growth text-white" : "bg-sidebar-foreground/10"
                                    }`}>
                                      {hasPermission ? <Check className="h-3 w-3" strokeWidth={3} /> : <X className="h-3 w-3 text-sidebar-foreground/30" />}
                                    </div>
                                    <div className="min-w-0">
                                      <p className={`text-xs font-medium truncate ${hasPermission ? "text-sidebar-foreground" : "text-sidebar-foreground/40"}`}>
                                        {perm.label}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}