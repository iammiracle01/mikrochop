"use client";
import type { Transaction } from "../_data/transactions";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Eye,
  ExternalLink,
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Banknote,
  Wallet,
  Building,
  Layers,
  ChevronLeft,
  ChevronRight,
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

const statusConfig: Record<string, { dot: string; bg: string; label: string }> = {
  completed: { dot: "bg-growth", bg: "bg-growth/10 text-growth border-growth/20", label: "Completed" },
  pending: { dot: "bg-warning", bg: "bg-warning/10 text-warning border-warning/20", label: "Pending" },
  failed: { dot: "bg-critical", bg: "bg-critical/10 text-critical border-critical/20", label: "Failed" },
  reversed: { dot: "bg-sidebar-foreground/40", bg: "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20", label: "Reversed" },
};

const typeConfig: Record<string, { label: string; color: string }> = {
  payment: { label: "Payment", color: "text-growth" },
  subscription: { label: "Subscription", color: "text-premium" },
  refund: { label: "Refund", color: "text-critical" },
  payout: { label: "Payout", color: "text-critical" },
  fee: { label: "Fee", color: "text-growth" },
  adjustment: { label: "Adjustment", color: "text-info" },
};

const methodIcons: Record<string, React.ElementType> = {
  card: CreditCard,
  transfer: Building,
  cash: Banknote,
  wallet: Wallet,
  platform: Layers,
};

const methodLabels: Record<string, string> = {
  card: "Card", transfer: "Transfer", cash: "Cash", wallet: "Wallet", platform: "Platform",
};

interface Props {
  transactions: Transaction[];
}

export function TransactionTable({ transactions }: Props) {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-45">Transaction</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Tenant</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Customer</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Method</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Provider</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Amount</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Time</TableHead>
              <TableHead className="w-10 px-2 py-3" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-40 text-center">
                  <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                    <p className="text-sm font-medium">No transactions found</p>
                    <p className="text-xs">Try adjusting your search or filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((txn) => {
                const tc = typeConfig[txn.type];
                const sc = statusConfig[txn.status];
                const MethodIcon = methodIcons[txn.method] ?? CreditCard;

                return (
                  <TableRow
                    key={txn.id}
                    onClick={() => router.push(`/dashboard/transactions/${txn.id}`)}
                    className="group border-border/40 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/40"
                  >
                    {/* Transaction — type icon + reference + status */}
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          txn.direction === "inflow" ? "bg-growth/10" : "bg-critical/10"
                        }`}>
                          {txn.direction === "inflow"
                            ? <ArrowDownLeft className="h-3.5 w-3.5 text-growth" />
                            : <ArrowUpRight className="h-3.5 w-3.5 text-critical" />
                          }
                          <span title={sc.label} className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${sc.dot}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-sidebar-foreground group-hover:text-action transition-colors">
                            {tc.label}
                          </p>
                          <p className="truncate text-[11px] text-sidebar-foreground/40 font-mono">
                            {txn.reference}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Tenant */}
                    <TableCell className="px-3 py-3 hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-action/10 text-[10px] font-bold text-action">
                          {txn.tenantName.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm text-sidebar-foreground/70">{txn.tenantName}</p>
                          {txn.orderNumber && (
                            <p className="text-[11px] text-sidebar-foreground/40">{txn.orderNumber}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Customer */}
                    <TableCell className="px-3 py-3 hidden lg:table-cell">
                      <p className="truncate text-sm text-sidebar-foreground/70">{txn.customerName}</p>
                    </TableCell>

                    {/* Method */}
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <MethodIcon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                        <span className="text-xs text-sidebar-foreground/60">{methodLabels[txn.method]}</span>
                      </div>
                    </TableCell>

                    {/* Provider */}
                    <TableCell className="px-3 py-3 hidden lg:table-cell">
                      <span className="text-xs text-sidebar-foreground/50">{txn.provider}</span>
                    </TableCell>

                    {/* Amount — direction colored */}
                    <TableCell className="px-3 py-3 text-right">
                      <p className={`text-sm font-bold tabular-nums ${txn.direction === "inflow" ? "text-growth" : "text-critical"}`}>
                        {txn.direction === "inflow" ? "+" : "−"}{txn.amount}
                      </p>
                    </TableCell>

                    {/* Time */}
                    <TableCell className="px-3 py-3 hidden xl:table-cell">
                      <div>
                        <p className="text-xs text-sidebar-foreground/50">{txn.date}</p>
                        <p className="text-[11px] text-sidebar-foreground/40">{txn.time}</p>
                      </div>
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
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/transactions/${txn.id}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                            <Eye className="h-3.5 w-3.5" /> View Details
                          </DropdownMenuItem>
                          {txn.orderId && (
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/orders/${txn.orderId}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                              <ExternalLink className="h-3.5 w-3.5" /> View Order
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/tenants/${txn.tenantId}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                            <ExternalLink className="h-3.5 w-3.5" /> View Tenant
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
          Showing <span className="font-medium text-sidebar-foreground">{transactions.length}</span> transactions
        </p>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60" disabled><ChevronLeft className="h-3.5 w-3.5" /></Button>
          {[1, 2, 3].map((page) => (
            <Button key={page} variant={page === 1 ? "default" : "outline"} size="icon" className={`h-7 w-7 rounded-lg text-xs ${page === 1 ? "bg-action text-action-foreground hover:bg-action/90" : "border-border/60"}`}>{page}</Button>
          ))}
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60"><ChevronRight className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
    </div>
  );
}