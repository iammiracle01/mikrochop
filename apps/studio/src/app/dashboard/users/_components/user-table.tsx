"use client";

import type { User } from "../_data/users";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal, Eye, Mail, ShieldCheck, Ban, Trash2,
  ChevronLeft, ChevronRight, Check, Minus, RefreshCw,
} from "lucide-react";
import { useSuspendUser, useBanUser, useReactivateUser } from "@/lib/hooks/use-platform";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

// ── Status ────────────────────────────────────────────────────────

const statusDot: Record<string, string> = {
  active: "bg-growth", inactive: "bg-sidebar-foreground/30",
  suspended: "bg-critical", banned: "bg-critical", invited: "bg-warning",
};
const statusLabel: Record<string, string> = {
  active: "Active", inactive: "Inactive", suspended: "Suspended",
  banned: "Banned", invited: "Invited",
};

// ── Platform role ─────────────────────────────────────────────────

const platformRoleStyle: Record<string, string> = {
  admin:       "bg-action/10 text-action",
  super_admin: "bg-premium/10 text-premium",
  user:        "bg-sidebar-foreground/5 text-sidebar-foreground/40",
};
const platformRoleLabel: Record<string, string> = {
  admin: "Admin", super_admin: "Super Admin", user: "User",
};

// ── Tenant role ───────────────────────────────────────────────────

const tenantRoleStyle: Record<string, string> = {
  OWNER:    "bg-premium/10 text-premium",
  ADMIN:    "bg-action/10 text-action",
  MANAGER:  "bg-info/10 text-info",
  CASHIER:  "bg-growth/10 text-growth",
  KITCHEN:  "bg-warning/10 text-warning",
  STAFF:    "bg-sidebar-foreground/8 text-sidebar-foreground/60",
};
const tenantRoleLabel: Record<string, string> = {
  OWNER: "Owner", ADMIN: "Admin", MANAGER: "Manager",
  CASHIER: "Cashier", KITCHEN: "Kitchen", STAFF: "Staff",
};

// ── Checkbox ──────────────────────────────────────────────────────

