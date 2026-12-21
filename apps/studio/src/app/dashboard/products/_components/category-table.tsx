"use client";
import type { Category } from "../_data/products";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Pencil,
  EyeOff,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
  active: "bg-growth", hidden: "bg-sidebar-foreground/30",
};

const statusLabels: Record<string, string> = {
  active: "Active", hidden: "Hidden",
};

interface Props {
  categories: Category[];
}

export function CategoryTable({ categories }: Props) {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-45">Category</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Tenant</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Products</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Sort Order</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Created</TableHead>
              <TableHead className="w-10 px-2 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="h-40 text-center">
                <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                  <p className="text-sm font-medium">No categories found</p>
                </div>
              </TableCell></TableRow>
            ) : (
              categories.map((cat) => (
                <TableRow key={cat.id} className="border-border/40 transition-all duration-150 hover:bg-sidebar-accent/40">
                  <TableCell className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-xs font-bold text-warning">
                        {cat.name.charAt(0)}
                        <span title={statusLabels[cat.status]} className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${statusColors[cat.status]}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-sidebar-foreground truncate">{cat.name}</p>
                        <p className="text-[11px] text-sidebar-foreground/40 truncate">{cat.description}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-3 hidden md:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-action/10 text-[10px] font-bold text-action">{cat.tenantName.charAt(0)}</div>
                      <p className="truncate text-sm text-sidebar-foreground/70">{cat.tenantName}</p>
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums">{cat.productCount}</TableCell>
                  <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/50 tabular-nums hidden lg:table-cell">{cat.sortOrder}</TableCell>
                  <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden lg:table-cell">{cat.createdAt}</TableCell>
                  <TableCell className="px-2 py-3">
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-0"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                        <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Pencil className="h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => router.push(`/dashboard/tenants/${cat.tenantId}`)} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><ExternalLink className="h-3.5 w-3.5" /> View Tenant</DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1 bg-border/60" />
                        <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer"><EyeOff className="h-3.5 w-3.5" /> Hide</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Delete</DropdownMenuItem>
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
        <p className="text-xs text-sidebar-foreground/50">Showing <span className="font-medium text-sidebar-foreground">{categories.length}</span> categories</p>
      </div>
    </div>
  );
}