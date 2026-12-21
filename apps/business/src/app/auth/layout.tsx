// apps/business/src/app/auth/layout.tsx

"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowUpRight, BarChart3, ShieldCheck, Sparkles } from "lucide-react"
import { ThemeSwitcher } from "@/components/theme/theme-switcher"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[minmax(420px,_46%)_1fr]">
      {/* ── LEFT: vendor pitch panel with full-bleed photo ───────────── */}
      <motion.aside
        className="relative hidden lg:flex lg:flex-col justify-between overflow-hidden p-10 xl:p-12"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Photo background */}
        <div
          aria-hidden
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80')",
          }}
        />

        {/* Layered overlay so text reads clearly on any photo crop:
            1) Solid base tint
            2) Bottom-up gradient anchoring the stats
            3) Left vignette pulling focus to the copy column */}
        <div aria-hidden className="absolute inset-0 bg-black/65" />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/35"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/20 to-transparent"
        />

        {/* Subtle right separator */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-white/10" />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-[0_2px_8px_-2px_rgba(0,0,0,0.5)]">
            <span className="font-display text-sm font-black text-black">
              M
            </span>
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Mikrochop <span className="font-medium text-white/55">· Business</span>
          </span>
        </div>

        {/* Headline + features */}
        <div className="relative z-10 space-y-10">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-white ring-1 ring-inset ring-white/20 backdrop-blur-sm">
              <Sparkles size={11} strokeWidth={2.5} className="text-white" />
              Restaurant OS
            </span>
            <h1 className="font-display text-[40px] leading-[1.05] font-extrabold tracking-tight text-white xl:text-[44px]">
              Run your kitchen
              <br />
              like the{" "}
              <span className="relative inline-block">
                <span className="relative z-10 text-white">grown-ups</span>
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-1 z-0 h-[6px] rounded-sm bg-white/25"
                />
              </span>
              .
            </h1>
            <p className="max-w-sm text-[13.5px] leading-relaxed text-white/70">
              One dashboard for orders, menus, staff and payouts. From a single
              kiosk to fifty branches — every naira accounted for.
            </p>
          </div>

          {/* Feature bullets */}
          <ul className="space-y-3">
            {FEATURES.map((f) => (
              <li key={f.label} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-inset ring-white/20 backdrop-blur-sm">
                  <f.icon size={13} strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-white">
                    {f.label}
                  </p>
                  <p className="text-[11.5px] leading-snug text-white/55">
                    {f.hint}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Stats footer */}
        <div className="relative z-10">
          <div className="mb-5 h-px w-full bg-white/15" />
          <div className="grid grid-cols-3 gap-6">
            {STATS.map((s) => (
              <div key={s.label}>
                <p className="font-display text-xl font-bold tracking-tight text-white">
                  {s.value}
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium uppercase tracking-wider text-white/40">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.aside>

      {/* ── RIGHT: form area ────────────────────────────────────────── */}
      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between px-5 py-4 sm:px-8 border-b border-border-subtle">
          {/* Mobile-only logo */}
          <Link
            href="/auth/sign-in"
            className="flex items-center gap-2 lg:hidden"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-growth">
              <span className="font-display text-[11px] font-black text-growth-foreground">
                M
              </span>
            </div>
            <span className="font-display text-[13px] font-bold tracking-tight text-text-primary">
              Mikrochop · Business
            </span>
          </Link>

          {/* Customer-side link + theme switcher */}
          <div className="ml-auto flex items-center gap-3">
            <a
              href={process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000"}
              className="hidden items-center gap-1 text-[12px] font-medium text-text-tertiary hover:text-text-primary transition-colors sm:inline-flex"
            >
              I'm a customer
              <ArrowUpRight size={12} strokeWidth={2.25} />
            </a>
            <ThemeSwitcher />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              className="w-full max-w-md"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="border-t border-border-subtle px-5 py-3 sm:px-8">
          <p className="text-center text-[11px] text-text-disabled">
            © {new Date().getFullYear()} Mikrochop ·{" "}
            <a href="/privacy" className="hover:text-text-secondary transition-colors">
              Privacy
            </a>
            {" · "}
            <a href="/terms" className="hover:text-text-secondary transition-colors">
              Terms
            </a>
          </p>
        </footer>
      </div>
    </div>
  )
}

// ── Static panel content ───────────────────────────────────────────

const FEATURES = [
  {
    icon: BarChart3,
    label: "Live revenue & insights",
    hint: "Every order, refund and tip in real time — no spreadsheets.",
  },
  {
    icon: ShieldCheck,
    label: "Staff & roles built in",
    hint: "Invite cashiers, kitchen staff, managers with the right access.",
  },
  {
    icon: Sparkles,
    label: "Your storefront on Mikrochop",
    hint: "Listed on the customer marketplace from day one.",
  },
] as const

const STATS = [
  { value: "847+",  label: "Vendors" },
  { value: "₦2.1B", label: "Processed" },
  { value: "99.9%", label: "Uptime" },
] as const
