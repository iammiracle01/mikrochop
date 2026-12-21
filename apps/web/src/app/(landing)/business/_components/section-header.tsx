"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

interface SectionHeaderProps {
  /** Small eyebrow label above the title */
  eyebrow: string;
  /** Optional icon for the eyebrow chip */
  icon?: LucideIcon;
  /** Optional live pulse dot instead of an icon */
  pulse?: boolean;
  /** Main heading (rendered bold) */
  title: string;
  /** Trailing part of the heading, rendered muted */
  titleMuted?: string;
  /** Supporting sentence under the heading */
  subtitle: string;
}

/**
 * Centered section header — the simple, image-led landing pattern.
 * One consistent eyebrow → headline → subtext stack, centered, used across
 * every body section so the page reads as a calm, repeating rhythm.
 */
export function SectionHeader({
  eyebrow,
  icon: Icon,
  pulse,
  title,
  titleMuted,
  subtitle,
}: SectionHeaderProps) {
  return (
    <motion.div
      className="mx-auto mb-12 sm:mb-16 flex max-w-2xl flex-col items-center text-center"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-text-tertiary ring-1 ring-inset ring-border-subtle">
        {pulse ? (
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-growth opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-growth" />
          </span>
        ) : (
          Icon && <Icon size={11} strokeWidth={2.5} className="text-text-secondary" />
        )}
        {eyebrow}
      </span>

      <h2 className="mt-5 font-display text-3xl font-bold leading-[1.05] tracking-tight text-text-primary sm:text-4xl lg:text-5xl xl:text-[52px]">
        {title}
        {titleMuted && (
          <>
            {" "}
            <span className="text-text-tertiary">{titleMuted}</span>
          </>
        )}
      </h2>

      <p className="mt-5 max-w-xl text-[14px] leading-relaxed text-text-secondary sm:text-[15px]">
        {subtitle}
      </p>
    </motion.div>
  );
}
