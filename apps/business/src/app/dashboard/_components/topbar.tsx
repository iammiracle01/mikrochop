// apps/business/src/app/dashboard/_components/topbar.tsx
'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useAtom }               from 'jotai';
import { sidebarMobileOpenAtom } from '@/lib/stores/ui-atoms';
import { useUser, useActiveTenant } from '@/lib/stores/auth-store';
import { useLogout }             from '@/lib/hooks/use-auth';
import { useRouter, usePathname } from 'next/navigation';
import { ThemeSwitcher }         from '@/components/theme/theme-switcher';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, LogOut, Search, X,
  Command, Settings, User, ChevronDown, Plus, ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import { ALL_NAV, NAV_ITEMS } from './sidebar';
import { NotificationBell } from './notification-bell';

// ─── Page titles & dynamic-segment naming ─────────────────────────

const pageTitles: Record<string, string> = {
  '/dashboard':              'Dashboard',
  '/dashboard/overview':     'Analytics',
  '/dashboard/orders':       'Orders',
  '/dashboard/products':     'Products',
  '/dashboard/menu':         'Menu',
  '/dashboard/categories':   'Categories',
  '/dashboard/customers':    'Customers',
  '/dashboard/tables':       'Tables',
  '/dashboard/reservations': 'Reservations',
  '/dashboard/inventory':    'Inventory',
  '/dashboard/ingredients':  'Ingredients',
  '/dashboard/suppliers':    'Suppliers',
  '/dashboard/movements':    'Stock Log',
  '/dashboard/team':         'Team',
  '/dashboard/schedule':     'Schedule',
  '/dashboard/reviews':      'Reviews',
  '/dashboard/expenses':     'Expenses',
  '/dashboard/receipts':     'Receipts',
  '/dashboard/payments':     'Payments',
  '/dashboard/settings':     'Settings',
  '/dashboard/support':      'Support',
};

const DYNAMIC_SEGMENT_LABELS: Record<string, string> = {
  products:     'Product',
  categories:   'Category',
  customers:    'Customer',
  orders:       'Order',
  reservations: 'Reservation',
  tables:       'Table',
  team:         'Teammate',
  schedule:     'Shift',
  suppliers:    'Supplier',
  ingredients:  'Ingredient',
  staff:        'Staff member',
  expenses:     'Expense',
  receipts:     'Receipt',
  inventory:    'Inventory item',
};

// ─── Quick actions for the command palette ───────────────────────

function findNavIcon(label: string): LucideIcon {
  return NAV_ITEMS.find((n) => n.label === label)?.icon ?? Search;
}

const QUICK_ACTIONS = [
  { label: 'Create new order', href: '/dashboard/orders?action=new',    navLabel: 'Orders'    },
  { label: 'Add menu item',    href: '/dashboard/menu?action=new',      navLabel: 'Menu'      },
  { label: 'Add customer',     href: '/dashboard/customers?action=new', navLabel: 'Customers' },
  { label: 'Record expense',   href: '/dashboard/expenses?action=new',  navLabel: 'Expenses'  },
];

interface SearchResult {
  label: string;
  href:  string;
  icon:  LucideIcon;
  type:  'page' | 'action';
}

// ─── Topbar ───────────────────────────────────────────────────────

