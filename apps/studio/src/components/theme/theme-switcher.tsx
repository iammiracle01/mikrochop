"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export function ThemeSwitcher({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className={cn("h-7 w-7 rounded-lg", className)} />;

  const isDark = resolvedTheme === "dark";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-200",
        "text-foreground/40 hover:text-foreground hover:bg-sidebar-accent/50",
        "focus-visible:outline-none",
        "active:scale-95 shrink-0",
        className,
      )}
    >
      {isDark
        ? <Sun size={14} strokeWidth={1.5} />
        : <Moon size={14} strokeWidth={1.5} />
      }
    </button>
  );
}
