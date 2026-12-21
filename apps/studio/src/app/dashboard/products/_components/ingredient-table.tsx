"use client";
import type { Ingredient } from "../_data/products";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Eye,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
  in_stock: "bg-growth",
  low_stock: "bg-warning",
  out_of_stock: "bg-critical",
};

const statusLabels: Record<string, string> = {
  in_stock: "In Stock", low_stock: "Low Stock", out_of_stock: "Out of Stock",
};

function StockBar({ current, min }: { current: number; min: number }) {
  const maxDisplay = Math.max(min * 3, current * 1.5, 1);
  const pct = Math.min((current / maxDisplay) * 100, 100);
  const isLow = current <= min && current > 0;
  const isOut = current === 0;

  return (
    <div className="space-y-1 min-w-20">
      <div className="flex items-center justify-between gap-1">
        <span className={`text-xs font-medium tabular-nums ${isOut ? "text-critical" : isLow ? "text-warning" : "text-sidebar-foreground/70"}`}>{current}</span>
        <span className="text-[10px] text-sidebar-foreground/30">min: {min}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-sidebar-foreground/10">
        <div className={`h-1.5 rounded-full transition-all ${isOut ? "bg-critical" : isLow ? "bg-warning" : "bg-growth"}`}
          style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

interface Props {
  ingredients: Ingredient[];
}

export function IngredientTable({ ingredients }: Props) {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-45">Ingredient</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Tenant</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Stock Level</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Cost/Unit</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Supplier</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Last Restocked</TableHead>
              <TableHead className="w-10 px-2 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {ingredients.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="h-40 text-center">
                <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                  <p className="text-sm font-medium">No ingredients found</p>
                  <p className="text-xs">Try adjusting your search or filters.</p>
                </div>
              </TableCell></TableRow>
            ) : (
              ingredients.map((ing) => (
                <TableRow key={ing.id}
                  onClick={() => router.push(`/dashboard/products/ingredients/${ing.id}`)}
                  className="group border-border/40 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/40">

                  <TableCell className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-xs font-bold text-warning">
                        {ing.name.charAt(0)}
                        <span title={statusLabels[ing.status]} className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${statusColors[ing.status]}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-sidebar-foreground group-hover:text-action transition-colors">{ing.name}</p>
                        <p className="text-[11px] text-sidebar-foreground/40">per {ing.unit}</p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="px-3 py-3 hidden md:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-action/10 text-[10px] font-bold text-action">{ing.tenantName.charAt(0)}</div>
                      <p className="truncate text-sm text-sidebar-foreground/70">{ing.tenantName}</p>
                    </div>
                  </TableCell>

                  <TableCell className="px-3 py-3"><StockBar current={ing.currentStock} min={ing.minStock} /></TableCell>

                  <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">{ing.costPerUnit}</TableCell>

                  <TableCell className="px-3 py-3 hidden lg:table-cell">
                    <span className="text-xs text-sidebar-foreground/60">{ing.supplier}</span>
                  </TableCell>

                  <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden xl:table-cell">{ing.lastRestocked}</TableCell>

                  <TableCell className="px-2 py-3">
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-0 focus-visible:ring-offset-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/products/ingredients/${ing.id}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Eye className="h-3.5 w-3.5" /> View Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/tenants/${ing.tenantId}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><ExternalLink className="h-3.5 w-3.5" /> View Tenant</DropdownMenuItem>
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
        <p className="text-xs text-sidebar-foreground/50">Showing <span className="font-medium text-sidebar-foreground">{ingredients.length}</span> ingredients</p>
      </div>
    </div>
  );
}