'use client';

import {
  useIsAuthenticated,
  useAuthStore,
  useAuthStatus,
}                    from '@/lib/stores/auth-store';
import { useAuthCheck } from '@/lib/hooks/use-auth';
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router          = useRouter();
  const isAuthenticated = useIsAuthenticated();
  const authStatus      = useAuthStatus();
  const accessToken     = useAuthStore((s) => s.accessToken);

  useAuthCheck();

  useEffect(() => {
    if (authStatus !== 'ready') return;
    if (!accessToken || !isAuthenticated) {
      router.replace('/auth/sign-in');
    }
  }, [authStatus, accessToken, isAuthenticated, router]);

  if (authStatus === 'loading' || authStatus === 'idle') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-3">
        <Loader2 size={24} className="animate-spin text-growth" />
        <p className="text-sm text-text-disabled animate-pulse">
          Loading your account…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return <>{children}</>;
}