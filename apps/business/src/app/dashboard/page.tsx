'use client';

/**
 * Vendor dashboard home — first thing the owner sees after sign-in.
 *
 * Editorial direction (same as the rest of the chrome): a big greeting,
 * restrained KPI cards, a recent-orders feed, and a quick-actions column.
 * Single growth accent for the primary actions; status tones (critical /
 * growth) reserved for genuinely status-y signals like "low stock" or "up
 * X% vs daily average". No rainbow.
 */

import { useMemo, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChefHat,
  CheckCircle2,
  Clock,
  type LucideIcon,
  Package,
  Plus,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  Users,
  UtensilsCrossed,
  Wallet,
  XCircle,
} from 'lucide-react';

import { useActiveTenant } from '@/lib/stores/auth-store';
import { useBootstrap, useActivity } from '@/lib/hooks/use-dashboard';
import { formatCurrency } from '@/lib/utils/format';
import { cn } from '@/lib/utils';
import { SetupChecklist } from './_components/setup-checklist';

// ─── Status maps ──────────────────────────────────────────────────

const ORDER_STATUS: Record<string, { label: string; tone: 'pending' | 'active' | 'done' | 'bad'; icon: LucideIcon }> = {
  PENDING:   { label: 'Pending',   tone: 'pending', icon: Clock        },
  CONFIRMED: { label: 'Confirmed', tone: 'active',  icon: BadgeCheck   },
  PREPARING: { label: 'Preparing', tone: 'active',  icon: ChefHat      },
  READY:     { label: 'Ready',     tone: 'done',    icon: CheckCircle2 },
  COMPLETED: { label: 'Completed', tone: 'done',    icon: CheckCircle2 },
  CANCELLED: { label: 'Cancelled', tone: 'bad',     icon: XCircle      },
};

const ORDER_TYPE_LABELS: Record<string, string> = {
  DINE_IN:  'Dine-in',
  TAKEAWAY: 'Takeaway',
};

const STATUS_TONE: Record<'pending' | 'active' | 'done' | 'bad', string> = {
  pending: 'text-attention bg-attention-muted',
  active:  'text-text-primary bg-sunken',
  done:    'text-growth bg-growth-muted',
  bad:     'text-critical bg-critical/10',
};

// ═══════════════════════════════════════════════════════════════════
// PAGE
// ═══════════════════════════════════════════════════════════════════

