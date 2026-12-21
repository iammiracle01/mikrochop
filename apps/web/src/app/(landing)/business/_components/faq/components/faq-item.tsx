"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { Plus, Minus } from "lucide-react";

interface FaqItemProps {
  q: string;
  a: string;
}

export function FaqItem({ q, a }: FaqItemProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-border-subtle last:border-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-start justify-between gap-4 py-5 text-left group"
      >
        <span
          className={`text-[14.5px] font-semibold leading-snug transition-colors duration-200 ${
            open
              ? "text-text-primary"
              : "text-text-secondary group-hover:text-text-primary"
          }`}
        >
          {q}
        </span>
        <span
          className={`mt-0.5 shrink-0 flex h-6 w-6 items-center justify-center rounded-full ring-1 ring-inset transition-all duration-200 ${
            open
              ? "ring-text-primary bg-text-primary text-background"
              : "ring-border-subtle bg-sunken text-text-tertiary group-hover:ring-text-primary/30 group-hover:text-text-primary"
          }`}
        >
          {open ? (
            <Minus size={12} strokeWidth={2.5} />
          ) : (
            <Plus size={12} strokeWidth={2.5} />
          )}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="pb-5 pr-10 text-[13.5px] text-text-tertiary leading-relaxed">
              {a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
