"use client";
import type { Product } from "../_data/products";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Eye,
  ExternalLink,
  EyeOff,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Star,
  AlertTriangle,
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
  available: "bg-growth",
  out_of_stock: "bg-critical",
  hidden: "bg-sidebar-foreground/30",
  draft: "bg-warning",
};

const statusLabels: Record<string, string> = {
  available: "Available", out_of_stock: "Out of Stock",
  hidden: "Hidden", draft: "Draft",
};

function StockIndicator({ product }: { product: Product }) {
  if (product.stockType === "unlimited") {
    return <span className="text-xs text-sidebar-foreground/40">Unlimited</span>;
  }
  if (product.stock === null) return <span className="text-xs text-sidebar-foreground/40">—</span>;

  const isLow = product.lowStockThreshold !== null && product.stock <= product.lowStockThreshold && product.stock > 0;
  const isOut = product.stock === 0;

  return (
    <div className="flex items-center gap-1.5">
      <span className={`text-sm font-medium tabular-nums ${isOut ? "text-critical" : isLow ? "text-warning" : "text-sidebar-foreground/70"}`}>
        {product.stock}
      </span>
      {(isLow || isOut) && <AlertTriangle className={`h-3 w-3 ${isOut ? "text-critical" : "text-warning"}`} />}
    </div>
  );
}

interface Props {
  products: Product[];
}

export function ProductTable({ products }: Props) {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-50">Product</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Tenant</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Category</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Price</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Stock</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Orders</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Rating</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden 2xl:table-cell">Updated</TableHead>
              <TableHead className="w-10 px-2 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="h-40 text-center">
                <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                  <p className="text-sm font-medium">No products found</p>
                  <p className="text-xs">Try adjusting your search or filters.</p>
                </div>
              </TableCell></TableRow>
            ) : (
              products.map((product) => (
                <TableRow key={product.id} onClick={() => router.push(`/dashboard/products/${product.id}`)}
                  className="group border-border/40 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/40">

                  <TableCell className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-action/10 text-xs font-bold text-action">
                        {product.name.charAt(0)}
                        <span title={statusLabels[product.status]} className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${statusColors[product.status]}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-sidebar-foreground group-hover:text-action transition-colors">{product.name}</p>
                        <p className="truncate text-[11px] text-sidebar-foreground/40">{statusLabels[product.status]}</p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="px-3 py-3 hidden md:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-action/10 text-[10px] font-bold text-action">{product.tenantName.charAt(0)}</div>
                      <p className="truncate text-sm text-sidebar-foreground/70">{product.tenantName}</p>
                    </div>
                  </TableCell>

                  <TableCell className="px-3 py-3 hidden lg:table-cell">
                    <span className="text-xs text-sidebar-foreground/60">{product.category}</span>
                  </TableCell>

                  <TableCell className="px-3 py-3 text-right text-sm font-semibold text-sidebar-foreground tabular-nums">{product.price}</TableCell>

                  <TableCell className="px-3 py-3 text-right"><StockIndicator product={product} /></TableCell>

                  <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">{product.totalOrders.toLocaleString()}</TableCell>

                  <TableCell className="px-3 py-3 hidden xl:table-cell">
                    {product.rating > 0 ? (
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-warning fill-warning" />
                        <span className="text-xs font-medium text-sidebar-foreground/70 tabular-nums">{product.rating.toFixed(1)}</span>
                        <span className="text-[10px] text-sidebar-foreground/30">({product.reviewCount})</span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-sidebar-foreground/30">—</span>
                    )}
                  </TableCell>

                  <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden 2xl:table-cell">{product.updatedAt}</TableCell>

                  <TableCell className="px-2 py-3">
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-0 focus-visible:ring-offset-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/products/${product.id}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Eye className="h-3.5 w-3.5" /> View Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/tenants/${product.tenantId}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><ExternalLink className="h-3.5 w-3.5" /> View Tenant</DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1 bg-border/60" />
                        <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer"><EyeOff className="h-3.5 w-3.5" /> Hide Product</DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-sidebar-foreground/50">Showing <span className="font-medium text-sidebar-foreground">{products.length}</span> products</p>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60" disabled><ChevronLeft className="h-3.5 w-3.5" /></Button>
          {[1, 2].map((page) => (<Button key={page} variant={page === 1 ? "default" : "outline"} size="icon" className={`h-7 w-7 rounded-lg text-xs ${page === 1 ? "bg-action text-action-foreground hover:bg-action/90" : "border-border/60"}`}>{page}</Button>))}
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60"><ChevronRight className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
    </div>
  );
}