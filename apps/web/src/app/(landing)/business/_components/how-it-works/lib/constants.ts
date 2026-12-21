import { Store, Smartphone, Users, TrendingUp } from "lucide-react";

/**
 * Four-step palette — each step gets its own restrained tone.
 * No orange/action: neutral + growth + violet + sky.
 */
export type StepAccent = "neutral" | "growth" | "violet" | "sky";

export const STEP_ACCENT: Record<
  StepAccent,
  {
    num: string;
    icon: string;
    iconBg: string;
    iconRing: string;
    stat: string;
    dotRail: string;
  }
> = {
  neutral: {
    num: "text-text-tertiary/20",
    icon: "text-text-primary",
    iconBg: "bg-text-primary/5",
    iconRing: "ring-border-subtle",
    stat: "text-text-primary",
    dotRail: "bg-text-primary",
  },
  growth: {
    num: "text-growth/20",
    icon: "text-growth",
    iconBg: "bg-growth/10",
    iconRing: "ring-growth/20",
    stat: "text-growth",
    dotRail: "bg-growth",
  },
  violet: {
    num: "text-violet-500/20",
    icon: "text-violet-600 dark:text-violet-400",
    iconBg: "bg-violet-500/10",
    iconRing: "ring-violet-500/25",
    stat: "text-violet-600 dark:text-violet-400",
    dotRail: "bg-violet-500",
  },
  sky: {
    num: "text-sky-500/20",
    icon: "text-sky-600 dark:text-sky-400",
    iconBg: "bg-sky-500/10",
    iconRing: "ring-sky-500/25",
    stat: "text-sky-600 dark:text-sky-400",
    dotRail: "bg-sky-500",
  },
};

export const STEPS = [
  {
    number: "01",
    icon: Store,
    title: "Set up your operation",
    body: "Add your menu, set prices, configure your terminals and rooms. Most operators are live in under 24 hours — no tech background needed.",
    stat: "24 hrs",
    statLabel: "Average go-live time",
    accent: "neutral" as StepAccent,
  },
  {
    number: "02",
    icon: Smartphone,
    title: "Start taking orders",
    body: "Your floor staff take orders on any Android device. Tickets route to the kitchen instantly. Works fully offline — no internet, no problem.",
    stat: "3×",
    statLabel: "Faster order processing",
    accent: "growth" as StepAccent,
  },
  {
    number: "03",
    icon: Users,
    title: "Manage your team",
    body: "Assign roles, track waiter performance, and lock down access by staff level. Your managers see everything. Floor staff see only what they need.",
    stat: "Unlimited",
    statLabel: "Staff accounts",
    accent: "violet" as StepAccent,
  },
  {
    number: "04",
    icon: TrendingUp,
    title: "Know your numbers",
    body: "Every sale, every item, every shift — tracked automatically. Open your dashboard each morning and know exactly where your business stands.",
    stat: "Live",
    statLabel: "P&L dashboard",
    accent: "sky" as StepAccent,
  },
] as const;
