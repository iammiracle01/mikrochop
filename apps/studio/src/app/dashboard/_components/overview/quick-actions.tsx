"use client";

import {
  Building2, UserPlus, Send, FileBarChart, Settings, Shield,
  CreditCard, Ban, Download, Bell, Database, RotateCcw,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useRouter } from "next/navigation";

const actions = [
  { label: "Add Tenant",        icon: Building2,  color: "text-action",                bg: "bg-action/10 hover:bg-action/15",                    href: "/dashboard/tenants/new" },
  { label: "Invite User",       icon: UserPlus,   color: "text-growth",                bg: "bg-growth/10 hover:bg-growth/15",                    href: "/dashboard/users/new" },
  { label: "Send Broadcast",    icon: Send,       color: "text-premium",               bg: "bg-premium/10 hover:bg-premium/15",                  href: null },
  { label: "Export Report",     icon: FileBarChart,color:"text-info",                  bg: "bg-info/10 hover:bg-info/15",                        href: null },
  { label: "Manage Roles",      icon: Shield,     color: "text-attention",             bg: "bg-attention/10 hover:bg-attention/15",              href: "/dashboard/roles" },
  { label: "Issue Refund",      icon: CreditCard, color: "text-critical",              bg: "bg-critical/10 hover:bg-critical/15",                href: null },
  { label: "Suspend Tenant",    icon: Ban,        color: "text-sidebar-foreground/70", bg: "bg-sidebar-foreground/5 hover:bg-sidebar-foreground/10", href: "/dashboard/tenants" },
  { label: "Download Logs",     icon: Download,   color: "text-info",                  bg: "bg-info/10 hover:bg-info/15",                        href: "/dashboard/audit-logs" },
  { label: "Platform Settings", icon: Settings,   color: "text-sidebar-foreground/70", bg: "bg-sidebar-foreground/5 hover:bg-sidebar-foreground/10", href: "/dashboard/settings" },
  { label: "Notifications",     icon: Bell,       color: "text-attention",             bg: "bg-attention/10 hover:bg-attention/15",              href: null },
  { label: "Backup Data",       icon: Database,   color: "text-info",                  bg: "bg-info/10 hover:bg-info/15",                        href: null },
  { label: "Sync Tenants",      icon: RotateCcw,  color: "text-growth",                bg: "bg-growth/10 hover:bg-growth/15",                    href: "/dashboard/tenants" },
];

export function QuickActions() {
  const router = useRouter();

  return (
    <Card className="h-full rounded-2xl border-sidebar-border bg-sidebar-accent flex flex-col">
      <CardHeader className="pb-0">
        <h3 className="text-sm font-semibold font-display text-sidebar-foreground">Quick Actions</h3>
      </CardHeader>
      <CardContent className="pt-4 flex-1">
        <div className="grid grid-cols-3 gap-2">
          {actions.map(({ label, icon: Icon, color, bg, href }) => (
            <button
              key={label}
              onClick={() => href && router.push(href)}
              disabled={!href}
              className={`
                flex flex-col items-center gap-2.5 p-4 rounded-2xl
                ${bg} transition-all duration-150 cursor-pointer group
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              <Icon className={`w-5 h-5 ${color} group-hover:scale-110 transition-transform`} />
              <span className="text-xs font-medium text-sidebar-foreground/70 group-hover:text-sidebar-foreground transition-colors text-center leading-tight">
                {label}
              </span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
