"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Check, MessageCircle, Sparkles } from "lucide-react";
import { vendorAuthUrls } from "../lib/business-auth-urls";

const REASSURANCE = [
  "Free to get started",
  "No setup fees",
  "Live in 24 hours",
] as const;

export function FinalCta() {
  return (
    <section className="relative bg-background py-14 sm:py-20 lg:py-24 border-t border-border-subtle">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl bg-text-primary p-8 sm:p-12 md:p-16 lg:p-20 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.35)]"
        >
          {/* Ambient glows behind the headline */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-32 -right-20 h-[400px] w-[400px] rounded-full bg-action/30 blur-3xl" />
            <div className="absolute -bottom-40 -left-20 h-[400px] w-[400px] rounded-full bg-growth/20 blur-3xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[260px] w-[600px] rounded-full bg-action/[0.05] blur-3xl" />
          </div>

          {/* Subtle grid pattern overlay */}
          <div
            aria-hidden
            className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "32px 32px",
            }}
          />

          <div className="relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            {/* Headline column */}
            <div>
              {/* Eyebrow badge */}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-background/10 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-background/85 ring-1 ring-inset ring-background/15 backdrop-blur-md">
                <Sparkles
                  size={11}
                  strokeWidth={2.5}
                  className="text-action"
                  fill="currentColor"
                />
                Ready when you are
              </span>

              <h2 className="mt-5 font-display text-3xl sm:text-4xl lg:text-5xl xl:text-[56px] font-extrabold leading-[1.05] tracking-tight text-background">
                Be the business{" "}
                <span className="bg-linear-to-br from-background via-background to-background/55 bg-clip-text text-transparent">
                  people line up for.
                </span>
              </h2>

              <p className="mt-5 max-w-xl text-[15px] sm:text-base text-background/65 leading-relaxed">
                Five minutes to set up. Twenty-four hours to your first
                automated insight. Built for Nigerian SMEs — by people who&apos;ve
                actually run them.
              </p>

              {/* Reassurance row */}
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
                {REASSURANCE.map((item) => (
                  <span
                    key={item}
                    className="flex items-center gap-1.5 text-[12px] text-background/60"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-action/20 ring-1 ring-inset ring-action/30">
                      <Check
                        size={9}
                        strokeWidth={3.5}
                        className="text-action"
                      />
                    </span>
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* CTA column — vertical stack of two buttons */}
            <div className="flex flex-col gap-3 lg:items-end">
              {/* Primary CTA */}
              <a
                href={vendorAuthUrls.signUp}
                className="group/cta inline-flex w-full lg:w-auto items-center justify-center gap-2 rounded-full bg-background px-7 py-4 text-[14px] sm:text-[15px] font-semibold text-text-primary shadow-[0_8px_30px_-6px_rgba(255,255,255,0.18),inset_0_1px_0_rgba(0,0,0,0.04)] hover:shadow-[0_10px_36px_-6px_rgba(255,255,255,0.28)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200"
              >
                Start for free
                <ArrowRight
                  size={15}
                  strokeWidth={2.5}
                  className="transition-transform duration-200 group-hover/cta:translate-x-0.5"
                />
              </a>

              {/* Secondary CTA — glass */}
              <Link
                href="#contact"
                className="group/cta inline-flex w-full lg:w-auto items-center justify-center gap-2 rounded-full bg-background/[0.06] px-7 py-4 text-[14px] sm:text-[15px] font-semibold text-background ring-1 ring-inset ring-background/15 hover:bg-background/10 hover:ring-background/25 backdrop-blur-md active:scale-[0.98] transition-all duration-200"
              >
                <MessageCircle size={14} strokeWidth={2.25} />
                Talk to sales
              </Link>

              <p className="text-[11px] text-background/45 lg:text-right mt-1">
                Replies in under 2 hours · 9am–6pm WAT
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
