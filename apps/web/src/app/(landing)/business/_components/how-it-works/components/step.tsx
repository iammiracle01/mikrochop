"use client";

import { motion } from "framer-motion";
import { STEP_ACCENT, StepAccent } from "../lib/constants";
import { LucideIcon } from "lucide-react";

interface StepProps {
  number: string;
  icon: LucideIcon;
  title: string;
  body: string;
  stat: string;
  statLabel: string;
  accent: StepAccent;
  index: number;
  isLast: boolean;
}

export function Step({
  number,
  icon: Icon,
  title,
  body,
  stat,
  statLabel,
  accent,
  index,
  isLast,
}: StepProps) {
  const a = STEP_ACCENT[accent];

  return (
    <motion.div
      className="relative flex flex-col"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{
        duration: 0.5,
        delay: index * 0.1,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {/* Connector line — runs from this step's icon to the next */}
      {!isLast && (
        <div
          aria-hidden
          className="hidden lg:block absolute top-[22px] left-[60px] right-[-12px] h-px bg-linear-to-r from-border-subtle via-border-subtle to-transparent"
        />
      )}

      {/* Icon + step number row */}
      <div className="flex items-center gap-3 mb-5">
        <div
          className={`w-11 h-11 rounded-xl ring-1 ring-inset flex items-center justify-center shrink-0 transition-all duration-200 ${a.iconBg} ${a.iconRing}`}
        >
          <Icon size={17} strokeWidth={2} className={a.icon} />
        </div>
        <span
          className={`font-display text-[34px] font-black tracking-tight tabular-nums leading-none ${a.num}`}
        >
          {number}
        </span>
      </div>

      {/* Copy */}
      <h3 className="font-display text-base sm:text-[17px] font-bold text-text-primary leading-snug mb-2 tracking-tight">
        {title}
      </h3>
      <p className="text-[13px] text-text-tertiary leading-relaxed flex-1 mb-5">
        {body}
      </p>

      {/* Stat footer — stacked so long values like "Unlimited" don't collide with the label */}
      <div className="mt-auto pt-4 border-t border-border-subtle">
        <p
          className={`font-display text-xl sm:text-2xl font-extrabold tabular-nums leading-none ${a.stat}`}
        >
          {stat}
        </p>
        <p className="mt-1.5 text-[10px] text-text-tertiary font-bold uppercase tracking-[0.1em]">
          {statLabel}
        </p>
      </div>
    </motion.div>
  );
}
