"use client";

import { Megaphone } from "lucide-react";

export default function MarketingPage() {
  return (
    <div className="space-y-6 page-enter">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-premium/10">
            <Megaphone className="h-4.5 w-4.5 text-premium" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Marketing</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">Manage platform-wide campaigns and promotions.</p>
      </div>

      <div className="flex flex-col items-center justify-center py-32 text-sidebar-foreground/40 rounded-2xl border border-dashed border-border/60 bg-card/50">
        <Megaphone className="h-10 w-10 mb-3 text-sidebar-foreground/20" />
        <p className="text-base font-medium text-sidebar-foreground/60">Marketing campaigns</p>
        <p className="text-sm mt-1">Campaign management is not yet available.</p>
      </div>
    </div>
  );
}
