'use client';

import { Suspense } from "react";
import { useOAuthExchange }  from '@/lib/hooks/use-auth';
import { motion }            from 'framer-motion';
import {
  useEffect,
  useRef,
} from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

function OAuthCallbackInner() {
  const searchParams     = useSearchParams();
  const exchangeMutation = useOAuthExchange();
  const hasRun           = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const code      = searchParams.get('code');
    const isNewUser = searchParams.get('isNewUser') === 'true';
    const error     = searchParams.get('error');

    if (error) {
      window.location.href = `/auth/sign-in?error=${encodeURIComponent(error)}`;
      return;
    }

    if (!code) {
      window.location.href = '/auth/sign-in?error=missing_code';
      return;
    }

    exchangeMutation.mutate({ code, isNewUser });
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 bg-background">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center gap-4"
      >
        <div className="w-12 h-12 rounded-2xl bg-growth flex items-center justify-center shadow-lg shadow-growth/30">
          <span className="text-growth-foreground font-black text-lg">M</span>
        </div>
        <div className="flex items-center gap-2 text-text-secondary text-sm">
          <Loader2 size={15} className="animate-spin text-growth" />
          <span>Signing you in...</span>
        </div>
      </motion.div>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense>
      <OAuthCallbackInner />
    </Suspense>
  );
}
