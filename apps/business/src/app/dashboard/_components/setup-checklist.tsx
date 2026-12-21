'use client';

/**
 * Setup checklist — shown above the KPI row until the vendor finishes
 * the 5 onboarding tasks. Data comes from the bootstrap cache; flags are
 * computed locally with no extra network calls.
 *
 * Editorial styling: matches the new dashboard tone — `bg-card` surface,
 * hairline divider, font-display heading, single growth accent on the
 * progress bar, neutral tones everywhere else.
 *
 * Per-tenant dismiss persistence: once a vendor clicks "Hide", the
 * checklist stays hidden across reloads. Stored in localStorage keyed
 * by tenant id so different stores have independent dismiss state.
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Palette,
  Settings as SettingsIcon,
  Sparkles,
  Armchair,
  Users,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from 'lucide-react';

import {
  useBootstrap,
  useBootstrapDashboard,
  useBootstrapProfile,
  useBootstrapTables,
} from '@/lib/hooks/use-dashboard';
import { useActiveTenant } from '@/lib/stores/auth-store';
import type { BootstrapProfile } from '@/lib/api/tenant-api';
import { cn } from '@/lib/utils';

// ─── Checklist items ───────────────────────────────────────────────

interface ChecklistItem {
  id:    string;
  label: string;
  desc:  string;
  icon:  LucideIcon;
  href:  string;
  key:   string;
}

const ITEMS: readonly ChecklistItem[] = [
  { id: 'product',  label: 'Add your first menu item', desc: 'What customers will order',     icon: UtensilsCrossed, href: '/dashboard/menu',     key: 'hasProducts' },
  { id: 'branding', label: 'Upload your logo',         desc: 'Make your store recognizable',  icon: Palette,         href: '/dashboard/settings', key: 'hasLogo'     },
  { id: 'contact',  label: 'Add contact details',      desc: 'Phone & email for customers',   icon: SettingsIcon,    href: '/dashboard/settings', key: 'hasContact'  },
  { id: 'table',    label: 'Set up tables',            desc: 'For dine-in and reservations',  icon: Armchair,        href: '/dashboard/tables',   key: 'hasTables'   },
  { id: 'staff',    label: 'Invite your team',         desc: 'Staff who help manage orders',  icon: Users,           href: '/dashboard/staff',    key: 'hasStaff'    },
] as const;

type ChecklistKey = (typeof ITEMS)[number]['key'];

// ─── Persistent dismiss ────────────────────────────────────────────
// Keyed per tenant so dismissing on Store A doesn't hide it on Store B.

const DISMISS_PREFIX = 'mc.setup-dismissed.';

function readDismissed(tenantId: string | null): boolean {
  if (!tenantId || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DISMISS_PREFIX + tenantId) === '1';
  } catch {
    return false;
  }
}

function writeDismissed(tenantId: string | null, value: boolean) {
  if (!tenantId || typeof window === 'undefined') return;
  try {
    if (value) window.localStorage.setItem(DISMISS_PREFIX + tenantId, '1');
    else       window.localStorage.removeItem(DISMISS_PREFIX + tenantId);
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

// ─── Component ─────────────────────────────────────────────────────

export function SetupChecklist() {
  const router    = useRouter();
  const tenant    = useActiveTenant();
  const tenantId  = tenant?.tenantId ?? null;

  const { isLoading } = useBootstrap();
  const dashboard     = useBootstrapDashboard();
  const profile       = useBootstrapProfile();
  const tables        = useBootstrapTables();

  // Hydrate dismiss state from localStorage once the active tenant is known.
  // useState lazy initializer would run on the server with no localStorage,
  // so we read in an effect to avoid SSR hydration drift.
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    setDismissed(readDismissed(tenantId));
  }, [tenantId]);

  if (dismissed) return null;
  if (isLoading || (!dashboard && !profile)) return null;

  // ── Compute flags from bootstrap data
  const flags: Record<ChecklistKey, boolean> = {
    hasProducts: (dashboard?.totalProducts ?? 0) > 0,
    hasLogo:     !!profile?.logo,
    hasContact:  !!(profile?.phone || profile?.email),
    hasTables:   (tables?.length ?? 0) > 0,
    hasStaff:    ((profile as BootstrapProfile)?._count?.members ?? 1) > 1,
  };

  const completed = ITEMS.filter((i) => flags[i.key as ChecklistKey]).length;
  const total     = ITEMS.length;

  // Hide entirely when everything is done.
  if (completed === total) return null;

  const pct = Math.round((completed / total) * 100);
  const handleDismiss = () => {
    setDismissed(true);
    writeDismissed(tenantId, true);
  };

  return (
    <section className="rounded-2xl border border-border-subtle bg-card">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sunken">
          <Sparkles size={15} strokeWidth={2.25} className="text-text-secondary" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-display text-[14.5px] font-bold tracking-tight text-text-primary">
              Finish setting up your store
            </p>
            <p className="text-[11px] font-semibold tabular-nums text-text-tertiary shrink-0">
              {completed} / {total}
            </p>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-sunken">
            <div
              className="h-full rounded-full bg-growth transition-[width] duration-700 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Hide setup checklist"
          className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-disabled hover:bg-hover hover:text-text-secondary transition-colors"
          title="Hide"
        >
          <X size={13} strokeWidth={2.25} />
        </button>
      </div>

      {/* Item grid */}
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y divide-border-subtle sm:divide-y-0 sm:divide-x">
        {ITEMS.map((item) => {
          const done = flags[item.key as ChecklistKey];
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => { if (!done) router.push(item.href); }}
                disabled={done}
                className={cn(
                  'group flex h-full w-full flex-col items-start gap-2.5 p-4 text-left transition-colors',
                  done ? 'cursor-default' : 'cursor-pointer hover:bg-hover',
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                      done
                        ? 'bg-growth-muted text-growth'
                        : 'bg-sunken text-text-disabled group-hover:text-text-secondary',
                    )}
                  >
                    {done ? (
                      <Check size={13} strokeWidth={2.75} />
                    ) : (
                      <Icon size={13.5} strokeWidth={2.25} />
                    )}
                  </div>
                  {!done && (
                    <ArrowRight
                      size={11}
                      strokeWidth={2.5}
                      className="text-text-disabled transition-transform group-hover:translate-x-0.5 group-hover:text-text-primary"
                    />
                  )}
                </div>
                <div className="space-y-0.5">
                  <p
                    className={cn(
                      'text-[12px] font-semibold leading-snug',
                      done
                        ? 'text-text-disabled line-through decoration-text-disabled/50'
                        : 'text-text-primary',
                    )}
                  >
                    {item.label}
                  </p>
                  <p className="text-[10.5px] leading-snug text-text-tertiary">
                    {item.desc}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
