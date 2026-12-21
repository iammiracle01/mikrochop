'use client';

/**
 * Terminal layout — for full-screen operational screens (/display, /pos).
 * Same auth/tenant gating as the dashboard, but without the sidebar/topbar
 * chrome: these run on a kitchen wall display or a POS terminal.
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import {
  useIsAuthenticated,
  useActiveTenant,
  useAuthStore,
  useAuthStatus,
} from '@/lib/stores/auth-store';
import { useAuthCheck } from '@/lib/hooks/use-auth';

export default function TerminalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const authStatus = useAuthStatus();
  const isAuthenticated = useIsAuthenticated();
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeTenant = useActiveTenant();

  useAuthCheck();

  useEffect(() => {
    if (authStatus !== 'ready') return;
    if (!accessToken || !isAuthenticated) router.replace('/auth/sign-in');
  }, [authStatus, accessToken, isAuthenticated, router]);

  if (authStatus === 'loading' || authStatus === 'idle') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
        <Loader2 size={22} className="animate-spin text-growth" />
        <p className="text-[13px] text-text-disabled">Loading…</p>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  if (!activeTenant?.tenantId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-2 bg-background px-6 text-center">
        <p className="font-display text-lg font-bold text-text-primary">No store selected</p>
        <p className="text-[13px] text-text-tertiary">Open the dashboard and choose a store first.</p>
        <button
          onClick={() => router.replace('/dashboard')}
          className="mt-4 inline-flex h-10 items-center rounded-full bg-growth px-5 text-[13px] font-semibold text-growth-foreground"
        >
          Go to dashboard
        </button>
      </div>
    );
  }

  return <div className="min-h-screen bg-background">{children}</div>;
}
