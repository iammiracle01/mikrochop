"use client";
import { motion } from "framer-motion";
import { Check, type LucideIcon, ClipboardList, BarChart3, ChefHat } from "lucide-react";
import { SectionHeader } from "../section-header";

const img = (id: string) =>
  `https://images.unsplash.com/${id}?w=1100&h=900&fit=crop&q=80`;

interface Row {
  eyebrow: string;
  icon: LucideIcon;
  title: string;
  body: string;
  points: string[];
  image: string;
  alt: string;
}

const ROWS: Row[] = [
  {
    eyebrow: "Orders",
    icon: ClipboardList,
    title: "Take every order in one place.",
    body: "Dine-in, takeaway, and scheduled pickup all land in a single queue. Your staff stop juggling notebooks and start moving.",
    points: ["One screen for every channel", "Kitchen board updates live"],
    image: img("photo-1556909114-f6e7ad7d3136"),
    alt: "A kitchen in service",
  },
  {
    eyebrow: "Money",
    icon: BarChart3,
    title: "Know exactly what you made today.",
    body: "Live revenue, top dishes, and peak hours — updated as orders close. Export a clean report in one tap, no accountant required.",
    points: ["Real-time revenue", "One-tap reports"],
    image: img("photo-1504674900247-0877df9cc836"),
    alt: "A table of Nigerian dishes",
  },
  {
    eyebrow: "Control",
    icon: ChefHat,
    title: "Run your kitchen and team with confidence.",
    body: "Track stock before you run out, set staff roles and permissions, and keep the whole floor in sync from any phone or tablet.",
    points: ["Low-stock alerts", "Role-based access"],
    image: img("photo-1414235077428-338989a2e8c0"),
    alt: "A restaurant dining room",
  },
];

export function Showcase() {
  return (
    <section
      id="features"
      className="bg-background py-16 sm:py-20 lg:py-24 border-t border-border-subtle"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Why Mikrochop"
          title="Everything your business needs,"
          titleMuted="nothing it doesn't."
          subtitle="A single, simple app that runs the floor, the kitchen, and the books — built for how Nigerian food businesses actually work."
        />

        <div className="flex flex-col gap-16 sm:gap-24">
          {ROWS.map((row, i) => (
            <ShowcaseRow key={row.title} row={row} flip={i % 2 === 1} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ShowcaseRow({ row, flip }: { row: Row; flip: boolean }) {
  const Icon = row.icon;
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      {/* Image */}
      <motion.div
        className={flip ? "lg:order-2" : ""}
        initial={{ opacity: 0, scale: 0.97 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="relative aspect-[5/4] w-full overflow-hidden rounded-3xl ring-1 ring-border-subtle shadow-[0_30px_70px_-34px_rgba(0,0,0,0.45)]">
          <img
            src={row.image}
            alt={row.alt}
            className="h-full w-full object-cover"
          />
        </div>
      </motion.div>

      {/* Text */}
      <motion.div
        className={flip ? "lg:order-1" : ""}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-text-tertiary ring-1 ring-inset ring-border-subtle">
          <Icon size={11} strokeWidth={2.5} className="text-text-secondary" />
          {row.eyebrow}
        </span>

        <h3 className="mt-5 font-display text-2xl font-bold leading-[1.1] tracking-tight text-text-primary sm:text-3xl lg:text-[34px]">
          {row.title}
        </h3>

        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-text-secondary">
          {row.body}
        </p>

        <ul className="mt-6 flex flex-col gap-2.5">
          {row.points.map((p) => (
            <li key={p} className="flex items-center gap-2.5 text-[14px] text-text-primary">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-growth/10 ring-1 ring-inset ring-growth/20">
                <Check size={11} strokeWidth={3} className="text-growth" />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}
