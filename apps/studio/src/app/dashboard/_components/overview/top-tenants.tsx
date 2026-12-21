"use client";
import { useRouter }   from "next/navigation";
import { ArrowRight }  from "lucide-react";
import { Badge }       from "@/components/ui/badge";
import { Button }      from "@/components/ui/button";
import { Skeleton }    from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { useTenants }  from "@/lib/hooks/use-platform";

export function TopTenants() {
  const router = useRouter();

  const { data, isLoading } = useTenants({ limit: 5, status: "ACTIVE" });

  const tenants = data?.data ?? [];

  return (
    <Card className="h-full rounded-2xl border-sidebar-border bg-sidebar-accent">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold font-display text-sidebar-foreground">Top Tenants</h3>
            <p className="text-xs text-sidebar-foreground/50 mt-0.5">Most active on the platform</p>
          </div>
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard/tenants")}
            className="h-7 rounded-lg text-[11px] text-sidebar-foreground/50 hover:text-action hover:bg-action/10 px-2 gap-1"
          >
            View all <ArrowRight className="h-3 w-3" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-4 overflow-x-auto">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg bg-sidebar-border" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-sidebar-border hover:bg-transparent">
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 h-9 pl-0">Tenant</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 h-9 text-right">Orders</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 h-9 text-right">Members</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 h-9 text-right pr-0">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-sm text-sidebar-foreground/40">
                    No tenants yet
                  </TableCell>
                </TableRow>
              ) : (
                tenants.map((tenant: any) => (
                  <TableRow
                    key={tenant.id}
                    onClick={() => router.push(`/dashboard/tenants/${tenant.id}`)}
                    className="group border-b border-sidebar-border/50 last:border-0 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/80"
                  >
                    <TableCell className="py-3 pl-0">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-action/10 text-xs font-bold text-action">
                          {tenant.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-sidebar-foreground truncate group-hover:text-action transition-colors">
                            {tenant.name}
                          </p>
                          <p className="text-[11px] text-sidebar-foreground/40">{tenant.city ?? "—"}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <span className="text-sm font-medium text-sidebar-foreground/70 tabular-nums">
                        {(tenant._count?.orders ?? 0).toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <span className="text-sm font-medium text-sidebar-foreground/70 tabular-nums">
                        {(tenant._count?.members ?? 0).toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell className="py-3 text-right pr-0">
                      <Badge className="rounded-full border-0 text-[10px] h-5 px-1.5 bg-growth/10 text-growth hover:bg-growth/10">
                        {tenant.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