export function Topbar() {
  const [, setMobileOpen] = useAtom(sidebarMobileOpenAtom);
  const user     = useUser();
  const tenant   = useActiveTenant();
  const logout   = useLogout();
  const router   = useRouter();
  const pathname = usePathname();

  // ── Search ────────────────────────────────────────────────────
  const [searchOpen, setSearchOpen]       = useState(false);
  const [searchQuery, setSearchQuery]     = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ── User menu ────────────────────────────────────────────────
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // ── Page identity ────────────────────────────────────────────
  // Breadcrumbs only render when the path has 3+ meaningful segments
  // (`/dashboard/orders/[id]` and deeper). Top-level pages just show the
  // page title, big and clean.
  const segments = pathname.split('/').filter(Boolean);
  const showBreadcrumbs = segments.length > 2;

  const breadcrumbs = segments.map((seg, i) => {
    const href = `/${segments.slice(0, i + 1).join('/')}`;
    const prevSegment = segments[i - 1];
    const label = pageTitles[href] ?? formatPathSegment(seg, prevSegment);
    return { label, href, isLast: i === segments.length - 1 };
  });

  const pageTitle =
    pageTitles[pathname] ??
    breadcrumbs[breadcrumbs.length - 1]?.label ??
    'Dashboard';

  // ── Initials
  const initials = user
    ? `${user.firstName.charAt(0)}${(user.lastName ?? '').charAt(0)}`.toUpperCase()
    : '??';

  // ── Search results
  const searchResults: SearchResult[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length === 0) return [];

    const pages: SearchResult[] = ALL_NAV
      .filter((item) => item.label.toLowerCase().includes(q))
      .map((item) => ({
        label: item.label,
        href:  item.href,
        icon:  item.icon,
        type:  'page' as const,
      }));

    const actions: SearchResult[] = QUICK_ACTIONS
      .filter((a) => a.label.toLowerCase().includes(q))
      .map((a) => ({
        label: a.label,
        href:  a.href,
        icon:  findNavIcon(a.navLabel),
        type:  'action' as const,
      }));

    return [...pages, ...actions];
  }, [searchQuery]);

  const pageResults   = searchResults.filter((r) => r.type === 'page');
  const actionResults = searchResults.filter((r) => r.type === 'action');

  // ── Cmd+K shortcut
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setUserMenuOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // ── Focus input on open
  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => searchInputRef.current?.focus(), 50);
    setSearchQuery('');
    setSelectedIndex(0);
    return () => clearTimeout(t);
  }, [searchOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  // ── Close user menu on outside click
  useEffect(() => {
    if (!userMenuOpen) return;
    function onClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [userMenuOpen]);

  const navigateTo = useCallback(
    (href: string) => {
      router.push(href);
      setSearchOpen(false);
    },
    [router],
  );

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((i) => (i < searchResults.length - 1 ? i + 1 : 0));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((i) => (i > 0 ? i - 1 : searchResults.length - 1));
          break;
        case 'Enter':
          e.preventDefault();
          if (searchResults[selectedIndex]) {
            navigateTo(searchResults[selectedIndex].href);
          }
          break;
      }
    },
    [searchResults, selectedIndex, navigateTo],
  );

  return (
    <>
      {/* ── Header bar ──────────────────────────────────────────
          h-14 to match the tenant chip; solid bg-sidebar so the topbar and
          the sidebar's top read as one continuous horizontal band with no
          colour seam between them. */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 sm:px-6">

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary hover:bg-hover transition-colors"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>

        {/* Page identity */}
        <div className="min-w-0 flex-1">
          {showBreadcrumbs ? (
            // Nested route — breadcrumbs trail
            <nav
              className="flex items-center gap-1.5 min-w-0"
              aria-label="Breadcrumbs"
            >
              {breadcrumbs.map(({ label, href, isLast }, i) => (
                <div key={`${label}-${i}`} className="flex items-center gap-1.5 min-w-0">
                  {i > 0 && (
                    <ChevronRight
                      size={13}
                      strokeWidth={2}
                      className="shrink-0 text-text-disabled/50"
                    />
                  )}
                  {isLast ? (
                    <span className="font-display text-[18px] font-bold tracking-tight text-text-primary truncate">
                      {label}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => router.push(href)}
                      className="text-[13px] font-medium text-text-tertiary hover:text-text-primary transition-colors truncate"
                    >
                      {label}
                    </button>
                  )}
                </div>
              ))}
            </nav>
          ) : (
            // Top-level — just the page title, set in display font
            <h1 className="font-display text-[20px] font-extrabold tracking-tight text-text-primary truncate">
              {pageTitle}
            </h1>
          )}
        </div>

        {/* Search — desktop */}
        <button
          onClick={() => setSearchOpen(true)}
          className="hidden sm:flex h-9 w-60 items-center gap-2.5 rounded-lg border border-sidebar-border bg-sunken/60 px-3 text-text-disabled hover:bg-hover hover:border-border-default transition-all group"
        >
          <Search
            size={13.5}
            strokeWidth={2.25}
            className="shrink-0 group-hover:text-text-secondary transition-colors"
          />
          <span className="text-[12.5px] truncate flex-1 text-left">Search…</span>
          <kbd className="hidden md:inline-flex items-center gap-0.5 rounded-md border border-sidebar-border bg-sidebar px-1.5 py-0.5 text-[10px] font-semibold text-text-disabled shrink-0">
            <Command size={9.5} />K
          </kbd>
        </button>

        {/* Search — mobile */}
        <button
          onClick={() => setSearchOpen(true)}
          className="sm:hidden flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary hover:bg-hover transition-colors"
          aria-label="Search"
        >
          <Search size={17} />
        </button>

        {/* Theme switcher */}
        <ThemeSwitcher />

        {/* Notifications */}
        <NotificationBell />

        {/* User menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            className="flex h-9 items-center gap-2 rounded-lg px-1 hover:bg-hover transition-colors sm:px-2"
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-foreground ring-2 ring-border">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={`${user.firstName} ${user.lastName}`}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span className="text-[10.5px] font-bold">{initials}</span>
              )}
            </div>

            <div className="hidden sm:block text-left leading-tight min-w-0">
              <p className="truncate text-[12px] font-semibold text-text-primary max-w-[7rem]">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="truncate text-[10px] capitalize text-text-disabled">
                {tenant?.role?.toLowerCase() ?? 'owner'}
              </p>
            </div>

            <ChevronDown
              size={12}
              className={[
                'hidden sm:block text-text-disabled transition-transform duration-200',
                userMenuOpen ? 'rotate-180' : '',
              ].join(' ')}
            />
          </button>

          {/* Dropdown */}
          <AnimatePresence>
            {userMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-border-subtle bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]"
                role="menu"
              >
                <div className="px-4 py-3.5 border-b border-border-subtle">
                  <p className="font-display text-[14px] font-bold tracking-tight text-text-primary truncate">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-text-tertiary truncate">
                    {user?.email}
                  </p>
                </div>

                <div className="py-1.5">
                  <DropdownItem
                    icon={User}
                    label="My profile"
                    onClick={() => {
                      router.push('/dashboard/settings?tab=profile');
                      setUserMenuOpen(false);
                    }}
                  />
                  <DropdownItem
                    icon={Settings}
                    label="Store settings"
                    onClick={() => {
                      router.push('/dashboard/settings');
                      setUserMenuOpen(false);
                    }}
                  />
                </div>

                <div className="border-t border-border-subtle py-1.5">
                  <DropdownItem
                    icon={LogOut}
                    label={logout.isPending ? 'Signing out…' : 'Sign out'}
                    onClick={() => {
                      logout.mutate();
                      setUserMenuOpen(false);
                    }}
                    variant="danger"
                    disabled={logout.isPending}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* ── Command palette ────────────────────────────────────── */}
      <AnimatePresence>
        {searchOpen && (
          <>
            <motion.div
              key="search-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50"
              onClick={() => setSearchOpen(false)}
            />

            <motion.div
              key="search-modal"
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-[15%] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2"
              role="dialog"
              aria-label="Search"
            >
              <div className="overflow-hidden rounded-2xl border border-border-subtle bg-elevated shadow-2xl shadow-black/20">
                <div className="flex h-12 items-center gap-3 border-b border-border-subtle px-4">
                  <Search size={16} className="shrink-0 text-text-disabled" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search pages, actions…"
                    className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-disabled outline-none"
                    role="combobox"
                    aria-expanded={searchResults.length > 0}
                    aria-autocomplete="list"
                  />
                  <button
                    onClick={() => setSearchOpen(false)}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-text-disabled hover:bg-hover hover:text-text-secondary transition-colors"
                    aria-label="Close search"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto thin-scrollbar" role="listbox">
                  {searchQuery.trim().length === 0 ? (
                    <div className="p-2">
                      <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-text-disabled">
                        Quick navigation
                      </p>
                      {ALL_NAV.slice(0, 6).map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.href}
                            onClick={() => navigateTo(item.href)}
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
                            role="option"
                            aria-selected={false}
                          >
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sunken">
                              <Icon size={13} className="text-text-disabled" />
                            </div>
                            <span className="text-[13px]">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="py-10 text-center space-y-2">
                      <Search size={20} className="mx-auto text-text-disabled/40" />
                      <p className="text-sm text-text-disabled">
                        No results for &ldquo;{searchQuery}&rdquo;
                      </p>
                    </div>
                  ) : (
                    <div className="p-2 space-y-1">
                      {pageResults.length > 0 && (
                        <div>
                          <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-text-disabled">
                            Pages
                          </p>
                          {pageResults.map((result, i) => (
                            <SearchResultItem
                              key={result.href}
                              result={result}
                              isSelected={selectedIndex === i}
                              onClick={() => navigateTo(result.href)}
                            />
                          ))}
                        </div>
                      )}

                      {actionResults.length > 0 && (
                        <div>
                          <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-text-disabled">
                            Quick actions
                          </p>
                          {actionResults.map((result, i) => (
                            <SearchResultItem
                              key={result.href}
                              result={result}
                              isSelected={selectedIndex === pageResults.length + i}
                              onClick={() => navigateTo(result.href)}
                              actionIcon
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="border-t border-border-subtle px-4 py-2">
                  <div className="flex items-center gap-4 text-[10px] text-text-disabled">
                    <span className="flex items-center gap-1">
                      <kbd className="rounded border border-border-subtle bg-sunken px-1 py-0.5 font-mono text-[9px]">↑↓</kbd>
                      navigate
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className="rounded border border-border-subtle bg-sunken px-1 py-0.5 font-mono text-[9px]">↵</kbd>
                      select
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className="rounded border border-border-subtle bg-sunken px-1 py-0.5 font-mono text-[9px]">esc</kbd>
                      close
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Search result item ───────────────────────────────────────────

function SearchResultItem({
  result,
  isSelected,
  onClick,
  actionIcon = false,
}: {
  result:      SearchResult;
  isSelected:  boolean;
  onClick:     () => void;
  actionIcon?: boolean;
}) {
  const Icon = result.icon;
  return (
    <button
      onClick={onClick}
      className={[
        'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors',
        isSelected
          ? 'bg-primary text-primary-foreground'
          : 'text-text-secondary hover:bg-hover hover:text-text-primary',
      ].join(' ')}
      role="option"
      aria-selected={isSelected}
    >
      <div
        className={[
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
          isSelected ? 'bg-background/15' : 'bg-sunken',
        ].join(' ')}
      >
        {actionIcon ? (
          <Plus size={13} className={isSelected ? 'text-primary-foreground' : 'text-text-disabled'} />
        ) : (
          <Icon size={13} className={isSelected ? 'text-primary-foreground' : 'text-text-disabled'} />
        )}
      </div>
      <span className="flex-1 text-[13px]">{result.label}</span>
      {isSelected && (
        <span className="text-[10px] text-primary-foreground/70">↵</span>
      )}
    </button>
  );
}

// ─── Dropdown item ────────────────────────────────────────────────

function DropdownItem({
  icon: Icon,
  label,
  onClick,
  variant = 'default',
  disabled = false,
}: {
  icon:      LucideIcon;
  label:     string;
  onClick:   () => void;
  variant?:  'default' | 'danger';
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        'flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] transition-colors',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variant === 'danger'
          ? 'text-critical hover:bg-critical/5'
          : 'text-text-secondary hover:bg-hover hover:text-text-primary',
      ].join(' ')}
      role="menuitem"
    >
      <Icon size={14} strokeWidth={2.25} className="shrink-0" />
      <span>{label}</span>
    </button>
  );
}

function formatPathSegment(segment: string, prevSegment?: string) {
  const decoded = decodeURIComponent(segment);
  if (/^[a-z0-9]{12,}$/i.test(decoded) || decoded.includes('_')) {
    if (prevSegment && DYNAMIC_SEGMENT_LABELS[prevSegment]) {
      return `${DYNAMIC_SEGMENT_LABELS[prevSegment]} details`;
    }
    return 'Details';
  }
  return decoded.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}
