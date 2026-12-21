// app/_components/sidebar.tsx
"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  ChefHat,
  LayoutDashboard,
  Building2,
  Users,
  ShoppingCart,
  Package,
  BarChart3,
  Settings,
  CreditCard,
  MessageSquare,
  ScrollText,
  Bell,
  HelpCircle,
  LogOut,
  ShieldCheck,
  ChevronLeft,
  X,
  Star,
  UserCog,
  Truck,
  Megaphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

interface NavItem {
  label: string;
  href:  string;
  icon:  React.ElementType;
  badge?: string | number;
}

const mainNav: NavItem[] = [
  { label: "Overview",      href: "/dashboard",              icon: LayoutDashboard },
  { label: "Tenants",       href: "/dashboard/tenants",      icon: Building2 },
  { label: "Users",         href: "/dashboard/users",        icon: Users },
  { label: "Orders",        href: "/dashboard/orders",       icon: ShoppingCart },
  { label: "Products",      href: "/dashboard/products",     icon: Package },
  { label: "Transactions",  href: "/dashboard/transactions", icon: CreditCard },
  { label: "Reviews",       href: "/dashboard/reviews",      icon: Star },
  { label: "Inquiries",     href: "/dashboard/inquiries",    icon: MessageSquare },
  { label: "Suppliers",     href: "/dashboard/suppliers",    icon: Truck },
  { label: "Announcements", href: "/dashboard/announcements",icon: Megaphone },
];

const systemNav: NavItem[] = [
  { label: "Team",           href: "/dashboard/team",          icon: UserCog },
  { label: "Audit Logs",     href: "/dashboard/audit-logs",    icon: ScrollText },
  { label: "Analytics",      href: "/dashboard/analytics",     icon: BarChart3 },
  { label: "Notifications",  href: "/dashboard/notifications", icon: Bell },
  { label: "Support Tickets",href: "/dashboard/support",       icon: MessageSquare },
  { label: "Roles & Access", href: "/dashboard/roles",         icon: ShieldCheck },
  { label: "Settings",       href: "/dashboard/settings",      icon: Settings },
  { label: "Help",           href: "/dashboard/help",          icon: HelpCircle },
];

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggle: () => void;
  onMobileClose: () => void;
}

