"use client";
import { STEPS } from "./lib/constants";
import { Step } from "./components/step";
import { SectionHeader } from "../section-header";
import { Route } from "lucide-react";

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative bg-background py-16 sm:py-20 lg:py-24 overflow-hidden border-t border-border-subtle"
    >
      {/* Ambient atmosphere — neutral, no orange */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full opacity-[0.04] blur-[140px] bg-text-primary" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        {/* Header */}
        <SectionHeader
          eyebrow="How it works"
          icon={Route}
          title="Up and running"
          titleMuted="in four steps."
          subtitle="The path from sign-up to your first automated insight — 24 hours, no engineers, no migration drama."
        />

        {/* Steps grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
          {STEPS.map((step, i) => (
            <Step
              key={step.number}
              {...step}
              index={i}
              isLast={i === STEPS.length - 1}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