function TableCheckbox({ checked, indeterminate, onChange }: {
  checked: boolean; indeterminate?: boolean; onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onChange(); }}
      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border-2 transition-all duration-150 cursor-pointer focus:outline-none ${
        checked || indeterminate
          ? "border-action bg-action text-action-foreground"
          : "border-sidebar-foreground/30 bg-transparent hover:border-sidebar-foreground/50"
      }`}
    >
      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
      {indeterminate && !checked && <Minus className="h-3 w-3" strokeWidth={3} />}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────

interface Props {
  users: User[];
  activeType: string;
  selectedUsers: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
}

export function UserTable({ users, activeType, selectedUsers, onToggleSelect, onToggleSelectAll }: Props) {
  const router        = useRouter();
  const suspendMut    = useSuspendUser();
  const banMut        = useBanUser();
  const reactivateMut = useReactivateUser();
  const allSelected   = users.length > 0 && selectedUsers.length === users.length;
  const someSelected  = selectedUsers.length > 0 && !allSelected;

  // Column visibility depends on which type tab is active
  const showTenantCol  = activeType !== "platform";
  const showRoleCol    = activeType !== "customer";
  const showOrdersCol  = activeType !== "platform";

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
              <TableHead className="w-10 pl-3 pr-1 py-3">
                <TableCheckbox checked={allSelected} indeterminate={someSelected} onChange={onToggleSelectAll} />
              </TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-52">
                User
              </TableHead>
              {showTenantCol && (
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">
                  {activeType === "staff" ? "Tenant · Role" : "Tenant"}
                </TableHead>
              )}
              {showRoleCol && (
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                  {activeType === "platform" ? "Platform Role" : "Tenant Role"}
                </TableHead>
              )}
              {showOrdersCol && (
                <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">
                  Orders
                </TableHead>
              )}
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">
                Provider
              </TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">
                Joined
              </TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden 2xl:table-cell">
                Last Login
              </TableHead>
              <TableHead className="w-10 px-2 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-40 text-center">
                  <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                    <p className="text-sm font-medium">No users found</p>
                    <p className="text-xs">Try adjusting your search or filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                const selected = selectedUsers.includes(user.id);
                const initials = user.avatar ?? `${(user.firstName ?? "?")[0]}${(user.lastName ?? "?")[0]}`.toUpperCase();
                const dot      = statusDot[user.status]   ?? "bg-sidebar-foreground/30";
                const dotTitle = statusLabel[user.status] ?? user.status;

                return (
                  <TableRow
                    key={user.id}
                    onClick={() => router.push(`/dashboard/users/${user.id}`)}
                    className={`group border-border/40 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/40 ${
                      selected ? "bg-action/5 hover:bg-action/10" : ""
                    }`}
                  >
                    {/* Checkbox */}
                    <TableCell className="pl-3 pr-1 py-3">
                      <TableCheckbox checked={selected} onChange={() => onToggleSelect(user.id)} />
                    </TableCell>

                    {/* User */}
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-action/10 text-[11px] font-bold text-action">
                          {initials}
                          <span
                            title={dotTitle}
                            className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${dot}`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-sidebar-foreground group-hover:text-action transition-colors">
                            {user.name}
                          </p>
                          <p className="truncate text-[11px] text-sidebar-foreground/40">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Tenant (+ role for staff view) */}
                    {showTenantCol && (
                      <TableCell className="px-3 py-3 hidden md:table-cell">
                        {user.tenantId ? (
                          <div className="flex flex-col gap-0.5">
                            <p className="truncate text-sm text-sidebar-foreground/80 max-w-[180px]">{user.tenant}</p>
                            {activeType === "staff" && user.tenantRole && (
                              <Badge className={`rounded-full border-0 text-[10px] h-4 px-1.5 w-fit ${tenantRoleStyle[user.tenantRole] ?? "bg-sidebar-foreground/8 text-sidebar-foreground/60"}`}>
                                {tenantRoleLabel[user.tenantRole] ?? user.tenantRole}
                                {user.position ? ` · ${user.position}` : ""}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-sidebar-foreground/30">—</span>
                        )}
                      </TableCell>
                    )}

                    {/* Role */}
                    {showRoleCol && (
                      <TableCell className="px-3 py-3">
                        {activeType === "platform" || activeType === "all" && !user.tenantId ? (
                          <Badge className={`rounded-full border-0 text-[11px] hover:opacity-100 ${platformRoleStyle[user.role] ?? platformRoleStyle.user}`}>
                            {platformRoleLabel[user.role] ?? user.role}
                          </Badge>
                        ) : user.tenantRole ? (
                          <Badge className={`rounded-full border-0 text-[11px] hover:opacity-100 ${tenantRoleStyle[user.tenantRole] ?? "bg-sidebar-foreground/8 text-sidebar-foreground/60"}`}>
                            {tenantRoleLabel[user.tenantRole] ?? user.tenantRole}
                          </Badge>
                        ) : (
                          <span className="text-xs text-sidebar-foreground/30">—</span>
                        )}
                      </TableCell>
                    )}

                    {/* Orders */}
                    {showOrdersCol && (
                      <TableCell className="px-3 py-3 hidden lg:table-cell">
                        <span className="text-sm tabular-nums text-sidebar-foreground/70">{user.orders}</span>
                      </TableCell>
                    )}

                    {/* Provider */}
                    <TableCell className="px-3 py-3 hidden xl:table-cell">
                      <span className={`text-[11px] px-1.5 py-0.5 rounded ${
                        user.provider === "google" ? "bg-info/10 text-info" : "bg-sidebar-foreground/5 text-sidebar-foreground/50"
                      }`}>
                        {user.provider === "google" ? "Google" : "Email"}
                      </span>
                    </TableCell>

                    {/* Joined */}
                    <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden lg:table-cell">
                      {user.joined}
                    </TableCell>

                    {/* Last Login */}
                    <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden 2xl:table-cell">
                      {user.lastLogin}
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="px-2 py-3">
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost" size="icon"
                            onClick={(e) => e.stopPropagation()}
                            className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-0 focus-visible:ring-offset-0"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                          <DropdownMenuItem
                            onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/users/${user.id}`); }}
                            className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"
                          >
                            <Eye className="h-3.5 w-3.5" /> View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => e.stopPropagation()}
                            className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"
                          >
                            <Mail className="h-3.5 w-3.5" /> Send Email
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => e.stopPropagation()}
                            className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Change Role
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="my-1 bg-border/60" />
                          {(user.status === "suspended" || user.status === "inactive") ? (
                            <DropdownMenuItem
                              disabled={reactivateMut.isPending}
                              onClick={(e) => { e.stopPropagation(); reactivateMut.mutate({ userId: user.id }); }}
                              className="gap-2 rounded-lg px-2.5 py-2 text-sm text-growth focus:text-growth focus:bg-growth/10 hover:bg-growth/10 cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Reactivate
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              disabled={suspendMut.isPending}
                              onClick={(e) => { e.stopPropagation(); suspendMut.mutate({ userId: user.id }); }}
                              className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5" /> Suspend
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            disabled={banMut.isPending}
                            onClick={(e) => { e.stopPropagation(); banMut.mutate({ userId: user.id }); }}
                            className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Ban
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-sidebar-foreground/50">
          Showing <span className="font-medium text-sidebar-foreground">{users.length}</span> users
        </p>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60" disabled>
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button variant="default" size="icon" className="h-7 w-7 rounded-lg text-xs bg-action text-action-foreground hover:bg-action/90">
            1
          </Button>
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60" disabled>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
