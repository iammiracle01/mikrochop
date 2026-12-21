'use client';
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { Toaster }        from 'sonner';
import { ThemeProvider }  from '@/components/theme/theme-provider';
import { useState }       from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { TokenRefreshKeeper } from '@/lib/hooks/use-auth';

export function Provider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime:            60 * 1_000,
            retry:                1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <TooltipProvider delayDuration={0}>
          <TokenRefreshKeeper />
          {children}
          <Toaster richColors position="top-right" />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}