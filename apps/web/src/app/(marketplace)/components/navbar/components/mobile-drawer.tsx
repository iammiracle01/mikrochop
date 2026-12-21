"use client";
import Link from "next/link";
import { MOBILE_TABS } from "../lib/constants";
import { useState } from "react";
import { ChevronRight, ArrowRight, MapPin } from "lucide-react";

export function MobileDrawer({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<"discover" | "navigate">("discover");
  const activeLinks = MOBILE_TABS.find((t) => t.key === activeTab)!.links;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 top-16 bg-foreground/20 backdrop-blur-sm z-40 animate-in fade-in duration-200 lg:hidden"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 top-16 z-50 bg-card border-b border-border shadow-lg animate-in slide-in-from-top-2 fade-in duration-200 lg:hidden">
        {/* Location - Mobile */}
        <div className="px-4 pt-4">
          <button className="flex items-center gap-2 px-3 py-2 rounded-full bg-secondary w-full">
            <MapPin size={14} className="text-foreground" />
            <span className="text-sm font-medium text-foreground">Lagos, Nigeria</span>
            <ChevronRight size={14} className="text-muted-foreground ml-auto" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex p-4 gap-2">
          {MOBILE_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-2.5 text-xs font-semibold tracking-wide rounded-full transition-colors ${
                activeTab === tab.key
                  ? "text-primary-foreground bg-primary"
                  : "text-muted-foreground bg-muted hover:bg-muted/80"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Nav links */}
        <div className="px-4 pb-4 max-h-[calc(100vh-280px)] overflow-y-auto hide-scrollbar">
          {activeLinks.map((l) => {
            const Icon = l.icon;
            return (
              <Link
                key={l.label}
                href={l.href}
                onClick={onClose}
                className="flex items-center gap-3 px-3 py-3 rounded-xl group hover:bg-muted transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center shrink-0 group-hover:bg-foreground/10 transition-colors">
                  <Icon
                    size={18}
                    className="text-muted-foreground group-hover:text-foreground transition-colors"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground leading-none mb-1">
                    {l.label}
                  </p>
                  <p className="text-xs text-muted-foreground leading-tight">
                    {l.description}
                  </p>
                </div>
                <ChevronRight
                  size={16}
                  className="text-muted-foreground/50 group-hover:text-muted-foreground group-hover:translate-x-0.5 transition-all shrink-0"
                />
              </Link>
            );
          })}
        </div>

        {/* Divider */}
        <div className="h-px bg-border mx-4" />

        {/* CTA row */}
        <div className="px-4 py-4 flex gap-3">
          <Link
            href="/auth/sign-in"
            onClick={onClose}
            className="flex-1 flex items-center justify-center h-11 rounded-full text-sm font-medium text-foreground bg-secondary border border-border hover:bg-muted active:scale-[0.98] transition-all"
          >
            Sign in
          </Link>
          <Link
            href="/cart"
            onClick={onClose}
            className="flex-1 flex items-center justify-center gap-2 h-11 rounded-full text-sm font-semibold text-primary-foreground bg-primary hover:bg-primary/90 active:scale-[0.98] transition-all group"
          >
            <span>View Cart</span>
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </>
  );
}
