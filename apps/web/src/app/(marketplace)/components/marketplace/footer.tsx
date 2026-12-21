import Link from "next/link"
import { Mail, MapPin } from "lucide-react"
import {
  FaInstagram,
  FaFacebookF,
  FaXTwitter,
  FaApple,
  FaGooglePlay,
} from "react-icons/fa6"

const linkColumns = [
  {
    title: "Explore",
    links: [
      { label: "All places", href: "/places" },
      { label: "Restaurants", href: "/places?type=Restaurant" },
      { label: "Cafes", href: "/places?type=Cafe" },
      { label: "Bars", href: "/places?type=Bar" },
      { label: "Stores", href: "/places?type=Store" },
      { label: "Categories", href: "/categories" },
    ],
  },
  {
    title: "For business",
    links: [
      { label: "Become a vendor", href: "/business" },
      { label: "Pricing", href: "/business#pricing" },
      { label: "Features", href: "/business#features" },
      { label: "Vendor app", href: "/business#preview" },
      { label: "Talk to sales", href: "mailto:hello@mikrochop.com" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "FAQs", href: "/help" },
      { label: "Contact us", href: "/help/contact" },
      { label: "Track an order", href: "/orders" },
      { label: "Refund policy", href: "/help/refunds" },
      { label: "Safety", href: "/help/safety" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Press", href: "/press" },
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
    ],
  },
]

const cities = [
  "Lagos",
  "Abuja",
  "Port Harcourt",
  "Ibadan",
  "Kano",
  "Enugu",
  "Benin City",
  "Calabar",
]


const socials = [
  { label: "Instagram", href: "https://instagram.com", icon: FaInstagram },
  { label: "X (Twitter)", href: "https://twitter.com", icon: FaXTwitter },
  { label: "Facebook", href: "https://facebook.com", icon: FaFacebookF },
  { label: "Email", href: "mailto:hello@mikrochop.com", icon: Mail },
]

const legalLinks = [
  { label: "Privacy policy", href: "/legal/privacy" },
  { label: "Terms of service", href: "/legal/terms" },
  { label: "Cookies", href: "/legal/cookies" },
  { label: "Accessibility", href: "/legal/accessibility" },
]

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-background border-t border-border/60 mt-10">
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        {/* ── Top: brand + app download ───────────────── */}
        <div className="grid gap-8 py-10 md:grid-cols-2 md:gap-10 lg:py-12">
          {/* Brand block */}
          <div>
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground">
                <span className="font-display text-base font-black leading-none text-background">
                  m
                </span>
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-foreground">
                mikrochop
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-muted-foreground leading-relaxed">
              Discover local restaurants, cafes, bars and stores delivered fresh
              to your door. Built for Nigerian cities, made with love.
            </p>

            {/* Social icons */}
            <div className="mt-5 flex items-center gap-2">
              {socials.map((s) => {
                const Icon = s.icon
                return (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground/70 transition-all duration-150 hover:text-foreground hover:border-foreground/30 hover:shadow-sm active:scale-95"
                  >
                    <Icon className="h-[15px] w-[15px]" />
                  </a>
                )
              })}
            </div>
          </div>

          {/* App download */}
          <div className="md:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Get the app
            </p>
            <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-foreground">
              Order on the go
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Faster checkout, live order tracking, exclusive deals.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 md:justify-end">
              <a
                href="#"
                className="inline-flex items-center gap-2 rounded-xl bg-[#050505] px-3.5 py-2.5 text-white transition-all duration-150 hover:bg-[#1a1a1a] active:scale-95 ring-1 ring-inset ring-white/10"
              >
                <FaApple className="h-[18px] w-[18px]" />
                <span className="text-left leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider opacity-60">
                    Download on the
                  </span>
                  <span className="block text-sm font-semibold">App Store</span>
                </span>
              </a>
              <a
                href="#"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1a1a2e] px-3.5 py-2.5 text-white transition-all duration-150 hover:bg-[#2a2a3e] active:scale-95 ring-1 ring-inset ring-white/10"
              >
                <FaGooglePlay className="h-[18px] w-[18px]" />
                <span className="text-left leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider opacity-60">
                    Get it on
                  </span>
                  <span className="block text-sm font-semibold">Google Play</span>
                </span>
              </a>
            </div>
          </div>
        </div>

        <div className="h-px bg-border/60" />

        {/* ── Middle: link columns ─────────────────────────────────── */}
        <div className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:py-12">
          {linkColumns.map((column) => (
            <div key={column.title}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                {column.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="h-px bg-border/60" />

        {/* ── Cities strip ─────────────────────────────────────────── */}
        <div className="py-6">
          <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground">
            <MapPin size={12} strokeWidth={2.25} className="text-foreground" />
            Available in
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {cities.map((city) => (
              <Link
                key={city}
                href={`/places?city=${city.toLowerCase().replace(/\s+/g, "-")}`}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {city}
              </Link>
            ))}
          </div>
        </div>

        <div className="h-px bg-border/60" />

        {/* ── Bottom: copyright + legal ────────────────────────────── */}
        <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            © {year} Mikrochop. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
