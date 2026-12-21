'use client';

import { useEffect, useRef, useState } from 'react';
import { useAtom } from 'jotai';
import { sidebarOpenAtom, sidebarMobileOpenAtom } from '@/lib/stores/ui-atoms';
import {
  useActiveTenant,
  useAuthStore,
  useTenantRole,
  type TenantMembership,
} from '@/lib/stores/auth-store';
import { canDo, NAV_SECTION_PERMISSION, NAV_ITEM_PERMISSION } from '@/lib/permissions';
import { motion, AnimatePresence } from 'framer-motion';
import {
  usePathname,
  useRouter,
} from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  UtensilsCrossed,
  Users,
  CalendarDays,
  Package,
  UserCog,
  Receipt,
  Star,
  Wallet,
  Settings,
  HelpCircle,
  MessageSquare,
  X,
  Armchair,
  PanelLeft,
  TrendingUp,
  Truck,
  Clock,
  Boxes,
  CreditCard,
  FolderTree,
  ChefHat,
  Check,
  Plus,
  ChevronsUpDown,
  MonitorPlay,
  Tablet,
  Tv,
  type LucideIcon,
} from "lucide-react";

// ═══════════════════════════════════════════════════════════════════════════════
// NAV TYPES + DATA
// ═══════════════════════════════════════════════════════════════════════════════

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
}

export interface NavSection {
  key: string;
  label: string;
  items: NavItem[];
}

export function buildNavSections(
  membership: TenantMembership | null,
): NavSection[] {
  const tenantConfig =
    (membership as any)?.tenant ?? membership ?? null;

  const hasDineIn = tenantConfig?.enableDineIn ?? true;

  return [
    {
      key: 'main',
      label: 'Main',
      items: [
        { label: 'Dashboard', href: '/dashboard',          icon: LayoutDashboard },
        { label: 'Analytics', href: '/dashboard/analytics', icon: TrendingUp },
      ],
    },
    {
      key: 'terminals',
      label: 'Terminals',
      items: [
        { label: 'POS',           href: '/pos',     icon: Tablet },
        { label: 'Kitchen board', href: '/display', icon: MonitorPlay },
        { label: 'Order queue',   href: '/queue',   icon: Tv },
      ],
    },
    {
      key: 'orders',
      label: 'Orders & Sales',
      items: [
        { label: 'Orders',   href: '/dashboard/orders',   icon: ShoppingCart },
        { label: 'Receipts', href: '/dashboard/receipts', icon: Receipt },
      ],
    },
    {
      key: 'menu',
      label: 'Menu & Catalog',
      items: [
        { label: 'Menu',       href: '/dashboard/menu',       icon: UtensilsCrossed },
        { label: 'Products',   href: '/dashboard/products',   icon: ChefHat },
        { label: 'Categories', href: '/dashboard/categories', icon: FolderTree },
      ],
    },
    {
      key: 'inventory',
      label: 'Inventory',
      items: [
        { label: 'Ingredients', href: '/dashboard/ingredients', icon: Package },
        { label: 'Suppliers',   href: '/dashboard/suppliers',   icon: Truck },
        { label: 'Stock Log',   href: '/dashboard/movements',   icon: Boxes },
      ],
    },
    ...(hasDineIn
      ? [
          {
            key: 'hospitality',
            label: 'Hospitality',
            items: [
              { label: 'Tables',       href: '/dashboard/tables',       icon: Armchair },
              { label: 'Reservations', href: '/dashboard/reservations', icon: CalendarDays },
            ],
          } satisfies NavSection,
        ]
      : []),
    {
      key: 'people',
      label: 'People',
      items: [
        { label: 'Customers', href: '/dashboard/customers', icon: Users },
        { label: 'Team',      href: '/dashboard/team',      icon: UserCog },
        { label: 'Schedule',  href: '/dashboard/schedule',  icon: Clock },
      ],
    },
    {
      key: 'finance',
      label: 'Finance',
      items: [
        { label: 'Expenses', href: '/dashboard/expenses', icon: Wallet },
        { label: 'Transactions', href: '/dashboard/payments', icon: CreditCard },
      ],
    },
    {
      key: 'feedback',
      label: 'Feedback',
      items: [
        { label: 'Reviews',  href: '/dashboard/reviews',  icon: Star },
        { label: 'Messages', href: '/dashboard/messages', icon: MessageSquare },
      ],
    },
    // Workspace is anchored to the bottom in the rendered sidebar but stays in
    // the data list so search / command palette can still find these routes.
    {
      key: 'workspace',
      label: 'Workspace',
      items: [
        { label: 'Settings', href: '/dashboard/settings', icon: Settings },
        { label: 'Support',  href: '/dashboard/support',  icon: HelpCircle },
      ],
    },
  ];
}

