// hero.tsx
"use client";

import { motion, AnimatePresence, Variants } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Sparkles, TrendingUp, Receipt } from "lucide-react";
import { vendorAuthUrls } from "../lib/business-auth-urls";

const WORDS = ["booked out.", "in control.", "on autopilot.", "legendary.", "unstoppable."];

const TRUST = ["Free to get started", "No setup fees", "Live in 24 hours"] as const;

const container: Variants = {
  hidden: {},
  visible: { transition: { delayChildren: 0.05, staggerChildren: 0.08 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

export function Hero() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIndex((p) => (p + 1) % WORDS.length), 2500);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="relative w-full overflow-hidden bg-black">
      {/* VIDEO */}
      <div className="absolute inset-0 z-0">
        <video
          className="h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          poster="/images/hero2.jpg"
        >
          <source src="/videos/hero.webm" type="video/webm" />
          <source src="/videos/hero.mp4" type="video/mp4" />
        </video>
      </div>

      {/* Layered overlays — readability + depth */}
      <div className="absolute inset-0 z-[1] bg-black/30 dark:bg-black/55" />
      <div className="absolute inset-0 z-[2] bg-linear-to-t from-black/70 via-black/5 to-black/35 dark:from-black dark:via-black/15 dark:to-black/65" />
      <div className="absolute inset-0 z-[2] bg-linear-to-r from-black/40 via-black/0 to-black/0 dark:from-black/50 dark:via-black/0 dark:to-black/0" />

      {/* FLOATING CARDS */}
      <FloatingCard
        className="right-8 top-32 xl:right-16"
        delay={0.5}
        icon={<TrendingUp size={15} className="text-growth" />}
        value="₦284,500"
        label="Today's revenue"
        sub="↑ 23% vs yesterday"
      />
      <FloatingCard
        className="bottom-24 right-16 xl:right-28"
        delay={0.7}
        icon={<Receipt size={15} className="text-white" />}
        value="147 orders"
        label="Served today"
        sub="Live · updated 12s ago"
      />

      {/* CONTENT */}
      <motion.div
        className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-20 pt-32 sm:pt-36"
        variants={container}
        initial="hidden"
        animate="visible"
      >
        <div className="flex max-w-2xl flex-col items-start gap-6 text-left">
          {/* BADGE */}
          <motion.span
            variants={item}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white/90 ring-1 ring-inset ring-white/20 backdrop-blur-md"
          >
            <Sparkles size={11} strokeWidth={2.5} className="text-growth" fill="currentColor" />
            Built for Nigerian food businesses
          </motion.span>

          {/* HEADLINE */}
          <motion.h1
            variants={item}
            className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl md:text-[3.75rem]"
          >
            <span className="block text-white">Be the business</span>
            <span className="block text-white">people line up for.</span>
            <span className="mt-3 block font-semibold text-white/45">
              Stay{" "}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={WORDS[index]}
                  initial={{ y: 20, opacity: 0, filter: "blur(6px)" }}
                  animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                  exit={{ y: -20, opacity: 0, filter: "blur(6px)" }}
                  transition={{ duration: 0.35, ease: "easeInOut" }}
                  className="inline-block whitespace-nowrap font-extrabold text-white"
                >
                  {WORDS[index]}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.h1>

          {/* SUBTEXT */}
          <motion.p
            variants={item}
            className="max-w-md text-[15px] leading-relaxed text-white/60 sm:text-base"
          >
            Run everything behind the scenes — orders, inventory, staff, and
            revenue. All in one place.
          </motion.p>

          {/* CTA */}
          <motion.div variants={item} className="mt-2 flex flex-col gap-3 sm:flex-row">
            <a
              href={vendorAuthUrls.signUp}
              className="group/cta inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-[15px] font-semibold text-black shadow-[0_10px_30px_-8px_rgba(255,255,255,0.25)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
            >
              Start for free
              <ArrowRight
                size={16}
                strokeWidth={2.5}
                className="transition-transform duration-200 group-hover/cta:translate-x-0.5"
              />
            </a>
            <a
              href="#features"
              className="inline-flex h-12 items-center justify-center rounded-full bg-white/10 px-7 text-[15px] font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur-md transition-colors hover:bg-white/15"
            >
              See how it works
            </a>
          </motion.div>

          {/* TRUST */}
          <motion.div variants={item} className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
            {TRUST.map((t) => (
              <span key={t} className="flex items-center gap-1.5 text-[12.5px] text-white/60">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-growth/20 ring-1 ring-inset ring-growth/30">
                  <Check size={9} strokeWidth={3.5} className="text-growth" />
                </span>
                {t}
              </span>
            ))}
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}

function FloatingCard({
  className,
  delay,
  icon,
  value,
  label,
  sub,
}: {
  className: string;
  delay: number;
  icon: React.ReactNode;
  value: string;
  label: string;
  sub: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay }}
      className={`pointer-events-none absolute z-[3] hidden lg:block ${className}`}
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay }}
        className="w-56 rounded-2xl bg-white/10 p-3.5 ring-1 ring-inset ring-white/20 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/15">
            {icon}
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-bold leading-none tracking-tight text-white tabular-nums">
              {value}
            </p>
            <p className="mt-1 text-[11px] font-medium leading-none text-white/60">{label}</p>
          </div>
        </div>
        <p className="mt-2.5 text-[10.5px] text-white/50">{sub}</p>
      </motion.div>
    </motion.div>
  );
}
