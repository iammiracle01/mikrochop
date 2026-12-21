// app/dashboard/page.tsx
"use client";

import { PlatformAlerts } from "./_components/overview/platform-alerts";
import { QuickActions } from "./_components/overview/quick-actions";
import { RecentActivity } from "./_components/overview/recent-activity";
import { RevenueChart } from "./_components/overview/revenue-chart";
import { StatCards } from "./_components/overview/stats-card";
import { SystemHealth } from "./_components/overview/system-health";
import { TenantGrowth } from "./_components/overview/tenant-growth";
import { TopTenants } from "./_components/overview/top-tenants";
import { useUser } from "@/lib/stores/auth-store";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const greeting = getGreeting();
  const user     = useUser();

  return (
    <div className="space-y-6 page-enter">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-sidebar-foreground tracking-tight">
            {greeting}, {user?.firstName ?? "Admin"} 👋
          </h1>
          <p className="text-sm text-sidebar-foreground/60">
            Welcome back — here&apos;s what&apos;s happening across{" "}
            <span className="font-medium text-sidebar-foreground/80">
              Mikrochop
            </span>{" "}
            today.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-border/60 bg-background px-3 py-1.5 text-xs text-sidebar-foreground/50 self-start sm:self-auto">
          <span className="h-2 w-2 rounded-full bg-growth animate-pulse" />
          Live · updated just now
        </div>
      </div>

      {/* Stat cards */}
      <StatCards />

      {/* Active alerts */}
      <PlatformAlerts />

      {/* System health + Quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <SystemHealth />
        </div>
        <QuickActions />
      </div>

      {/* Tenant growth + Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TenantGrowth />
        <RecentActivity />
      </div>

      {/* Revenue chart */}
      <RevenueChart />

      {/* Top tenants table */}
      <TopTenants />
    </div>
  );
}