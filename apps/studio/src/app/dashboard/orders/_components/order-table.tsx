"use client";
import type { Order } from "../_data/orders";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Eye,
  RefreshCw,
  Ban,
  ChevronLeft,
  ChevronRight,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const statusColors: Record<string, string> = {
  pending: "bg-warning",
  confirmed: "bg-info",
  preparing: "bg-action",
  ready: "bg-premium",
  delivered: "bg-growth",
  cancelled: "bg-critical",
};

const statusStyles: Record<string, string> = {
  pending: "bg-warning/10 text-warning border-warning/20",
  confirmed: "bg-info/10 text-info border-info/20",
  preparing: "bg-action/10 text-action border-action/20",
  ready: "bg-premium/10 text-premium border-premium/20",
  delivered: "bg-growth/10 text-growth border-growth/20",
  cancelled: "bg-critical/10 text-critical border-critical/20",
};

const statusLabels: Record<string, string> = {
  pending: "Pending", confirmed: "Confirmed", preparing: "Preparing",
  ready: "Ready", delivered: "Delivered", cancelled: "Cancelled",
};

const typeStyles: Record<string, string> = {
  dine_in: "bg-sidebar-foreground/5 text-sidebar-foreground/60",
  takeaway: "bg-action/5 text-action/80",
  delivery: "bg-info/10 text-info",
  pickup: "bg-premium/5 text-premium/80",
};

const typeLabels: Record<string, string> = {
  dine_in: "Dine In", takeaway: "Takeaway",
  delivery: "Delivery", pickup: "Pickup",
};

const paymentStyles: Record<string, string> = {
  paid: "bg-growth/10 text-growth border-growth/20",
  unpaid: "bg-warning/10 text-warning border-warning/20",
  refunded: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
  failed: "bg-critical/10 text-critical border-critical/20",
};

const paymentLabels: Record<string, string> = {
  paid: "Paid", unpaid: "Unpaid", refunded: "Refunded", failed: "Failed",
};

interface Props {
  orders: Order[];
}

export function OrderTable({ orders }: Props) {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-40">Order</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Tenant</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Customer</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Type</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Payment</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Total</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Items</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Placed</TableHead>
              <TableHead className="w-10 px-2 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="h-40 text-center">
                <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                  <p className="text-sm font-medium">No orders found</p>
                  <p className="text-xs">Try adjusting your search or filters.</p>
                </div>
              </TableCell></TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order.id} onClick={() => router.push(`/dashboard/orders/${order.id}`)}
                  className="group border-border/40 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/40">

                  {/* Order # + status dot */}
                  <TableCell className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/50 text-xs font-bold text-sidebar-foreground/60">
                        #
                        <span title={statusLabels[order.status]} className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${statusColors[order.status]}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-sidebar-foreground group-hover:text-action transition-colors">
                          {order.orderNumber}
                        </p>
                        <Badge className={`rounded-full border text-[10px] mt-0.5 hover:opacity-100 ${statusStyles[order.status]}`}>
                          {statusLabels[order.status]}
                        </Badge>
                      </div>
                    </div>
                  </TableCell>

                  {/* Tenant */}
                  <TableCell className="px-3 py-3 hidden md:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-action/10 text-[10px] font-bold text-action">
                        {order.tenantName.charAt(0)}
                      </div>
                      <p className="truncate text-sm text-sidebar-foreground/70">{order.tenantName}</p>
                    </div>
                  </TableCell>

                  {/* Customer */}
                  <TableCell className="px-3 py-3 hidden lg:table-cell">
                    <p className="truncate text-sm text-sidebar-foreground/70">{order.customerName}</p>
                    <p className="truncate text-[11px] text-sidebar-foreground/40">{order.customerPhone}</p>
                  </TableCell>

                  {/* Type */}
                  <TableCell className="px-3 py-3">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${typeStyles[order.type]}`}>
                      {typeLabels[order.type]}
                    </span>
                    {order.tableNumber && (
                      <p className="text-[11px] text-sidebar-foreground/40 mt-0.5">{order.tableNumber}</p>
                    )}
                  </TableCell>

                  {/* Payment */}
                  <TableCell className="px-3 py-3">
                    <div className="space-y-0.5">
                      <Badge className={`rounded-full border text-[10px] hover:opacity-100 ${paymentStyles[order.paymentStatus]}`}>
                        {paymentLabels[order.paymentStatus]}
                      </Badge>
                      <p className="text-[11px] text-sidebar-foreground/40 capitalize">{order.paymentMethod}</p>
                    </div>
                  </TableCell>

                  {/* Total */}
                  <TableCell className="px-3 py-3 text-right text-sm font-semibold text-sidebar-foreground tabular-nums">
                    {order.total}
                  </TableCell>

                  {/* Items */}
                  <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/60 hidden lg:table-cell">
                    {order.itemsCount}
                  </TableCell>

                  {/* Placed */}
                  <TableCell className="px-3 py-3 text-xs text-sidebar-foreground/50 hidden xl:table-cell">
                    {order.placedAt}
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="px-2 py-3">
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-0 focus-visible:ring-offset-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/orders/${order.id}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Eye className="h-3.5 w-3.5" /> View Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><RefreshCw className="h-3.5 w-3.5" /> Update Status</DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1 bg-border/60" />
                        <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"><Ban className="h-3.5 w-3.5" /> Cancel Order</DropdownMenuItem>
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
        <p className="text-xs text-sidebar-foreground/50">Showing <span className="font-medium text-sidebar-foreground">{orders.length}</span> orders</p>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60" disabled><ChevronLeft className="h-3.5 w-3.5" /></Button>
          {[1, 2, 3].map((page) => (<Button key={page} variant={page === 1 ? "default" : "outline"} size="icon" className={`h-7 w-7 rounded-lg text-xs ${page === 1 ? "bg-action text-action-foreground hover:bg-action/90" : "border-border/60"}`}>{page}</Button>))}
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60"><ChevronRight className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
    </div>
  );
}