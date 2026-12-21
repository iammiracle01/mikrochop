// app/auth/callback/page.tsx
'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api }              from '@/lib/api/client';
import { useAuthStore }     from '@/lib/stores/auth-store';
import { toast }            from 'sonner';

function AuthCallbackPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { setAuth }  = useAuthStore();

  useEffect(() => {
    const code = searchParams.get('code');
    if (!code) {
      router.replace('/auth/sign-in');
      return;
    }

    api
      .post('/auth/oauth/exchange', { code })
      .then(({ data }) => {
        setAuth(data.accessToken, data.user);
        toast.success(`Welcome, ${data.user.firstName}!`);
        router.replace('/stores');
      })
      .catch(() => {
        toast.error('Authentication failed. Please try again.');
        router.replace('/auth/sign-in');
      });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-action border-t-transparent animate-spin mx-auto" />
        <p className="text-[13px] text-muted-foreground">Signing you in…</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense>
      <AuthCallbackPageInner />
    </Suspense>
  );
}
