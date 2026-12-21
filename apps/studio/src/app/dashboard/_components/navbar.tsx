// app/_components/navbar.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import {
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  Command,
  User,
  Settings,
  LogOut,
  Shield,
  ChevronRight,
  Sparkles,
  X,
  Building2,
  Users,
  ShoppingCart,
  BarChart3,
  FileText,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import { useUser }    from "@/lib/stores/auth-store";
import { useLogout }  from "@/lib/hooks/use-auth";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/tenants": "Tenants",
  "/dashboard/users": "Users",
  "/dashboard/orders": "Orders",
  "/dashboard/inventory": "Inventory",
  "/dashboard/transactions": "Transactions",
  "/dashboard/marketing": "Marketing",
  "/dashboard/inquiries": "Inquiries",
  "/dashboard/audit-logs": "Audit Logs",
  "/dashboard/analytics": "Analytics",
  "/dashboard/notifications": "Notifications",
  "/dashboard/support": "Support Tickets",
  "/dashboard/roles": "Roles & Access",
  "/dashboard/settings": "Settings",
  "/dashboard/help": "Help",
  "/dashboard/team": "Team",
  "/dashboard/receipts": "Receipts",
  "/dashboard/reviews": "Reviews",
  "/dashboard/suppliers": "Suppliers",
};

const searchablePages = [
  { label: "Overview", href: "/dashboard", icon: BarChart3, group: "Pages" },
  { label: "Tenants", href: "/dashboard/tenants", icon: Building2, group: "Pages" },
  { label: "Users", href: "/dashboard/users", icon: Users, group: "Pages" },
  { label: "Orders", href: "/dashboard/orders", icon: ShoppingCart, group: "Pages" },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3, group: "Pages" },
  { label: "Audit Logs", href: "/dashboard/audit-logs", icon: FileText, group: "System" },
  { label: "Settings", href: "/dashboard/settings", icon: Settings, group: "System" },
];

interface NavbarProps {
  collapsed: boolean;
  onMobileOpen: () => void;
}

