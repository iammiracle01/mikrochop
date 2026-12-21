"use client";

import { useState } from "react";
import {
  Search,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SearchableFilterProps {
  label: string;
  icon: React.ElementType;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}

export function SearchableFilter({ label, icon: Icon, value, onChange, options }: SearchableFilterProps) {
  const [open, setOpen] = useState(false);
  const [filterSearch, setFilterSearch] = useState("");
  const activeLabel = options.find((o) => o.value === value)?.label;
  const isFiltered = value !== "all";

  const filtered = filterSearch
    ? options.filter((o) => o.label.toLowerCase().includes(filterSearch.toLowerCase()))
    : options;

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={(isOpen) => { setOpen(isOpen); if (!isOpen) setFilterSearch(""); }}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`gap-1.5 rounded-lg h-9 px-3 text-xs font-medium focus-visible:ring-0 focus-visible:ring-offset-0 ${
          isFiltered ? "border-action/40 bg-action/5 text-action hover:bg-action/10" : "border-border/60 text-sidebar-foreground/70 hover:text-sidebar-foreground"
        }`}>
          <Icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{activeLabel}</span>
          <span className="sm:hidden">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-52 rounded-xl border-border/60 bg-card p-0 shadow-lg overflow-hidden">
        <div className="p-1.5 border-b border-border/60">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
            <input
              type="text"
              placeholder="Search..."
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="h-8 w-full rounded-lg border border-border/60 bg-background pl-8 pr-3 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-1 focus:ring-action/20 focus:ring-offset-0 transition-all"
              autoFocus
            />
          </div>
        </div>
        <div className="max-h-48 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <div className="px-2.5 py-6 text-center">
              <p className="text-sm text-sidebar-foreground/40">No results</p>
            </div>
          ) : (
            filtered.map((opt) => (
              <DropdownMenuItem
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); setFilterSearch(""); }}
                className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors focus:bg-sidebar-accent/50 focus:text-sidebar-foreground hover:bg-sidebar-accent/40 ${
                  value === opt.value ? "bg-action/10 text-action font-medium focus:bg-action/15 focus:text-action" : "text-sidebar-foreground/70"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {value === opt.value && <Check className="h-3.5 w-3.5 text-action shrink-0" />}
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}