export default function DashboardPage() {
  const router     = useRouter();
  const membership = useActiveTenant();
  const { data, isLoading } = useBootstrap();

  const stats   = data?.dashboard;
  const profile = data?.profile;
  const tenantName =
    profile?.name ?? (membership as any)?.tenant?.name ?? 'there';
  const firstName = tenantName.split(' ')[0];

  const nav = (href: string) => router.push(href);

  const hour     = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // ── Computed metrics ──────────────────────────────────────────
  const avgOrderValue = useMemo(() => {
    if (!stats || stats.today.orders === 0) return null;
    return stats.today.revenue / stats.today.orders;
  }, [stats]);

  const revenueVsAvg = useMemo(() => {
    if (!stats) return null;
    const day = new Date().getDate();
    if (day <= 1 || stats.month.revenue === 0) return null;
    const avg = stats.month.revenue / day;
    return avg === 0 ? null : Math.round(((stats.today.revenue - avg) / avg) * 100);
  }, [stats]);

  const monthPct = useMemo(() => {
    const d     = new Date();
    const total = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return Math.round((d.getDate() / total) * 100);
  }, []);

  const pending  = stats?.pendingOrders       ?? 0;
  const lowStock = stats?.lowStockIngredients ?? 0;

  const activityQ = useActivity(12);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">

      {/* ── Greeting + status pills ───────────────────────────────── */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month:   'long',
              day:     'numeric',
            })}
          </p>
          {isLoading ? (
            <>
              <div className="h-9 w-64 animate-pulse rounded-lg bg-sunken" />
              <div className="h-4 w-48 animate-pulse rounded bg-sunken" />
            </>
          ) : (
            <>
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-text-primary sm:text-[34px]">
                {greeting}, {firstName} <span aria-hidden>👋</span>
              </h1>
              <p className="text-[13px] text-text-secondary">
                Here's what's happening today at {tenantName}.
              </p>
            </>
          )}
        </div>

        {!isLoading && (
          <div className="flex flex-wrap items-center gap-2">
            {pending > 0 && (
              <StatusPill
                onClick={() => nav('/dashboard/orders?status=PENDING')}
                icon={<PulseDot tone="attention" />}
                label={`${pending} pending`}
                tone="attention"
              />
            )}
            {lowStock > 0 && (
              <StatusPill
                onClick={() => nav('/dashboard/ingredients')}
                icon={<AlertTriangle size={11} strokeWidth={2.5} />}
                label={`${lowStock} low stock`}
                tone="critical"
              />
            )}
            {profile?.status === 'PENDING_SETUP' && (
              <button
                type="button"
                onClick={() => nav('/dashboard/settings')}
                className="group inline-flex items-center gap-1.5 rounded-full bg-growth px-3.5 py-1.5 text-[11.5px] font-bold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
              >
                <Sparkles size={11} strokeWidth={2.5} />
                Complete setup
                <ArrowRight
                  size={11}
                  strokeWidth={2.5}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </button>
            )}
          </div>
        )}
      </header>

      {/* ── Onboarding checklist (auto-hides when complete or dismissed) */}
      <SetupChecklist />

      {/* ── KPI row ───────────────────────────────────────────────── */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Revenue today"
          value={stats ? formatCurrency(stats.today.revenue) : '—'}
          loading={isLoading}
          delta={revenueVsAvg}
          deltaLabel="vs daily avg"
          onClick={() => nav('/dashboard/overview')}
        />
        <KpiCard
          label="Orders today"
          value={stats ? stats.today.orders.toString() : '—'}
          loading={isLoading}
          sub={
            stats && stats.today.orders > 0 && avgOrderValue !== null
              ? `Avg ${formatCurrency(avgOrderValue)}`
              : undefined
          }
          onClick={() => nav('/dashboard/orders')}
        />
        <KpiCard
          label="Month-to-date"
          value={stats ? formatCurrency(stats.month.revenue) : '—'}
          loading={isLoading}
          sub={stats ? `${stats.month.orders} orders` : undefined}
          progress={monthPct}
          onClick={() => nav('/dashboard/overview')}
        />
        <KpiCard
          label="Customers"
          value={profile?._count?.customers?.toString() ?? '—'}
          loading={isLoading}
          sub={
            profile?.avgRating
              ? `${profile.avgRating.toFixed(1)} ★ avg rating`
              : undefined
          }
          onClick={() => nav('/dashboard/customers')}
        />
      </section>

      {/* ── Main two-column row ──────────────────────────────────── */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* Recent orders */}
        <div className="lg:col-span-2">
          <RecentOrders
            orders={stats?.recentOrders}
            loading={isLoading}
            onOpenAll={() => nav('/dashboard/orders')}
            onOpenOne={(id) => nav(`/dashboard/orders/${id}`)}
          />
        </div>

        {/* Right column — quick actions + shortcuts */}
        <div className="space-y-4">
          <QuickActions onNav={nav} />
          <Shortcuts onNav={nav} counts={profile?._count} />
        </div>
      </section>

      {/* Recent activity */}
      <ActivityFeed
        items={(activityQ.data as ActivityItem[] | undefined) ?? []}
        loading={activityQ.isLoading}
      />
    </div>
  );
}

// ─── Recent activity ──────────────────────────────────────────────

interface ActivityItem {
  id: string;
  action: string;
  entity: string;
  entityId?: string | null;
  after?: { label?: string | null } | null;
  createdAt: string;
  user?: { firstName?: string | null; lastName?: string | null } | null;
}