/** Flat list for breadcrumbs, command palette, search */
export function flatNavItems(membership: TenantMembership | null) {
  return buildNavSections(membership).flatMap((s) => s.items);
}

export const NAV_ITEMS = buildNavSections(null).flatMap((s) => s.items);
export const ALL_NAV = NAV_ITEMS;

// ═══════════════════════════════════════════════════════════════════════════════
// SIDEBAR
// ═══════════════════════════════════════════════════════════════════════════════

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useAtom(sidebarOpenAtom);
  const [mobileOpen, setMobileOpen] = useAtom(sidebarMobileOpenAtom);

  const membership = useActiveTenant();
  const role = useTenantRole();

  const sections = buildNavSections(membership)
    .map((section) => {
      // Filter individual items first using per-href overrides
      const visibleItems = section.items.filter((item) => {
        const itemPerm = NAV_ITEM_PERMISSION[item.href];
        if (itemPerm) return canDo(role, itemPerm);
        // Fall back to section-level permission
        const sectionPerm = NAV_SECTION_PERMISSION[section.key];
        if (sectionPerm) return canDo(role, sectionPerm);
        return true;
      });
      return { ...section, items: visibleItems };
    })
    .filter((section) => section.items.length > 0);

  // ── Active detection ────────────────────────────────────────────────
  const isActive = (href: string) => {
    if (href === '/dashboard')      return pathname === '/dashboard';
    if (href === '/dashboard/menu') return pathname === '/dashboard/menu';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const go = (href: string) => {
    router.push(href);
    setMobileOpen(false);
  };

  const expanded = open || mobileOpen;

  // ── Content (desktop + mobile) ──────────────────────────────────────
  // Rendered fresh per mount via a function — sharing one element instance
  // across the desktop + mobile asides makes React's key validation flag the
  // section list (it sees the same keyed children under two parents).
  const renderContent = () => (
    <div className="flex h-full flex-col select-none">
      <TenantChip
        expanded={expanded}
        membership={membership}
        go={go}
        onCloseMobile={mobileOpen ? () => setMobileOpen(false) : undefined}
      />

      {/* Scrollable nav. `scrollbar-gutter: stable both-edges` reserves
          6px gutters on both sides of the scroll area; combined with the
          NavLink's own `px-1.5` that puts every icon at x=12 from the
          sidebar's left edge — same as the tenant avatar above and the
          workspace icons below. Outer padding is deliberately 0 because
          the gutters already provide the inset. */}
      <nav
        className="flex-1 overflow-y-auto py-2 space-y-0.5 thin-scrollbar"
        style={{ scrollbarGutter: 'stable both-edges' }}
      >
        {sections.map((section) => (
          <SidebarSection
            key={section.key}
            section={section}
            expanded={expanded}
            isActive={isActive}
            onNavigate={go}
          />
        ))}
      </nav>

      {/* Pinned bottom: only the collapse toggle. Settings and Support live
          inside the scrollable nav above (under the Workspace section). */}
      <div className="border-t border-border py-2 px-1.5">
        <CollapseToggle
          expanded={expanded}
          onToggle={() => setOpen(!open)}
        />
      </div>
    </div>
  );

  // ── Render ──────────────────────────────────────────────────────────
  return (
    <>
      {/* Desktop */}
      <aside
        className={[
          'hidden lg:flex fixed inset-y-0 left-0 z-30 flex-col',
          'bg-background border-r border-border',
          'transition-[width] duration-300 ease-in-out',
          'overflow-hidden',
          // Width tightened from w-52 → w-48 to cut the dead space on the
          // right of nav rows. Layout's ml-* must stay in sync.
          open ? 'w-48' : 'w-14',
        ].join(' ')}
      >
        {renderContent()}
      </aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="sidebar-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden fixed inset-0 bg-overlay backdrop-blur-[2px] z-40"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            key="sidebar-mobile"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden fixed inset-y-0 left-0 w-60 z-50 flex flex-col bg-background border-r border-border shadow-2xl"
          >
            {renderContent()}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

// ───────────────────────────────────────────────────────────────────────
// Tenant chip + switcher popover
// ───────────────────────────────────────────────────────────────────────

function TenantChip({
  expanded,
  membership,
  go,
  onCloseMobile,
}: {
  expanded: boolean;
  membership: TenantMembership | null;
  go: (href: string) => void;
  /** When set, render an X-close button instead of the dropdown chevron. */
  onCloseMobile?: () => void;
}) {
  const tenants = useAuthStore((s) => s.tenants);
  const setActiveTenant = useAuthStore((s) => s.setActiveTenant);

  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  const tenantData = (membership as any)?.tenant ?? membership ?? null;
  const tenantName =
    tenantData?.name ?? membership?.name ?? 'Mikrochop';
  const tenantLogo =
    tenantData?.logo ?? membership?.logo ?? null;
  const tenantType =
    (tenantData?.businessType ?? membership?.businessType ?? 'restaurant')
      .toString()
      .toLowerCase()
      .replace(/_/g, ' ');

  const handleSwitch = (tenantId: string) => {
    if (tenantId !== membership?.tenantId) setActiveTenant(tenantId);
    setOpen(false);
  };

  return (
    <div className="relative border-b border-border" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={!expanded ? tenantName : undefined}
        className={[
          'group flex h-14 w-full items-center gap-3 outline-none transition-colors',
          'hover:bg-secondary',
          expanded ? 'px-3' : 'justify-center px-2',
        ].join(' ')}
      >
        {/* Avatar */}
        <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sidebar-primary">
          {tenantLogo ? (
            <img src={tenantLogo} alt="" className="h-7 w-7 rounded-lg object-cover" />
          ) : (
            <span className="font-black text-[11px] text-sidebar-primary-foreground">
              {tenantName.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        {expanded && (
          <>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-[13px] font-semibold leading-tight text-foreground">
                {tenantName}
              </p>
              <p className="truncate text-[10.5px] leading-tight text-foreground/40 capitalize">
                {tenantType}
              </p>
            </div>
            <ChevronsUpDown
              size={13}
              strokeWidth={2}
              className="shrink-0 text-foreground/40 group-hover:text-foreground/60"
            />
          </>
        )}
      </button>

      {/* Mobile-only X close button overlay (only used when this sidebar
          renders inside the mobile drawer). */}
      {onCloseMobile && expanded && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCloseMobile();
          }}
          aria-label="Close menu"
          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-foreground/40 hover:bg-secondary hover:text-foreground/70 transition-colors"
        >
          <X size={13} />
        </button>
      )}

      {/* Switcher popover */}
      <AnimatePresence>
        {open && expanded && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            role="menu"
            className="absolute left-2 right-2 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-border-subtle bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]"
          >
            <p className="px-3 pt-2.5 pb-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-text-disabled">
              Your stores
            </p>
            <ul className="px-1 pb-1">
              {tenants.map((t) => {
                const active = t.tenantId === membership?.tenantId;
                return (
                  <li key={t.tenantId}>
                    <button
                      type="button"
                      onClick={() => handleSwitch(t.tenantId)}
                      className={[
                        'flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors',
                        active
                          ? 'bg-hover text-text-primary'
                          : 'text-text-secondary hover:bg-hover hover:text-text-primary',
                      ].join(' ')}
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sunken">
                        {t.logo ? (
                          <img src={t.logo} alt="" className="h-7 w-7 rounded-lg object-cover" />
                        ) : (
                          <span className="text-[11px] font-bold text-text-secondary">
                            {t.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold leading-tight">{t.name}</p>
                        <p className="truncate text-[10.5px] leading-tight text-text-disabled capitalize">
                          {t.businessType?.toLowerCase().replace(/_/g, ' ')}
                        </p>
                      </div>
                      {active && (
                        <Check size={13} strokeWidth={2.5} className="shrink-0 text-text-primary" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-border-subtle p-1">
              <button
                type="button"
                onClick={() => {
                  go('/onboarding');
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sunken">
                  <Plus size={13} strokeWidth={2.5} className="text-text-disabled" />
                </div>
                <span className="text-[12.5px] font-semibold">Create a new store</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  go('/dashboard/settings');
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sunken">
                  <Settings size={13} strokeWidth={2.25} className="text-text-disabled" />
                </div>
                <span className="text-[12.5px] font-semibold">Store settings</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────────
// Collapse toggle — sits as the last row of the bottom workspace group so
// it shares the visual band with Settings / Help rather than standing alone.
// ───────────────────────────────────────────────────────────────────────

function CollapseToggle({
  expanded,
  onToggle,
}: {
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
      className={[
        'group relative flex w-full items-center gap-2.5 h-8 rounded-lg',
        'text-foreground/40 hover:text-foreground/70 hover:bg-secondary',
        'transition-colors duration-150 text-[12.5px] font-medium outline-none',
        'focus-visible:ring-2 focus-visible:ring-primary/40',
        expanded ? 'px-1.5' : 'justify-center px-0',
      ].join(' ')}
    >
      <PanelLeft size={14.5} strokeWidth={2} className="shrink-0" />
      {expanded && (
        <span className="flex-1 truncate text-left">Collapse</span>
      )}
    </button>
  );
}

// ───────────────────────────────────────────────────────────────────────
// Section + nav link
// ───────────────────────────────────────────────────────────────────────

function SidebarSection({
  section,
  expanded,
  isActive,
  onNavigate,
}: {
  section: NavSection;
  expanded: boolean;
  isActive: (href: string) => boolean;
  onNavigate: (href: string) => void;
}) {
  return (
    <div>
      {expanded ? (
        // px-1.5 sits the section label at the same x as the NavLink content
        // below it (nav pad 6 + label pad 6 = 12 from sidebar left).
        <p className="px-1.5 pt-3 pb-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-foreground/35">
          {section.label}
        </p>
      ) : (
        <div className="h-2" />
      )}
      {section.items.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          active={isActive(item.href)}
          expanded={expanded}
          onClick={() => onNavigate(item.href)}
        />
      ))}
    </div>
  );
}

function NavLink({
  item,
  active,
  expanded,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  expanded: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      title={!expanded ? item.label : undefined}
      className={[
        'group relative flex w-full items-center gap-2.5 h-8 rounded-lg',
        'transition-colors duration-150 text-[12.5px] font-medium outline-none',
        'focus-visible:ring-2 focus-visible:ring-primary/40',
        // px-1.5 (6px) puts the icon at x=12 from the sidebar's left edge,
        // matching the tenant chip avatar above and the workspace icons below.
        expanded ? 'px-1.5' : 'justify-center px-0',
        active
          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
          : 'text-foreground/70 hover:text-foreground hover:bg-secondary',
      ].join(' ')}
    >
      <Icon
        size={14.5}
        strokeWidth={active ? 2.5 : 2}
        className="shrink-0"
      />
      {expanded && <span className="flex-1 truncate text-left">{item.label}</span>}

      {/* Badge — full label inside; tiny dot when collapsed */}
      {expanded && item.badge != null && item.badge > 0 && (
        <span
          className={[
            'ml-auto rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
            active
              ? 'bg-sidebar-primary-foreground/15 text-sidebar-primary-foreground'
              : 'bg-critical/10 text-critical ring-1 ring-inset ring-critical/20',
          ].join(' ')}
        >
          {item.badge > 99 ? '99+' : item.badge}
        </span>
      )}
      {!expanded && item.badge != null && item.badge > 0 && (
        <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-critical" />
      )}

      {/* Collapsed-state tooltip — uses the native `title` attribute via the
          button's `title={item.label}` so we don't render anything outside
          the sidebar's box (which would force the document to horizontally
          scroll). The styled hover tooltip is gone. */}
    </button>
  );
}