export function Navbar({ collapsed, onMobileOpen }: NavbarProps) {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const user   = useUser();
  const logout = useLogout();

  const initials  = user ? `${user.firstName[0]}${(user.lastName ?? '')[0] ?? ''}`.toUpperCase() : "AD";
  const fullName  = user ? `${user.firstName} ${user.lastName ?? ''}`.trim() : "Admin";
  const shortName = user ? `${user.firstName} ${(user.lastName ?? '')[0] ?? ''}.`.trim() : "Admin";

  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((seg, i) => {
    const href = "/" + segments.slice(0, i + 1).join("/");
    const label = pageTitles[href] ?? seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
    return { label, href, isLast: i === segments.length - 1 };
  });

  // ⌘K shortcut
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      setSearchOpen((prev) => !prev);
    }
    if (e.key === "Escape") {
      setSearchOpen(false);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Reset query on close
  useEffect(() => {
    if (!searchOpen) setSearchQuery("");
  }, [searchOpen]);

  // Filter results
  const filteredResults = searchQuery
    ? searchablePages.filter((p) =>
        p.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : searchablePages;

  const groupedResults = filteredResults.reduce<Record<string, typeof searchablePages>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {});

  return (
    <>
      <header
        className={`
          fixed top-0 right-0 z-30 h-16
          flex items-center justify-between gap-4
          bg-sidebar/80 backdrop-blur-xl
          border-b border-sidebar-border
          px-4 sm:px-6 transition-all duration-300
          left-0
          ${collapsed ? "lg:left-17" : "lg:left-65"}
        `}
      >
        {/* ── Left section ── */}
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={onMobileOpen}
            className="lg:hidden h-9 w-9 rounded-xl text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 shrink-0"
          >
            <Menu className="w-5 h-5" />
          </Button>

          <nav className="flex items-center gap-1 min-w-0">
            {breadcrumbs.map(({ label, isLast }, i) => (
              <div key={i} className="flex items-center gap-1 min-w-0">
                {i > 0 && (
                  <ChevronRight className="w-3.5 h-3.5 text-sidebar-foreground/30 shrink-0" />
                )}
                <span
                  className={`
                    text-sm truncate
                    ${isLast
                      ? "font-semibold text-sidebar-foreground font-display"
                      : "text-sidebar-foreground/50 hidden sm:block"
                    }
                  `}
                >
                  {label}
                </span>
              </div>
            ))}

            <Badge className="hidden sm:inline-flex ml-2 rounded-full bg-growth/10 text-growth border-0 hover:bg-growth/10 text-[10px] h-5 px-1.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-growth animate-pulse mr-1" />
              Live
            </Badge>
          </nav>
        </div>

        {/* ── Right section ── */}
        <div className="flex items-center gap-1 shrink-0">

          {/* Search trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="
              flex items-center gap-2.5 h-9 rounded-xl px-3
              min-w-35 sm:min-w-50 md:min-w-65
              bg-sidebar-accent/40 border border-sidebar-border/60
              hover:bg-sidebar-accent/60 hover:border-sidebar-border
              text-sidebar-foreground/40 hover:text-sidebar-foreground/60
              transition-all duration-150 cursor-pointer
            "
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="text-sm flex-1 text-left truncate">Search…</span>
            <kbd className="hidden sm:inline-flex h-5 items-center gap-0.5 rounded-md border border-sidebar-border bg-sidebar px-1.5 text-[10px] font-mono text-sidebar-foreground/35 shrink-0">
              <Command className="w-2.5 h-2.5" />K
            </kbd>
          </button>

          <Separator orientation="vertical" className="h-6 bg-sidebar-border mx-1 hidden sm:block" />

          {/* Theme toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              >
                <Sun className="w-4 h-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute w-4 h-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Toggle theme</TooltipContent>
          </Tooltip>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 relative"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-critical ring-2 ring-sidebar" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-80 rounded-2xl p-0 bg-popover border-border shadow-lg"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <span className="text-sm font-semibold font-display text-popover-foreground">Notifications</span>
                <Badge className="rounded-full bg-critical/10 text-critical border-0 hover:bg-critical/10 text-[10px] h-5 px-1.5">
                  3 new
                </Badge>
              </div>

              <div className="max-h-72 overflow-y-auto">
                {[
                  { title: "New tenant registered", desc: "Mama's Kitchen joined the platform", time: "2 min ago", unread: true },
                  { title: "Tenant deactivated a store", desc: "Iya Basira paused their storefront", time: "18 min ago", unread: true },
                  { title: "Support ticket escalated", desc: "Ticket #1042 needs admin attention", time: "1 hr ago", unread: true },
                  { title: "System update complete", desc: "v2.4.1 deployed successfully", time: "3 hrs ago", unread: false },
                ].map((n, i) => (
                  <div
                    key={i}
                    className="flex gap-3 px-4 py-3 hover:bg-accent cursor-pointer transition-colors border-b border-border last:border-0"
                  >
                    <div className="mt-1.5 shrink-0">
                      {n.unread ? (
                        <span className="block w-2 h-2 rounded-full bg-action" />
                      ) : (
                        <span className="block w-2 h-2" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm truncate ${n.unread ? "font-medium text-popover-foreground" : "text-muted-foreground"}`}>
                        {n.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{n.desc}</p>
                      <p className="text-[11px] text-muted-foreground/60 mt-1">{n.time}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-border px-4 py-2.5">
                <Button
                  variant="ghost"
                  className="w-full h-8 rounded-xl text-xs text-action hover:text-action hover:bg-action/10 font-medium"
                >
                  View all notifications
                </Button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <Separator orientation="vertical" className="h-6 bg-sidebar-border mx-1 hidden sm:block" />

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-9 gap-2 rounded-xl px-2 hover:bg-sidebar-accent/50"
              >
                <Avatar className="h-7 w-7 rounded-lg">
                  <AvatarFallback className="rounded-lg bg-action/15 text-action text-xs font-bold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:block text-sm font-medium text-sidebar-foreground">{shortName}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-64 rounded-2xl p-0 bg-popover border-border shadow-lg"
            >
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 rounded-xl">
                    <AvatarFallback className="rounded-xl bg-action/15 text-action text-sm font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-popover-foreground truncate">{fullName}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <Badge className="rounded-full bg-premium/10 text-premium border border-premium/20 hover:bg-premium/10 text-[10px] h-5 px-2 gap-1">
                    <Shield className="w-2.5 h-2.5" />
                    Platform Admin
                  </Badge>
                  <Badge className="rounded-full bg-growth/10 text-growth border-0 hover:bg-growth/10 text-[10px] h-5 px-2 gap-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    Active
                  </Badge>
                </div>
              </div>

              <div className="p-1.5">
                <DropdownMenuGroup>
                  <DropdownMenuItem className="rounded-xl h-9 gap-3 px-3 cursor-pointer">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="text-popover-foreground">Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="rounded-xl h-9 gap-3 px-3 cursor-pointer">
                    <Settings className="w-4 h-4 text-muted-foreground" />
                    <span className="text-popover-foreground">Settings</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="mx-1.5" />

                <DropdownMenuItem
                  className="rounded-xl h-9 gap-3 px-3 cursor-pointer text-critical focus:text-critical focus:bg-critical/10"
                  onClick={() => logout.mutate()}
                  disabled={logout.isPending}
                >
                  <LogOut className="w-4 h-4" />
                  <span>{logout.isPending ? "Signing out…" : "Sign out"}</span>
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* ── Search overlay ── */}

      {searchOpen && (
        <div
          className="fixed inset-0 z-100 bg-overlay px-4"
          onMouseDown={() => setSearchOpen(false)}
        >
          {/* Search panel wrapper */}
          <div className="flex justify-center pt-[15vh]">
            <div
              className="w-full max-w-140 bg-popover border border-border rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {/* Input row */}
              <div className="flex items-center gap-3 px-4 h-14 border-b border-border">
                <Search className="w-5 h-5 text-muted-foreground shrink-0" />

                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tenants, users, orders…"
                  className="flex-1 bg-transparent text-sm text-popover-foreground placeholder:text-muted-foreground/50 outline-none"
                />

                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-popover-foreground hover:bg-accent transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  onClick={() => setSearchOpen(false)}
                  className="h-6 rounded-md flex items-center justify-center border border-border bg-muted px-1.5 text-[11px] font-mono text-muted-foreground hover:text-popover-foreground transition-colors"
                >
                  ESC
                </button>
              </div>

              {/* Results */}
              <div className="max-h-90 overflow-y-auto">
                {Object.keys(groupedResults).length > 0 ? (
                  Object.entries(groupedResults).map(([group, items]) => (
                    <div key={group} className="py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-4 pb-1.5">
                        {group}
                      </p>

                      {items.map(({ label, href, icon: Icon }) => (
                        <button
                          key={href}
                          onClick={() => setSearchOpen(false)}
                          className="
                            flex items-center gap-3 w-full px-4 py-2.5
                            hover:bg-accent text-left transition-colors
                            group cursor-pointer
                          "
                        >
                          <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0 group-hover:bg-action/10">
                            <Icon className="w-4 h-4 text-muted-foreground group-hover:text-action" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-popover-foreground truncate">
                              {label}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {href}
                            </p>
                          </div>

                          <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground shrink-0" />
                        </button>
                      ))}
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                      <Search className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-medium text-popover-foreground mb-1">
                      No results found
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Try searching for something else
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center gap-4 px-4 py-2.5 border-t border-border bg-muted/30">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <kbd className="h-5 min-w-5 inline-flex items-center justify-center rounded border border-border bg-popover px-1 font-mono text-[10px]">
                    ↑
                  </kbd>
                  <kbd className="h-5 min-w-5 inline-flex items-center justify-center rounded border border-border bg-popover px-1 font-mono text-[10px]">
                    ↓
                  </kbd>
                  <span>Navigate</span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <kbd className="h-5 min-w-5 inline-flex items-center justify-center rounded border border-border bg-popover px-1 font-mono text-[10px]">
                    ↵
                  </kbd>
                  <span>Open</span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <kbd className="h-5 min-w-5 inline-flex items-center justify-center rounded border border-border bg-popover px-1 font-mono text-[10px]">
                    esc
                  </kbd>
                  <span>Close</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}