"use client";
import type { Campaign } from "../_data/marketing";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Eye,
  Copy,
  Pause,
  Play,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Tag,
  Ticket,
  Image,
  Bell,
  Mail,
  Users,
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
  active: "bg-growth", scheduled: "bg-info", ended: "bg-sidebar-foreground/30",
  draft: "bg-warning", paused: "bg-critical",
};

const statusLabels: Record<string, string> = {
  active: "Active", scheduled: "Scheduled", ended: "Ended",
  draft: "Draft", paused: "Paused",
};

const typeIcons: Record<string, React.ElementType> = {
  discount: Tag, coupon: Ticket, banner: Image,
  push_notification: Bell, email: Mail, referral: Users,
};

const typeLabels: Record<string, string> = {
  discount: "Discount", coupon: "Coupon", banner: "Banner",
  push_notification: "Push", email: "Email", referral: "Referral",
};

const typeStyles: Record<string, string> = {
  discount: "bg-growth/10 text-growth",
  coupon: "bg-premium/10 text-premium",
  banner: "bg-info/10 text-info",
  push_notification: "bg-warning/10 text-warning",
  email: "bg-action/10 text-action",
  referral: "bg-sidebar-foreground/8 text-sidebar-foreground/70",
};

function formatNum(n: number) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
}

function ConversionRate({ clicks, conversions }: { clicks: number; conversions: number }) {
  if (clicks === 0) return <span className="text-[11px] text-sidebar-foreground/30">—</span>;
  const rate = ((conversions / clicks) * 100).toFixed(1);
  return (
    <div className="space-y-1 min-w-12.5">
      <span className="text-xs font-medium text-sidebar-foreground/70 tabular-nums">{rate}%</span>
      <div className="h-1 w-full rounded-full bg-sidebar-foreground/10">
        <div className="h-1 rounded-full bg-growth transition-all" style={{ width: `${Math.min(parseFloat(rate), 100)}%` }} />
      </div>
    </div>
  );
}

interface Props {
  campaigns: Campaign[];
}

export function CampaignTable({ campaigns }: Props) {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-sidebar-accent/30 hover:bg-sidebar-accent/30 border-border/60">
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 min-w-55">Campaign</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Type</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden md:table-cell">Scope</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Impressions</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Conversions</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Conv. Rate</TableHead>
              <TableHead className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden lg:table-cell">Revenue</TableHead>
              <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hidden xl:table-cell">Duration</TableHead>
              <TableHead className="w-10 px-2 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="h-40 text-center">
                <div className="flex flex-col items-center gap-2 text-sidebar-foreground/40">
                  <p className="text-sm font-medium">No campaigns found</p>
                  <p className="text-xs">Try adjusting your search or filters.</p>
                </div>
              </TableCell></TableRow>
            ) : (
              campaigns.map((campaign) => {
                const TypeIcon = typeIcons[campaign.type] ?? Tag;
                return (
                  <TableRow key={campaign.id}
                    onClick={() => router.push(`/dashboard/marketing/${campaign.id}`)}
                    className="group border-border/40 transition-all duration-150 cursor-pointer hover:bg-sidebar-accent/40">

                    {/* Campaign name + status dot */}
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${typeStyles[campaign.type]}`}>
                          <TypeIcon className="h-3.5 w-3.5" />
                          <span title={statusLabels[campaign.status]} className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card ${statusColors[campaign.status]}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-sidebar-foreground group-hover:text-action transition-colors">{campaign.name}</p>
                          <p className="truncate text-[11px] text-sidebar-foreground/40">
                            {campaign.code ? campaign.code : campaign.discountValue ?? "No code"}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Type */}
                    <TableCell className="px-3 py-3">
                      <Badge className={`rounded-full border-0 text-[11px] hover:opacity-100 ${typeStyles[campaign.type]}`}>
                        {typeLabels[campaign.type]}
                      </Badge>
                    </TableCell>

                    {/* Scope */}
                    <TableCell className="px-3 py-3 hidden md:table-cell">
                      {campaign.scope === "platform" ? (
                        <span className="text-xs text-sidebar-foreground/60">Platform-wide</span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-action/10 text-[9px] font-bold text-action">
                            {campaign.tenantName?.charAt(0)}
                          </div>
                          <span className="text-xs text-sidebar-foreground/60 truncate">{campaign.tenantName}</span>
                        </div>
                      )}
                    </TableCell>

                    {/* Impressions */}
                    <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">
                      {campaign.impressions > 0 ? formatNum(campaign.impressions) : "—"}
                    </TableCell>

                    {/* Conversions */}
                    <TableCell className="px-3 py-3 text-right text-sm text-sidebar-foreground/70 tabular-nums hidden lg:table-cell">
                      {campaign.conversions > 0 ? formatNum(campaign.conversions) : "—"}
                    </TableCell>

                    {/* Conversion rate */}
                    <TableCell className="px-3 py-3 hidden xl:table-cell">
                      <ConversionRate clicks={campaign.clicks} conversions={campaign.conversions} />
                    </TableCell>

                    {/* Revenue */}
                    <TableCell className="px-3 py-3 text-right text-sm font-semibold text-sidebar-foreground tabular-nums hidden lg:table-cell">
                      {campaign.revenueNum > 0 ? campaign.revenue : "—"}
                    </TableCell>

                    {/* Duration */}
                    <TableCell className="px-3 py-3 hidden xl:table-cell">
                      <div className="text-[11px] text-sidebar-foreground/50">
                        <p>{campaign.startDate}</p>
                        <p className="text-sidebar-foreground/30">→ {campaign.endDate}</p>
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
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/marketing/${campaign.id}`); }} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Eye className="h-3.5 w-3.5" /> View Details</DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40"><Copy className="h-3.5 w-3.5" /> Duplicate</DropdownMenuItem>
                          {campaign.status === "active" && (
                            <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm text-warning focus:text-warning focus:bg-warning/10 hover:bg-warning/10 cursor-pointer"><Pause className="h-3.5 w-3.5" /> Pause</DropdownMenuItem>
                          )}
                          {campaign.status === "paused" && (
                            <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm text-growth focus:text-growth focus:bg-growth/10 hover:bg-growth/10 cursor-pointer"><Play className="h-3.5 w-3.5" /> Resume</DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator className="my-1 bg-border/60" />
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()} className="gap-2 rounded-lg px-2.5 py-2 text-sm text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Delete</DropdownMenuItem>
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
        <p className="text-xs text-sidebar-foreground/50">Showing <span className="font-medium text-sidebar-foreground">{campaigns.length}</span> campaigns</p>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60" disabled><ChevronLeft className="h-3.5 w-3.5" /></Button>
          {[1].map((page) => (
            <Button key={page} variant="default" size="icon" className="h-7 w-7 rounded-lg text-xs bg-action text-action-foreground hover:bg-action/90">{page}</Button>
          ))}
          <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg border-border/60"><ChevronRight className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
    </div>
  );
}