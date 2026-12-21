'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { createAppQueryClient } from '@/lib/query-client';
import { ReactQueryDevtools }               from '@tanstack/react-query-devtools';
import { Provider as JotaiProvider }         from 'jotai';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TokenRefreshKeeper } from '@/lib/hooks/use-auth';

export function Provider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => createAppQueryClient());
  return (
  <JotaiProvider>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <TooltipProvider delayDuration={0}>
          {/* Headless — owns the proactive JWT refresh timer at root scope
              so it survives navigating between /auth, /dashboard, etc. */}
          <TokenRefreshKeeper />
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              classNames: {
                toast:       'font-sans text-sm',
                title:       'font-semibold',
                description: 'text-text-secondary',
              },
            }}
          />
        </TooltipProvider>
      </ThemeProvider>
        {process.env.NODE_ENV === 'development' && (
          <ReactQueryDevtools initialIsOpen={false} />
        )}
    </QueryClientProvider>
  </JotaiProvider>
  );
}