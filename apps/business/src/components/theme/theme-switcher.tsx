'use client';

import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import {
  Moon,
  Sun,
} from "lucide-react";
import { useState, useEffect } from 'react';

export function ThemeSwitcher({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className={cn('h-9 w-9 rounded-xl', className)} />;
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200',
        'border border-border-default',
        'bg-elevated text-text-secondary',
        'hover:bg-hover hover:text-text-primary hover:border-border-strong',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action/30 focus-visible:ring-offset-2',
        'active:scale-95',
        className,
      )}
    >
      {isDark
        ? <Sun size={16} className="transition-transform duration-300 rotate-0" />
        : <Moon size={16} className="transition-transform duration-300 rotate-0" />
      }
    </button>
  );
}