function ActivityFeed({ items, loading }: { items: ActivityItem[]; loading: boolean }) {
  return (
    <section className="rounded-2xl border border-border-subtle bg-card p-4 sm:p-5">
      <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.2em] text-text-tertiary mb-3">
        Recent activity
      </h2>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-7 w-7 rounded-full bg-sunken" />
              <div className="h-3 w-2/3 rounded bg-sunken" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-[12.5px] text-text-disabled py-2">
          No activity yet. Actions like adding a product or a teammate will show up here.
        </p>
      ) : (
        <ol className="space-y-0.5">
          {items.map((it) => (
            <li key={it.id} className="flex items-start gap-3 py-2 border-b border-border-subtle last:border-0">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-text-tertiary">
                {activityIcon(it)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] text-text-secondary leading-snug">
                  {actorName(it) && <span className="font-semibold text-text-primary">{actorName(it)} </span>}
                  {activitySentence(it)}
                </p>
                <p className="text-[10.5px] text-text-disabled mt-0.5">{timeAgo(it.createdAt)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function actorName(it: ActivityItem): string {
  const n = `${it.user?.firstName ?? ''} ${it.user?.lastName ?? ''}`.trim();
  return n;
}

function activitySentence(it: ActivityItem): string {
  const verb = it.action === 'CREATE' ? 'added' : it.action === 'DELETE' ? 'removed' : it.action === 'UPDATE' ? 'updated' : it.action.toLowerCase();
  const entity = it.entity.toLowerCase();
  const label = it.after?.label;
  return label ? `${verb} ${entity} “${label}”` : `${verb} a ${entity}`;
}

function activityIcon(it: ActivityItem): ReactNode {
  if (it.entity === 'Product') return <Package size={13} />;
  if (it.entity === 'Member') return <BadgeCheck size={13} />;
  if (it.entity === 'Order') return <ShoppingCart size={13} />;
  return <Sparkles size={13} />;
}

// ═══════════════════════════════════════════════════════════════════
// COMPONENTS
// ═══════════════════════════════════════════════════════════════════

// ─── Status pill ──────────────────────────────────────────────────

function StatusPill({
  icon,
  label,
  tone,
  onClick,
}: {
  icon:    ReactNode;
  label:   string;
  tone:    'attention' | 'critical';
  onClick: () => void;
}) {
  const cls =
    tone === 'attention'
      ? 'text-attention bg-attention-muted ring-attention/20 hover:bg-attention/15'
      : 'text-critical bg-critical/10 ring-critical/25 hover:bg-critical/15';
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-bold ring-1 ring-inset transition-colors',
        cls,
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function PulseDot({ tone }: { tone: 'attention' }) {
  const bg = tone === 'attention' ? 'bg-attention' : 'bg-critical';
  return (
    <span className="relative inline-flex h-2 w-2 shrink-0">
      <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${bg}`} />
      <span className={`relative inline-flex h-2 w-2 rounded-full ${bg}`} />
    </span>
  );
}

// ─── KPI card ─────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  delta,
  deltaLabel,
  progress,
  loading,
  onClick,
}: {
  label:       string;
  value:       string;
  sub?:        string;
  delta?:      number | null;
  deltaLabel?: string;
  progress?:   number;
  loading?:    boolean;
  onClick?:    () => void;
}) {
  const Wrapper: any = onClick ? 'button' : 'div';
  const interactive = onClick
    ? 'cursor-pointer text-left transition-colors hover:bg-hover'
    : '';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'group relative flex flex-col gap-3 rounded-2xl border border-border-subtle bg-card p-5',
        interactive,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-tertiary">
          {label}
        </p>
        {onClick && (
          <ArrowUpRight
            size={13}
            strokeWidth={2.25}
            className="shrink-0 text-text-disabled transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-text-primary"
          />
        )}
      </div>

      <div className="space-y-1">
        {loading ? (
          <div className="h-8 w-24 animate-pulse rounded-md bg-sunken" />
        ) : (
          <p className="font-display text-[28px] font-extrabold leading-none tracking-tight text-text-primary tabular-nums">
            {value}
          </p>
        )}

        {(sub || delta !== undefined) && (
          <div className="flex items-baseline gap-2">
            {delta !== undefined && delta !== null && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums',
                  delta >= 0 ? 'text-growth' : 'text-critical',
                )}
              >
                {delta >= 0 ? <TrendingUp size={10} strokeWidth={2.5} /> : <TrendingDown size={10} strokeWidth={2.5} />}
                {delta >= 0 ? '+' : ''}{delta}%
              </span>
            )}
            {(sub || deltaLabel) && (
              <span className="text-[11px] text-text-tertiary">
                {sub ?? deltaLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {progress !== undefined && !loading && (
        <div className="mt-1 space-y-1">
          <div className="h-1 w-full overflow-hidden rounded-full bg-sunken">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <p className="text-[10px] text-text-disabled">
            Month {progress}% through
          </p>
        </div>
      )}
    </Wrapper>
  );
}

// ─── Recent orders ────────────────────────────────────────────────

function RecentOrders({
  orders,
  loading,
  onOpenAll,
  onOpenOne,
}: {
  orders?:   any[];
  loading:   boolean;
  onOpenAll: () => void;
  onOpenOne: (id: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-card">
      <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
        <div>
          <h2 className="font-display text-[15px] font-bold tracking-tight text-text-primary">
            Recent orders
          </h2>
          <p className="text-[11.5px] text-text-tertiary">
            Latest orders across all channels
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAll}
          className="group inline-flex items-center gap-1 text-[11.5px] font-semibold text-text-secondary hover:text-text-primary transition-colors"
        >
          View all
          <ArrowRight
            size={12}
            strokeWidth={2.5}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </button>
      </div>

      {loading ? (
        <div className="divide-y divide-border-subtle">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3.5">
              <div className="h-8 w-8 shrink-0 animate-pulse rounded-lg bg-sunken" />
              <div className="flex-1 space-y-1.5">
                <div className="h-2.5 w-32 animate-pulse rounded bg-sunken" />
                <div className="h-2 w-20 animate-pulse rounded bg-sunken/70" />
              </div>
              <div className="h-3 w-16 animate-pulse rounded bg-sunken" />
            </div>
          ))}
        </div>
      ) : orders && orders.length > 0 ? (
        <ul className="divide-y divide-border-subtle">
          {orders.slice(0, 6).map((o) => {
            const cfg = ORDER_STATUS[o.status] ?? ORDER_STATUS.PENDING;
            const Icon = cfg.icon;
            const customer = o.customer?.fullName ?? 'Walk-in';
            const typeLabel = ORDER_TYPE_LABELS[o.type] ?? o.type;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => onOpenOne(o.id)}
                  className="group flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-hover"
                >
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-border-subtle',
                      STATUS_TONE[cfg.tone],
                    )}
                  >
                    <Icon size={14.5} strokeWidth={2.25} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <p className="truncate text-[13px] font-semibold text-text-primary">
                        #{o.orderNumber}
                      </p>
                      <span className="text-[11px] text-text-tertiary">·</span>
                      <p className="truncate text-[12px] text-text-secondary">
                        {customer}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-text-tertiary">
                      {typeLabel}
                      <span className="mx-1 text-text-disabled">·</span>
                      {cfg.label}
                      <span className="mx-1 text-text-disabled">·</span>
                      {timeAgo(o.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-[14px] font-bold tabular-nums text-text-primary">
                      {formatCurrency(o.total)}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="px-5 py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sunken">
            <ShoppingCart size={18} strokeWidth={1.75} className="text-text-disabled" />
          </div>
          <p className="font-display text-[14px] font-bold tracking-tight text-text-primary">
            No orders yet
          </p>
          <p className="mt-1 text-[12px] text-text-tertiary">
            Orders will show up here as they come in.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Quick actions ────────────────────────────────────────────────

function QuickActions({ onNav }: { onNav: (h: string) => void }) {
  const actions = [
    { label: 'New order',     icon: ShoppingCart,    href: '/dashboard/orders?action=new'    },
    { label: 'Add product',   icon: UtensilsCrossed, href: '/dashboard/products?action=new'  },
    { label: 'Add customer',  icon: Users,           href: '/dashboard/customers?action=new' },
    { label: 'Record expense', icon: Wallet,          href: '/dashboard/expenses?action=new'  },
  ];
  return (
    <div className="rounded-2xl border border-border-subtle bg-card p-5">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-display text-[14px] font-bold tracking-tight text-text-primary">
          Quick actions
        </h2>
        <p className="text-[10.5px] text-text-disabled">Get things done</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <button
              key={a.href}
              type="button"
              onClick={() => onNav(a.href)}
              className="group flex items-center gap-2 rounded-xl border border-border-subtle bg-sunken/40 px-3 py-2.5 text-left transition-colors hover:border-text-primary/15 hover:bg-hover"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-card text-text-secondary group-hover:text-text-primary transition-colors">
                <Icon size={13.5} strokeWidth={2.25} />
              </div>
              <span className="flex-1 truncate text-[12px] font-semibold text-text-secondary group-hover:text-text-primary transition-colors">
                {a.label}
              </span>
              <Plus
                size={11}
                strokeWidth={2.5}
                className="text-text-disabled transition-colors group-hover:text-text-primary"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Shortcuts ────────────────────────────────────────────────────

function Shortcuts({
  onNav,
  counts,
}: {
  onNav:   (h: string) => void;
  counts?: { products?: number; members?: number; reviews?: number; customers?: number };
}) {
  const items = [
    { label: 'Menu',     icon: UtensilsCrossed, href: '/dashboard/menu',                   count: undefined            },
    { label: 'Products', icon: Package,         href: '/dashboard/products', count: counts?.products    },
    { label: 'Staff',    icon: Users,           href: '/dashboard/staff',    count: counts?.members     },
    { label: 'Reviews',  icon: Star,            href: '/dashboard/reviews',  count: counts?.reviews     },
  ];
  return (
    <div className="rounded-2xl border border-border-subtle bg-card">
      <div className="border-b border-border-subtle px-5 py-3.5">
        <h2 className="font-display text-[14px] font-bold tracking-tight text-text-primary">
          Jump to
        </h2>
      </div>
      <ul className="divide-y divide-border-subtle">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <li key={it.href}>
              <button
                type="button"
                onClick={() => onNav(it.href)}
                className="group flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-hover"
              >
                <Icon size={14.5} strokeWidth={2} className="shrink-0 text-text-disabled group-hover:text-text-primary transition-colors" />
                <span className="flex-1 text-[12.5px] font-semibold text-text-secondary group-hover:text-text-primary transition-colors">
                  {it.label}
                </span>
                {it.count !== undefined && (
                  <span className="text-[11px] font-semibold tabular-nums text-text-tertiary">
                    {it.count}
                  </span>
                )}
                <ArrowRight
                  size={11}
                  strokeWidth={2.5}
                  className="text-text-disabled transition-all group-hover:translate-x-0.5 group-hover:text-text-primary"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ─── Utilities ────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
