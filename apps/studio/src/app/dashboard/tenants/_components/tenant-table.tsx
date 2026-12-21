"use client";
import type { Tenant } from "../_data/tenants";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Eye,
  ExternalLink,
  UserCog,
  Ban,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Check,
  Minus,
  Star,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSuspendTenant, useReactivateTenant, useDeleteTenant } from "@/lib/hooks/use-platform";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const statusColors: Record<string, string> = {
  ACTIVE: "bg-growth", TRIAL: "bg-warning", PENDING_SETUP: "bg-info",
  SUSPENDED: "bg-critical", INACTIVE: "bg-sidebar-foreground/30",
};

const statusTooltips: Record<string, string> = {
  ACTIVE: "Active", TRIAL: "Trial", PENDING_SETUP: "Pending Setup",
  SUSPENDED: "Suspended", INACTIVE: "Inactive",
};


const businessTypeLabels: Record<string, string> = {
  RESTAURANT: "Restaurant", CAFE: "Cafe", BAKERY: "Bakery",
  FOOD_TRUCK: "Food Truck", CLOUD_KITCHEN: "Cloud Kitchen", BAR: "Bar",
};

function TableCheckbox({ checked, indeterminate, onChange }: {
  checked: boolean; indeterminate?: boolean; onChange: () => void;
}) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onChange(); }}
      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border-2 transition-all duration-150 cursor-pointer focus:outline-none ${
        checked || indeterminate ? "border-action bg-action text-action-foreground" : "border-sidebar-foreground/30 bg-transparent hover:border-sidebar-foreground/50"
      }`}>
      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
      {indeterminate && !checked && <Minus className="h-3 w-3" strokeWidth={3} />}
    </button>
  );
}

interface Props {
  tenants: Tenant[];
  selectedTenants: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
}

export function TenantTable({ tenants, selectedTenants, onToggleSelect, onToggleSelectAll }: Props) {
  const router        = useRouter();
  const suspendMut    = useSuspendTenant();
  const reactivateMut = useReactivateTenant();
  const deleteMut     = useDeleteTenant();
  const allSelected   = tenants.length > 0 && selectedTenants.length === tenants.length;
  const someSelected  = selectedTenants.length > 0 && !allSelected;

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
              <TableHead className="w-10 pl-3 pr-1 py-3"><TableCheckbox checked={allSelected} indeterminate={someSelected} onChange={onToggleSelectAll} /></TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-50">Tenant</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Type</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Customers</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Members</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Rating</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Joined</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden 2xl:table-cell">Last Active</TableHead>
              <TableHead className="w-10 px-2 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tenants.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="h-40 text-center">
                <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                  <p className="text-sm font-medium">No tenants found</p>
                  <p className="text-xs">Try adjusting your search or filters.</p>
                </div>
              </TableCell></TableRow>
            ) : (
              tenants.map((tenant) => {
                const selected = selectedTenants.includes(tenant.id);
                return (
                  <TableRow key={tenant.id} onClick={() => router.push(`/dashboard/tenants/${tenant.id}`)}
                    className={`group border-border/40 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/40 ${selected ? "bg-action/5 hover:bg-action/10" : ""}`}>
                    <TableCell className="pl-3 pr-1 py-3"><TableCheckbox checked={selected} onChange={() => onToggleSelect(tenant.id)} /></TableCell>

                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-action/10 text-xs font-bold text-action">
                          {tenant.name.charAt(0)}
                          <span title={statusTooltips[tenant.status]} className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${statusColors[tenant.status]}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-sidebar-foreground group-hover:text-action transition-colors">{tenant.name}</p>
                          <p className="truncate text-[11px] text-sidebar-foreground/40">{tenant.owner} · {tenant.city}</p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="px-3 py-3 hidden md:table-cell">
                      <span className="text-xs text-sidebar-foreground/60">{businessTypeLabels[tenant.businessType]}</span>
                    </TableCell>

                    <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">{tenant.customers.toLocaleString()}</TableCell>

                    <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">{tenant.members}</TableCell>

                    <TableCell className="px-3 py-3 hidden xl:table-cell">
                      {tenant.avgRating > 0 ? (
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-warning fill-warning" />
                          <span className="text-xs font-medium text-sidebar-foreground/70 tabular-nums">{tenant.avgRating.toFixed(1)}</span>
                          <span className="text-[10px] text-sidebar-foreground/30">({tenant.totalReviews})</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-sidebar-foreground/30">No reviews</span>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden lg:table-cell">{tenant.joined}</TableCell>

                    <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden 2xl:table-cell">{tenant.lastActive}</TableCell>

                    <TableCell className="px-2 py-3">
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-0 focus-visible:ring-offset-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/tenants/${tenant.id}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Eye className="h-3.5 w-3.5" /> View Details</DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><ExternalLink className="h-3.5 w-3.5" /> Visit Store</DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><UserCog className="h-3.5 w-3.5" /> Impersonate</DropdownMenuItem>
                          <DropdownMenuSeparator className="my-1 bg-border/60" />
                          {(tenant.status === "SUSPENDED" || tenant.status === "INACTIVE") ? (
                            <DropdownMenuItem
                              disabled={reactivateMut.isPending}
                              onClick={(e) => { e.stopPropagation(); reactivateMut.mutate({ tenantId: tenant.id }); }}
                              className="gap-2 rounded-lg px-2.5 py-2 text-sm text-growth focus:text-growth focus:bg-growth/10 hover:bg-growth/10 cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Reactivate
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              disabled={suspendMut.isPending}
                              onClick={(e) => { e.stopPropagation(); suspendMut.mutate({ tenantId: tenant.id }); }}
                              className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5" /> Suspend
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            disabled={deleteMut.isPending}
                            onClick={(e) => { e.stopPropagation(); deleteMut.mutate({ tenantId: tenant.id }); }}
                            className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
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
        <p className="text-xs text-sidebar-foreground/50">Showing <span className="font-medium text-sidebar-foreground">{tenants.length}</span> tenants</p>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60" disabled><ChevronLeft className="h-3.5 w-3.5" /></Button>
          {[1, 2, 3].map((page) => (<Button key={page} variant={page === 1 ? "default" : "outline"} size="icon" className={`h-7 w-7 rounded-lg text-xs ${page === 1 ? "bg-action text-action-foreground hover:bg-action/90" : "border-border/60"}`}>{page}</Button>))}
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60"><ChevronRight className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
    </div>
  );
}