export function Sidebar({ collapsed, mobileOpen, onToggle, onMobileClose }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  const renderNav = (isCollapsed: boolean) => (
    <nav className="flex-1 overflow-y-auto hide-scrollbar py-3 px-2">
      <div className={`mb-2 ${isCollapsed ? "hidden" : "block"}`}>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground/40 px-3">
          Main
        </span>
      </div>

      <ul className="flex flex-col gap-0.5">
        {mainNav.map(({ label, href, icon: Icon, badge }, index) => {
          const active = isActive(href);
          const linkContent = (
            <Link
              href={href}
              onClick={onMobileClose}
              className={`
                group flex items-center gap-3 rounded-xl px-3 h-10
                text-sm font-medium transition-all duration-150
                ${active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-foreground/70 hover:bg-sidebar-accent/50 hover:text-foreground"
                }
                ${isCollapsed ? "justify-center px-0 w-10 mx-auto" : ""}
              `}
            >
              <Icon className={`w-4.5 h-4.5 shrink-0 ${active ? "text-action" : "text-foreground/50 group-hover:text-foreground"}`} />
              {!isCollapsed && (
                <>
                  <span className="truncate">{label}</span>
                  {badge && (
                    <Badge className="ml-auto rounded-full bg-action/10 text-action border-0 hover:bg-action/10 text-[10px] h-5 min-w-5 px-1.5">
                      {badge}
                    </Badge>
                  )}
                </>
              )}
            </Link>
          );

          return (
            <li key={`${href}-${index}`}>
              {isCollapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                  <TooltipContent
                      side="right"
                      className="
                        flex items-center gap-2
                        bg-popover text-popover-foreground
                        border border-border
                        shadow-md
                        px-2 py-1.5 rounded-md
                      "
                    >
                      {label}
                      {badge && (
                        <Badge className="rounded-full bg-action/10 text-action border-0 text-[10px] h-5 min-w-5 px-1.5">
                          {badge}
                        </Badge>
                      )}
                    </TooltipContent>
                </Tooltip>
              ) : (
                linkContent
              )}
            </li>
          );
        })}
      </ul>

      <Separator className="my-3 bg-sidebar-border" />

      <div className={`mb-2 ${isCollapsed ? "hidden" : "block"}`}>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground/40 px-3">
          System
        </span>
      </div>

      <ul className="flex flex-col gap-0.5">
        {systemNav.map(({ label, href, icon: Icon, badge }) => {
          const active = isActive(href);
          const linkContent = (
            <Link
              href={href}
              onClick={onMobileClose}
              className={`
                group flex items-center gap-3 rounded-xl px-3 h-10
                text-sm font-medium transition-all duration-150
                ${active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-foreground/70 hover:bg-sidebar-accent/50 hover:text-foreground"
                }
                ${isCollapsed ? "justify-center px-0 w-10 mx-auto" : ""}
              `}
            >
              <Icon className={`w-4.5 h-4.5 shrink-0 ${active ? "text-action" : "text-foreground/50 group-hover:text-foreground"}`} />
              {!isCollapsed && (
                <>
                  <span className="truncate">{label}</span>
                  {badge && (
                    <Badge className="ml-auto rounded-full bg-critical/10 text-critical border-0 hover:bg-critical/10 text-[10px] h-5 min-w-5 px-1.5">
                      {badge}
                    </Badge>
                  )}
                </>
              )}
            </Link>
          );

          return (
            <li key={href}>
              {isCollapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                  <TooltipContent
                    side="right"
                    className="
                      flex items-center gap-2
                      bg-popover text-popover-foreground
                      border border-border
                      shadow-md
                      px-2 py-1.5 rounded-md
                    "
                  >
                    {label}
                    {badge && (
                      <Badge className="rounded-full bg-critical/10 text-critical border-0 hover:bg-critical/10 text-[10px] h-5 min-w-5 px-1.5">
                        {badge}
                      </Badge>
                    )}
                  </TooltipContent>
                </Tooltip>
              ) : (
                linkContent
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <>
      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-overlay lg:hidden"
          onClick={onMobileClose}
        />
      )}

      {/* ── Mobile drawer — always expanded ── */}
      <aside
        className={`
          fixed left-0 top-0 z-50 h-screen w-70
          bg-sidebar border-r border-sidebar-border
          transition-transform duration-300 ease-in-out
          lg:hidden
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between h-16 px-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-action flex items-center justify-center shadow-md shadow-action/20 shrink-0">
                <ChefHat className="w-4.5 h-4.5 text-action-foreground" />
              </div>
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="text-lg font-bold font-display text-sidebar-foreground tracking-tight whitespace-nowrap">
                  MikroChop
                </span>
                <Badge className="rounded-full bg-premium/15 text-premium border border-premium/25 hover:bg-premium/15 text-[10px] px-1.5 py-0">
                  Admin
                </Badge>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onMobileClose}
              className="h-8 w-8 rounded-lg text-foreground/50 hover:text-foreground hover:bg-sidebar-accent/50"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <Separator className="bg-sidebar-border" />

          {/* Always pass false — mobile is never collapsed */}
          {renderNav(false)}

          <Separator className="bg-sidebar-border" />
          <div className="shrink-0 p-2">
            <div className="flex items-center gap-3 rounded-xl p-2 hover:bg-sidebar-accent/50 transition-colors cursor-pointer">
              <div className="w-8 h-8 rounded-lg bg-action/15 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-action">AO</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">Adewale O.</p>
                <p className="text-[11px] text-foreground/50 truncate">Super Admin</p>
              </div>
              <ThemeSwitcher />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-lg text-foreground/40 hover:text-critical hover:bg-critical/10 shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Sign out</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Desktop sidebar ── */}
      <aside
        className={`
          fixed left-0 top-0 z-40 h-screen
          bg-sidebar border-r border-sidebar-border
          transition-all duration-300 ease-in-out
          hidden lg:flex lg:flex-col
          ${collapsed ? "w-17" : "w-65"}
        `}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className={`flex items-center h-16 px-4 shrink-0 ${collapsed ? "justify-center" : "gap-3"}`}>
            <div className="w-9 h-9 rounded-xl bg-action flex items-center justify-center shadow-md shadow-action/20 shrink-0">
              <ChefHat className="w-4.5 h-4.5 text-action-foreground" />
            </div>
            {!collapsed && (
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="text-lg font-bold font-display text-sidebar-foreground tracking-tight whitespace-nowrap">
                  MikroChop
                </span>
                <Badge className="rounded-full bg-premium/15 text-premium border border-premium/25 hover:bg-premium/15 text-[10px] px-1.5 py-0">
                  Admin
                </Badge>
              </div>
            )}
          </div>

          <Separator className="bg-sidebar-border" />

          {/* Desktop respects collapsed state */}
          {renderNav(collapsed)}

          <Separator className="bg-sidebar-border" />

          {/* User footer */}
          <div className="shrink-0 p-2">
            <div className={`flex items-center gap-3 rounded-xl p-2 hover:bg-sidebar-accent/50 transition-colors cursor-pointer ${collapsed ? "justify-center" : ""}`}>
              <div className="w-8 h-8 rounded-lg bg-action/15 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-action">AO</span>
              </div>
              {!collapsed ? (
                <>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-sidebar-foreground truncate">Adewale O.</p>
                    <p className="text-[11px] text-foreground/50 truncate">Super Admin</p>
                  </div>
                  <ThemeSwitcher />
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg text-foreground/40 hover:text-critical hover:bg-critical/10 shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right">Sign out</TooltipContent>
                  </Tooltip>
                </>
              ) : (
                <ThemeSwitcher />
              )}
            </div>
          </div>
        </div>

        {/* ── Edge Toggle (Desktop only) ── */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onToggle}
              className={`
                hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 z-50
                h-10 w-5 items-center justify-center
                bg-sidebar-accent backdrop-blur-sm
                border border-l-0 border-sidebar-border
                rounded-r-xl rounded-l-none
                text-sidebar-foreground hover:text-action hover:bg-sidebar-accent/40
                transition-all duration-300
                ${collapsed ? "rotate-180" : ""}
              `}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right"
                      className="
                        flex items-center gap-2
                        bg-popover text-popover-foreground
                        border border-border
                        shadow-md
                        px-2 py-1.5 rounded-md
                      ">
            {collapsed ? "Expand" : "Collapse"}
          </TooltipContent>
        </Tooltip>
      </aside>
    </>
  );
}