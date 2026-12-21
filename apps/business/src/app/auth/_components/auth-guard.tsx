'use client';

import { useAuthCheck } from '@/lib/hooks/use-auth';
import {
  useAuthStatus,
  useIsAuthenticated,
} from '@/lib/stores/auth-store';
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const authStatus = useAuthStatus();
  const isAuthenticated = useIsAuthenticated();

  useAuthCheck();

  useEffect(() => {
    if (authStatus !== 'ready') return;
    if (!isAuthenticated) router.replace('/auth/sign-in');
  }, [authStatus, isAuthenticated, router]);

  if (authStatus !== 'ready') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 size={22} className="animate-spin text-growth" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return <>{children}</>;
}
