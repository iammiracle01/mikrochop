"use client";
import { motion } from "framer-motion";
import { FAQS } from "./lib/constants";
import { FaqItem } from "./components/faq-item";
import { ArrowRight, HelpCircle, Mail, MessageCircle } from "lucide-react";
import Link from "next/link";

export function Faq() {
  return (
    <section
      id="faq"
      className="relative bg-background py-16 sm:py-20 lg:py-24 overflow-hidden border-t border-border-subtle"
    >
      {/* Ambient atmosphere — neutral, no orange */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 h-[400px] w-[500px] rounded-full bg-text-primary/[0.03] blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        {/* Header */}
        <motion.div
          className="mb-12 sm:mb-16 flex flex-col items-center text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-text-tertiary ring-1 ring-inset ring-border-subtle">
            <HelpCircle
              size={11}
              strokeWidth={2.5}
              className="text-text-secondary"
            />
            FAQ
          </span>
          <h2 className="mt-5 font-display text-3xl sm:text-4xl lg:text-5xl xl:text-[56px] font-bold tracking-tight text-text-primary leading-[1.05] max-w-2xl">
            Questions we get{" "}
            <span className="text-text-tertiary">all the time.</span>
          </h2>
          <p className="mt-4 max-w-xl text-[14px] sm:text-[15px] text-text-secondary leading-relaxed">
            Everything you'd want to know before signing up — and the stuff
            we wish more founders asked early.
          </p>
        </motion.div>

        {/* FAQ columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-10 gap-y-10 sm:gap-x-12">
          {FAQS.map((group, gi) => (
            <motion.div
              key={group.category}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                duration: 0.5,
                delay: gi * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div className="mb-4 flex items-center gap-2">
                <span className="font-display text-[10px] font-extrabold tabular-nums tracking-[0.12em] uppercase text-text-tertiary/60">
                  {String(gi + 1).padStart(2, "0")}
                </span>
                <span className="h-px flex-1 bg-border-subtle" />
                <p className="text-[11px] font-bold tracking-widest uppercase text-text-tertiary">
                  {group.category}
                </p>
              </div>
              <div>
                {group.items.map((item) => (
                  <FaqItem key={item.q} q={item.q} a={item.a} />
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom nudge — neutral, two channels */}
        <motion.div
          className="mt-12 sm:mt-14"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="mx-auto max-w-2xl rounded-2xl bg-elevated p-5 sm:p-6 ring-1 ring-inset ring-border-subtle">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sunken ring-1 ring-inset ring-border-subtle">
                  <MessageCircle
                    size={16}
                    strokeWidth={2}
                    className="text-text-secondary"
                  />
                </div>
                <div>
                  <p className="font-display text-[15px] font-bold tracking-tight text-text-primary leading-none">
                    Still have questions?
                  </p>
                  <p className="mt-1 text-[12px] text-text-tertiary">
                    We typically reply within 2 hours · 9am–6pm WAT
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Link
                  href="mailto:hello@mikrochop.com"
                  className="group inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-full bg-card px-4 py-2 text-[12px] font-semibold text-text-secondary ring-1 ring-inset ring-border-subtle hover:bg-sunken hover:text-text-primary hover:ring-text-primary/20 transition-all"
                >
                  <Mail size={12} strokeWidth={2.5} />
                  Email us
                </Link>
                <Link
                  href="#contact"
                  className="group inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-full bg-text-primary px-4 py-2 text-[12px] font-semibold text-background shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:bg-text-primary/92 transition-all"
                >
                  Chat with us
                  <ArrowRight
                    size={11}
                    strokeWidth={2.5}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
