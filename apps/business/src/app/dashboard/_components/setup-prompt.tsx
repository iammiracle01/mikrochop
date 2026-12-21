// apps/business/src/app/dashboard/_components/setup-prompt.tsx

'use client';

/**
 * Setup prompt — shown inside the dashboard layout when the user is
 * authenticated but has no tenants yet. Acts as the only call-to-action
 * on the page: send them to /onboarding.
 *
 * Editorial direction: matches the new dashboard tone. Big numbered
 * "01" anchor, font-display heading, one growth pill for the action.
 * No tinted icon ring, no coloured shadow.
 */

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { useUser } from '@/lib/stores/auth-store';

const PERKS = [
  { icon: Zap,         label: 'Live in under 2 minutes' },
  { icon: Sparkles,    label: 'Listed on the marketplace' },
  { icon: ShieldCheck, label: 'Free forever, no card needed' },
];

export function SetupPrompt() {
  const router = useRouter();
  const user   = useUser();

  const firstName = user?.firstName ?? null;

  return (
    <div className="flex min-h-[calc(100vh-56px)] items-center justify-center px-6 py-12">
      <motion.div
        className="w-full max-w-md space-y-8"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Editorial numbered anchor */}
        <div className="space-y-5">
          <div className="flex items-baseline gap-4">
            <span className="font-display text-[64px] font-black leading-none tracking-tight text-text-primary/12 sm:text-[80px]">
              01
            </span>
            <span className="h-px w-12 self-end bg-primary/15" />
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight text-text-primary sm:text-[36px]">
              {firstName ? `Ready, ${firstName}?` : 'Ready to launch?'}
            </h1>
            <p className="max-w-sm text-[14px] leading-relaxed text-text-secondary">
              Set up your restaurant or food business in under two minutes.
              Orders, inventory, staff — all in one place.
            </p>
          </div>
        </div>

        {/* Perk list — quiet, three short bullets with a hairline */}
        <ul className="space-y-2.5 border-y border-border-subtle py-5">
          {PERKS.map((p) => {
            const Icon = p.icon;
            return (
              <li
                key={p.label}
                className="flex items-center gap-3 text-[13px] text-text-secondary"
              >
                <Icon
                  size={13}
                  strokeWidth={2.25}
                  className="shrink-0 text-text-tertiary"
                />
                {p.label}
              </li>
            );
          })}
        </ul>

        {/* Primary action */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => router.push('/onboarding')}
            className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-growth text-[14px] font-semibold text-growth-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.1)] transition-all duration-150 hover:bg-growth/90 active:scale-[0.99]"
          >
            Set up my business
            <ArrowRight
              size={15}
              strokeWidth={2.5}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </button>
          <p className="text-center text-[11px] text-text-disabled">
            You can change everything later from settings.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
