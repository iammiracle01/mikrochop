'use client';

import { useAtom } from 'jotai';
import { useQueryClient } from '@tanstack/react-query';
import {
  useIsAuthenticated,
  useActiveTenant,
  useAuthStore,
  useAuthStatus,
} from '@/lib/stores/auth-store';
import { sidebarOpenAtom } from '@/lib/stores/ui-atoms';
import { useAuthCheck } from '@/lib/hooks/use-auth';
import { prefetchDashboardData } from '@/lib/hooks/use-dashboard';
import { Sidebar } from './_components/sidebar';
import { Topbar } from './_components/topbar';
import { SetupPrompt } from './_components/setup-prompt';
import { AnnouncementBanner } from './_components/announcement-banner';
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const isAuthenticated = useIsAuthenticated();
  const authStatus = useAuthStatus();
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeTenant = useActiveTenant();
  const tenants = useAuthStore((s) => s.tenants);
  const hasLoadedMe = useAuthStore((s) => s.hasLoadedMe);
  const queryClient = useQueryClient();
  const [sidebarOpen] = useAtom(sidebarOpenAtom);
 

  useAuthCheck();

  useEffect(() => {
    if (authStatus !== 'ready') return;
    if (!activeTenant?.tenantId) return;

    queryClient.getQueryCache().getAll().forEach((query) => {
      const key = query.queryKey;
      if (
        Array.isArray(key) &&
        key[0] === 'tenant' &&
        key[1] !== activeTenant.tenantId
      ) {
        queryClient.removeQueries({ queryKey: key });
      }
    });

    prefetchDashboardData(queryClient, activeTenant.tenantId);
  }, [authStatus, activeTenant?.tenantId, queryClient]);

  useEffect(() => {
    if (authStatus !== 'ready') return;
    if (!accessToken || !isAuthenticated) {
      router.replace('/auth/sign-in');
    }
  }, [authStatus, accessToken, isAuthenticated, router]);

  if (authStatus === 'loading' || authStatus === 'idle') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-3">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-lg bg-growth flex items-center justify-center">
            <span className="font-black text-xs text-growth-foreground">M</span>
          </div>
          <span className="font-bold text-sm text-text-primary tracking-tight">
            Mikro<span className="text-growth">Chop</span>
          </span>
        </div>
        <Loader2 size={20} className="animate-spin text-growth" />
        <p className="text-[13px] text-text-disabled animate-pulse">
          Loading workspace…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const tenantCheckComplete = hasLoadedMe;
  const hasTenant = tenants.length > 0 && activeTenant !== null;

  const loadingUI = (
    <div className="flex items-center justify-center h-full min-h-64">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={20} className="animate-spin text-growth" />
        <p className="text-[13px] text-text-disabled">Just a moment…</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background/20 flex overflow-x-clip">
      <Sidebar />
      <div
        className={[
          'flex-1 min-w-0 flex flex-col transition-[margin] duration-300 ease-in-out',
          // Margins match the sidebar widths in `Sidebar` (w-48 expanded,
          // w-14 collapsed). Keep these in sync or the layout will scroll
          // horizontally.
          sidebarOpen ? 'lg:ml-48' : 'lg:ml-14',
        ].join(' ')}
      >
        <Topbar />
        <AnnouncementBanner />
        <main className="flex-1 overflow-y-auto">
          {!tenantCheckComplete ? (
            loadingUI
          ) : hasTenant ? (
            children
          ) : (
            <SetupPrompt />
          )}
        </main>
      </div>
    </div>
  );
}
