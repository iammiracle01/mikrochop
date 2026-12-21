"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X, Sun, Moon, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { vendorAuthUrls } from "../lib/business-auth-urls";

type Theme = "light" | "dark";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored =
      typeof window !== "undefined"
        ? (localStorage.getItem("theme") as Theme | null)
        : null;
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const initial: Theme = stored ?? (prefersDark ? "dark" : "light");
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  // Float over the dark video hero (white text) at the top; become a solid
  // light bar (themed text) once scrolled.
  const onHero = !scrolled && !open;

  const ghost = onHero
    ? "text-white/75 hover:bg-white/10 hover:text-white"
    : "text-text-tertiary hover:bg-sunken hover:text-text-primary";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        onHero
          ? "border-b border-transparent"
          : "border-b border-border-subtle bg-background/85 backdrop-blur-md"
      }`}
    >
      <nav className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" aria-label="Mikrochop home" className="flex shrink-0 items-center gap-2">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              onHero ? "bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur-md" : "bg-text-primary"
            }`}
          >
            <span className={`select-none font-black text-sm leading-none ${onHero ? "text-white" : "text-background"}`}>
              m
            </span>
          </span>
          <span className={`font-bold text-lg tracking-tight ${onHero ? "text-white" : "text-text-primary"}`}>
            mikrochop
          </span>
        </Link>

        {/* Center links */}
        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className={`rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${ghost}`}>
              {l.label}
            </a>
          ))}
        </div>

        {/* Right */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${ghost}`}
          >
            {mounted && theme === "dark" ? <Sun size={16} strokeWidth={2.25} /> : <Moon size={16} strokeWidth={2.25} />}
          </button>

          <a
            href={vendorAuthUrls.signIn}
            className={`hidden h-9 items-center rounded-lg px-3 text-[13px] font-semibold transition-colors sm:inline-flex ${ghost}`}
          >
            Sign in
          </a>

          <Button
            asChild
            className={`group/cta h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${
              onHero
                ? "bg-white text-black hover:bg-white/90 shadow-[0_2px_10px_rgba(255,255,255,0.18)]"
                : "bg-text-primary text-background shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:bg-text-primary/90"
            }`}
          >
            <a href={vendorAuthUrls.signUp} className="flex items-center gap-1.5">
              Start free
              <ArrowRight size={13} strokeWidth={2.5} className="transition-transform duration-200 group-hover/cta:translate-x-0.5" />
            </a>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen((o) => !o)}
            className={`h-9 w-9 rounded-lg md:hidden ${ghost}`}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </Button>
        </div>
      </nav>

      {/* Mobile panel */}
      {open && (
        <div className="border-t border-border-subtle bg-background px-4 py-3 md:hidden">
          <div className="flex flex-col">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-text-secondary transition-colors hover:bg-sunken hover:text-text-primary"
              >
                {l.label}
              </a>
            ))}
            <a
              href={vendorAuthUrls.signIn}
              onClick={() => setOpen(false)}
              className="mt-1 rounded-lg px-3 py-2.5 text-[14px] font-medium text-text-secondary transition-colors hover:bg-sunken hover:text-text-primary"
            >
              Sign in
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
