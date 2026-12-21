"use client";

import Link from "next/link";
import { DesktopDropdown } from "./components/desktop-dropdown";
import { MobileDrawer } from "./components/mobile-drawer";
import { NAV_EXPLORE, NAV_BUSINESS } from "./lib/constants";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

const LOCATIONS = [
  { city: "Lagos", state: "Nigeria" },
  { city: "Abuja", state: "Nigeria" },
  { city: "Port Harcourt", state: "Nigeria" },
  { city: "Ibadan", state: "Nigeria" },
  { city: "Kano", state: "Nigeria" },
  { city: "Enugu", state: "Nigeria" },
];
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  MapPin,
  ShoppingBasket,
  Search,
  Compass,
  ChevronDown,
  Briefcase,
  Flame,
  Sun,
  Moon,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCart } from "../marketplace/_cart/cart-context";
import { ProfileMenu } from "../marketplace/_auth/profile-menu";
import { NotificationsMenu } from "../marketplace/_notifications/notifications-menu";
import { useSearch } from "../marketplace/_search/search-provider";
import { useIsSignedIn } from "@/lib/stores/auth-store";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [locationSearch, setLocationSearch] = useState("");
  const [selectedLocation, setSelectedLocation] = useState(LOCATIONS[0]);
  const pathname = usePathname();
  const { count: cartCount } = useCart();
  const { setOpen: setSearchOpen } = useSearch();

  // ── Theme — read from next-themes so the icon matches the real state.
  // Local useState was assuming "light" on first paint, which showed the Moon
  // icon even when the system preference was dark. Mount-gated to avoid SSR
  // hydration mismatch (resolvedTheme is undefined on the server).
  const { resolvedTheme, setTheme } = useTheme();
  const [themeMounted, setThemeMounted] = useState(false);
  useEffect(() => setThemeMounted(true), []);
  const isDark = themeMounted && resolvedTheme === "dark";
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  // ── Auth — drives which right-side controls render (no skeleton).
  const isSignedIn = useIsSignedIn();

  const filteredLocations = LOCATIONS.filter(
    (loc) =>
      loc.city.toLowerCase().includes(locationSearch.toLowerCase()) ||
      loc.state.toLowerCase().includes(locationSearch.toLowerCase())
  );


  const navLinkClass = (path: string) =>
    cn(
      "relative inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-semibold transition-all duration-150",
      pathname === path
        ? "text-foreground bg-secondary shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]"
        : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
    );

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-background border-b border-border/60 shadow-[0_1px_0_0_rgba(0,0,0,0.02),0_2px_8px_-4px_rgba(0,0,0,0.06)]">
      <nav className="mx-auto px-4 lg:px-6 h-14 flex items-center max-w-7xl">
        {/* LOGO */}
        <Link
          href="/"
          aria-label="Mikrochop home"
          className="flex items-center gap-2 shrink-0 group"
        >
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-foreground group-hover:bg-foreground/85 transition-colors">
            <span className="text-background font-black text-sm leading-none select-none">
              m
            </span>
          </div>
          <span className="font-bold text-lg tracking-tight text-foreground">
            mikrochop
          </span>
        </Link>

        {/* LOCATION - Dropdown selector */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              suppressHydrationWarning
              className="group hidden sm:flex items-center gap-1.5 ml-6 text-muted-foreground hover:text-foreground transition-colors"
            >
              <MapPin size={14} strokeWidth={2.25} className="text-foreground" />
              <span className="text-sm font-medium leading-none">{selectedLocation.city}, {selectedLocation.state}</span>
              <ChevronDown size={13} strokeWidth={2.5} className="transition-transform duration-150 group-data-[state=open]:rotate-180" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-2 rounded-xl shadow-[0_10px_30px_-10px_rgba(0,0,0,0.18),0_4px_12px_-6px_rgba(0,0,0,0.08)]">
            <div className="mb-2 flex h-9 items-center gap-1.5 rounded-lg bg-secondary ring-1 ring-inset ring-border/70 px-3 focus-within:ring-foreground/30 focus-within:bg-background transition-all">
              <Search size={13} strokeWidth={2.25} className="text-muted-foreground" />
              <input
                type="text"
                value={locationSearch}
                onChange={(e) => setLocationSearch(e.target.value)}
                placeholder="Search city or area..."
                className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>
            <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Cities
            </p>
            <div className="max-h-56 overflow-y-auto">
              {filteredLocations.map((loc) => {
                const isActive = selectedLocation.city === loc.city
                return (
                  <button
                    key={loc.city}
                    onClick={() => {
                      setSelectedLocation(loc);
                      setLocationSearch("");
                    }}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left transition-colors",
                      isActive ? "bg-secondary" : "hover:bg-secondary/60"
                    )}
                  >
                    <MapPin
                      size={13}
                      strokeWidth={2.25}
                      className={cn(
                        "mt-0.5 shrink-0",
                        isActive ? "text-foreground" : "text-muted-foreground"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{loc.city}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{loc.state}</p>
                    </div>
                    {isActive && (
                      <span className="mt-0.5 inline-flex items-center text-[10px] font-bold uppercase tracking-wider text-foreground">
                        Active
                      </span>
                    )}
                  </button>
                )
              })}
              {filteredLocations.length === 0 && (
                <p className="px-2 py-3 text-sm text-muted-foreground">No cities found</p>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* SEARCH BUTTON - Desktop — opens the command palette */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Open search (Cmd+K)"
          className={cn(
            "hidden md:flex items-center ml-4 min-w-0 flex-1 max-w-sm lg:max-w-md h-10 px-3.5 gap-2 rounded-xl",
            "bg-secondary text-foreground/70",
            "ring-1 ring-inset ring-border/70",
            "shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]",
            "transition-all duration-200",
            "hover:ring-foreground/15 hover:text-foreground",
            "active:scale-[0.995]"
          )}
        >
          <Search size={15} strokeWidth={2.25} className="shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-left text-[13px] text-muted-foreground">
            Search dishes, places...
          </span>
          <kbd className="hidden lg:inline-flex h-5 shrink-0 items-center gap-0.5 rounded-md bg-background/60 ring-1 ring-inset ring-border px-1.5 text-[10px] font-semibold text-muted-foreground tabular-nums">
            ⌘K
          </kbd>
        </button>

        {/* NAV LINKS - Desktop */}
        <div className="hidden lg:flex items-center gap-1 ml-4 mr-4">
          <DesktopDropdown
            label="Explore"
            items={NAV_EXPLORE}
            isActive={pathname.startsWith("/explore") || pathname.startsWith("/stores") || pathname.startsWith("/categories") || pathname.startsWith("/products")}
            icon={Compass}
          />

          <Link href="/popular" className={navLinkClass("/popular")}>
            <Flame size={13} strokeWidth={2.5} />
            Popular
          </Link>

          <DesktopDropdown
            label="For Business"
            items={NAV_BUSINESS}
            isActive={pathname.startsWith("/business")}
            icon={Briefcase}
          />
        </div>

        {/* RIGHT — Favorites, Sign in + Cart */}
        <div className="ml-auto flex items-center gap-1">
          {/* Mobile Search */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSearchOpen(true)}
            className="w-9 h-9 text-muted-foreground hover:text-foreground md:hidden"
            aria-label="Open search"
          >
            <Search size={18} />
          </Button>

          <div className="hidden lg:flex items-center gap-1">
            {/* Cart */}
            <Link
              href="/cart"
              className="relative inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-[13px] font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-150"
              aria-label={`View cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
            >
              <ShoppingBasket size={14} strokeWidth={2.25} />
              Cart
              {cartCount > 0 && (
                <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground tabular-nums shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Vertical divider */}
            <span className="mx-1 h-5 w-px bg-border" aria-hidden />

            {/* Notifications — signed-in only */}
            <NotificationsMenu />

            {/* Saved (Favorites) — signed-in only */}
            {isSignedIn && (
              <Link
                href="/favorites"
                aria-label="Saved"
                suppressHydrationWarning
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-150"
              >
                <Heart size={16} strokeWidth={2.25} />
              </Link>
            )}

            {/* Theme toggle — always shows an icon so the navbar slot doesn't
                appear empty before mount. Defaults to Moon (light-mode glyph)
                and silently swaps to Sun after next-themes resolves. */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              suppressHydrationWarning
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-150"
            >
              {themeMounted && isDark ? (
                <Sun size={15} strokeWidth={2.25} />
              ) : (
                <Moon size={15} strokeWidth={2.25} />
              )}
            </button>

            {/* Profile menu (or sign-in button when signed out) */}
            <div className="ml-1">
              <ProfileMenu />
            </div>
          </div>

          {/* Mobile Notifications */}
          <div className="lg:hidden">
            <NotificationsMenu />
          </div>

          {/* Mobile Favorites — hidden when signed in (accessible via menu) */}
          {!isSignedIn && (
            <Button
              variant="ghost"
              size="icon"
              className="w-9 h-9 text-muted-foreground hover:text-foreground lg:hidden"
              asChild
            >
              <Link href="/favorites" aria-label="Favorites">
                <Heart size={18} />
              </Link>
            </Button>
          )}

          {/* Mobile Cart */}
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="relative w-9 h-9 text-muted-foreground hover:text-foreground lg:hidden"
          >
            <Link
              href="/cart"
              aria-label={`View cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
            >
              <ShoppingBasket size={18} />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground ring-2 ring-background">
                  {cartCount}
                </span>
              )}
            </Link>
          </Button>

          {/* MOBILE TOGGLE */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen((o) => !o)}
            className="w-9 h-9 text-muted-foreground hover:text-foreground lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </Button>
        </div>
      </nav>

      {open && <MobileDrawer onClose={() => setOpen(false)} />}
    </header>
  );
}
