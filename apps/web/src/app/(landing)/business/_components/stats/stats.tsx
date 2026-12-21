"use client";
import { motion } from "framer-motion";

const STATS = [
  { value: "5 min", label: "To set up your store" },
  { value: "24 hrs", label: "To go fully live" },
  { value: "₦0", label: "To get started" },
  { value: "1 app", label: "For your whole operation" },
] as const;

export function Stats() {
  return (
    <section className="border-b border-border-subtle bg-background">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 divide-x divide-y divide-border-subtle sm:grid-cols-4 sm:divide-y-0">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              className="flex flex-col items-center justify-center px-4 py-8 text-center sm:py-10"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
            >
              <span className="font-display text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
                {s.value}
              </span>
              <span className="mt-1.5 text-[12px] font-medium text-text-tertiary sm:text-[13px]">
                {s.label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
