"use client";
import { motion } from "framer-motion";
import {
  Store,
  ClipboardList,
  Package,
  Users,
  BarChart3,
  CreditCard,
} from "lucide-react";
import { SectionHeader } from "../section-header";

const TOOLS = [
  { icon: Store, title: "Online storefront", desc: "A branded menu customers order from in minutes." },
  { icon: ClipboardList, title: "Orders & kitchen", desc: "One live queue feeding a real-time kitchen board." },
  { icon: Package, title: "Inventory", desc: "Stock tracking with alerts before you run out." },
  { icon: Users, title: "Team & roles", desc: "Staff accounts with permissions down to the button." },
  { icon: BarChart3, title: "Reports", desc: "Daily revenue, top sellers, and peak-hour insights." },
  { icon: CreditCard, title: "Payments", desc: "Cash, card, and transfer in one simple checkout." },
] as const;

export function Features() {
  return (
    <section className="bg-background py-16 sm:py-20 lg:py-24 border-t border-border-subtle">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="The full toolkit"
          title="One app for"
          titleMuted="all of it."
          subtitle="No add-ons, no extra logins. Every tool your food business needs is already here."
        />

        <div className="overflow-hidden rounded-2xl ring-1 ring-border-subtle">
          <div className="grid grid-cols-1 gap-px bg-border-subtle sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map((t, i) => {
              const Icon = t.icon;
              return (
                <motion.div
                  key={t.title}
                  className="flex flex-col gap-3 bg-background p-6 sm:p-8"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.4, delay: (i % 3) * 0.06 }}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-sunken text-text-primary">
                    <Icon size={18} strokeWidth={2} />
                  </div>
                  <h3 className="mt-1 font-display text-[17px] font-bold tracking-tight text-text-primary">
                    {t.title}
                  </h3>
                  <p className="text-[14px] leading-relaxed text-text-secondary">
                    {t.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
