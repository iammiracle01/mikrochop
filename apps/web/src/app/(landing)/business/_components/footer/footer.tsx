"use client";

import Link from "next/link";
import {
  FOOTER_LINKS,
  SOCIALS,
  CITIES,
  LEGAL_LINKS,
} from "./lib/constants";
import { FaApple, FaGooglePlay } from "react-icons/fa6";
import { MapPin } from "lucide-react";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-background border-t border-border-subtle">
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        {/* ── Top: brand + vendor app download ───────────────── */}
        <div className="grid gap-8 py-10 md:grid-cols-2 md:gap-10 lg:py-12">
          {/* Brand block */}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 group w-fit"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-text-primary transition-transform duration-300 group-hover:scale-[1.03]">
                <span className="font-display text-base font-black leading-none text-background">
                  m
                </span>
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-text-primary">
                mikrochop
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-text-tertiary leading-relaxed">
              The operating system for Africa&apos;s food businesses. From
              inventory to payments, we help you scale without the chaos.
            </p>

            {/* Social icons */}
            <div className="mt-5 flex items-center gap-2">
              {SOCIALS.map((s) => {
                const Icon = s.icon;
                return (
                  <a
                    key={s.label}
                    href={s.href}
                    target={s.href.startsWith("mailto") ? undefined : "_blank"}
                    rel={
                      s.href.startsWith("mailto")
                        ? undefined
                        : "noopener noreferrer"
                    }
                    aria-label={s.label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-background text-text-tertiary transition-all duration-150 hover:text-text-primary hover:border-text-primary/30 hover:shadow-sm active:scale-95"
                  >
                    <Icon className="h-[15px] w-[15px]" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Vendor app download */}
          <div className="md:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
              Get the vendor app
            </p>
            <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-text-primary">
              Run your business on the go
            </h3>
            <p className="mt-1 text-sm text-text-tertiary">
              Manage orders, staff, and revenue from anywhere — your office,
              the floor, or the beach.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 md:justify-end">
              <a
                href="#"
                className="inline-flex items-center gap-2 rounded-xl bg-text-primary px-3.5 py-2.5 text-background transition-all duration-150 hover:bg-text-primary/90 active:scale-95"
              >
                <FaApple className="h-[18px] w-[18px]" />
                <span className="text-left leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider opacity-70">
                    Download on
                  </span>
                  <span className="block text-sm font-semibold">
                    App Store
                  </span>
                </span>
              </a>
              <a
                href="#"
                className="inline-flex items-center gap-2 rounded-xl bg-text-primary px-3.5 py-2.5 text-background transition-all duration-150 hover:bg-text-primary/90 active:scale-95"
              >
                <FaGooglePlay className="h-[18px] w-[18px]" />
                <span className="text-left leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider opacity-70">
                    Get it on
                  </span>
                  <span className="block text-sm font-semibold">
                    Google Play
                  </span>
                </span>
              </a>
            </div>
          </div>
        </div>

        <div className="h-px bg-border-subtle" />

        {/* ── Middle: link columns ─────────────────────────────────── */}
        <div className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:py-12">
          {FOOTER_LINKS.map((column) => (
            <div key={column.title}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-text-primary">
                {column.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center gap-2 text-sm text-text-tertiary hover:text-text-primary transition-colors"
                    >
                      {link.status && (
                        <span
                          className="relative flex h-2 w-2 shrink-0"
                          aria-hidden
                        >
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-growth opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-growth" />
                        </span>
                      )}
                      {link.label}
                      {link.badge && (
                        <span className="inline-flex items-center rounded-md bg-growth/15 text-growth ring-1 ring-inset ring-growth/25 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                          {link.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="h-px bg-border-subtle" />

        {/* ── Cities strip ─────────────────────────────────────────── */}
        <div className="py-6">
          <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-primary">
            <MapPin
              size={12}
              strokeWidth={2.25}
              className="text-text-primary"
            />
            Live in
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {CITIES.map((city) => (
              <Link
                key={city}
                href={`#cities/${city.toLowerCase().replace(/\s+/g, "-")}`}
                className="text-sm text-text-tertiary hover:text-text-primary transition-colors"
              >
                {city}
              </Link>
            ))}
          </div>
        </div>

        <div className="h-px bg-border-subtle" />

        {/* ── Bottom: copyright + legal ────────────────────────────── */}
        <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-text-tertiary">
            © {year} Mikrochop Inc. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-xs text-text-tertiary hover:text-text-primary transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
