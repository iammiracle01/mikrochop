"use client";
import { RevenueAnalytics } from "./_components/revenue-analytics";
import { TenantAnalytics } from "./_components/tenant-analytics";
import { OrderAnalytics } from "./_components/order-analytics";
import { UserAnalytics } from "./_components/user-analytics";
import { PlatformAnalytics } from "./_components/platform-analytics";
import { useState } from "react";
import {
  BarChart3,
  Building2,
  ShoppingCart,
  Users,
  CreditCard,
  Activity,
} from "lucide-react";

const tabs = [
  { value: "revenue", label: "Revenue", icon: CreditCard },
  { value: "tenants", label: "Tenants", icon: Building2 },
  { value: "orders", label: "Orders", icon: ShoppingCart },
  { value: "users", label: "Users", icon: Users },
  { value: "platform", label: "Platform", icon: Activity },
];

const periods = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "12m", label: "12M" },
  { value: "all", label: "All" },
];

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState("revenue");
  const [period, setPeriod] = useState("30d");

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <BarChart3 className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Analytics</h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">
            Deep insights into platform performance, revenue, and growth.
          </p>
        </div>

        {/* Period selector */}
        <div className="flex items-center rounded-lg border border-border/60 bg-card p-0.5">
          {periods.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                period === p.value
                  ? "bg-action text-action-foreground shadow-sm"
                  : "text-sidebar-foreground/50 hover:text-sidebar-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section tabs */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border/60 bg-card p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                activeTab === tab.value
                  ? "bg-action text-action-foreground shadow-sm"
                  : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {activeTab === "revenue" && <RevenueAnalytics period={period} />}
      {activeTab === "tenants" && <TenantAnalytics period={period} />}
      {activeTab === "orders" && <OrderAnalytics period={period} />}
      {activeTab === "users" && <UserAnalytics period={period} />}
      {activeTab === "platform" && <PlatformAnalytics period={period} />}
    </div>
  );
}