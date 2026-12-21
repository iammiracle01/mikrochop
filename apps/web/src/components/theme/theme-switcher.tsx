"use client";

import { useTheme } from "next-themes";
import {
  Moon,
  Sun,
} from "lucide-react";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState, useEffect } from "react";

const themes = [
  { key: "light", label: "Light", icon: Sun },
  { key: "dark", label: "Dark", icon: Moon },
] as const;

export function ThemeSwitcher() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

 useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return (
    <div className="fixed bottom-4 right-5 z-50 flex items-center justify-center">
      <div className="rounded-full border border-border bg-background/80 p-1 shadow-lg backdrop-blur-md supports-backdrop-filter:bg-background/60">
        <ToggleGroup
          type="single"
          value={resolvedTheme}
          onValueChange={(val) => {
            if (val) setTheme(val);
          }}
          className="gap-1"
        >
          {themes.map((t) => {
            const Icon = t.icon;
            const isActive = resolvedTheme === t.key;

            return (
              <Tooltip key={t.key}>
                <TooltipTrigger asChild>
                  <ToggleGroupItem
                    value={t.key}
                    aria-label={`Switch to ${t.label} theme`}
                    className={`
                      relative h-8 w-8 rounded-full p-0 transition-all duration-200
                      focus-visible:ring-0 focus-visible:ring-offset-0
                      data-[state=on]:bg-foreground data-[state=on]:text-background data-[state=on]:shadow-sm
                      data-[state=off]:bg-transparent data-[state=off]:text-muted-foreground
                      hover:data-[state=off]:bg-muted hover:data-[state=off]:text-foreground
                    `}
                  >
                    <Icon
                      size={14}
                      strokeWidth={isActive ? 2.5 : 1.5}
                      className="transition-all duration-200"
                    />
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  sideOffset={10}
                  className="px-2 py-1 text-xs font-medium"
                >
                  {t.label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </ToggleGroup>
      </div>
    </div>
  );
}