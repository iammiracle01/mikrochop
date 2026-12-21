"use client";
import Link from "next/link";
import type { DropdownItem } from "../lib/types";
import { ChevronDown, type LucideIcon } from "lucide-react";

export function DesktopDropdown({
  label,
  items,
  isActive,
  icon: LabelIcon,
}: {
  label: string;
  items: DropdownItem[];
  isActive?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <div className="group relative">
      <button
        className={`relative flex items-center gap-1.5 py-1 text-sm font-medium transition-colors ${
          isActive
            ? "text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-foreground after:rounded-full"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {LabelIcon && <LabelIcon size={14} />}
        {label}
        <ChevronDown
          size={12}
          className="transition-transform duration-200 group-hover:rotate-180"
        />
      </button>

      {/* Invisible bridge to prevent gap */}
      <div className="absolute top-full left-0 h-3 w-full" />

      {/* Dropdown content */}
      <div className="absolute top-[calc(100%+8px)] left-0 min-w-[240px] pointer-events-none opacity-0 scale-95 -translate-y-2 group-hover:pointer-events-auto group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 transition-all duration-200 ease-out origin-top-left">
        <div className="bg-card border border-border rounded-lg shadow-lg shadow-black/5 overflow-hidden py-2">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/60 transition-colors"
              >
                <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                  <Icon size={15} className="text-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {item.label}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
