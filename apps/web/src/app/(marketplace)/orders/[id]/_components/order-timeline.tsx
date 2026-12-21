"use client"

import {
  Bell,
  Check,
  ChefHat,
  HandPlatter,
  ReceiptText,
  ShoppingBag,
  Utensils,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { FulfillmentMode } from "../../../components/marketplace/place-card"

type Step = {
  id: string
  label: string
  icon: LucideIcon
}

const stepsByMode: Record<FulfillmentMode, Step[]> = {
  "dine-in": [
    { id: "confirmed",  label: "Confirmed",    icon: ReceiptText },
    { id: "preparing",  label: "Preparing",    icon: ChefHat     },
    { id: "almost",     label: "Almost ready", icon: Bell        },
    { id: "ready",      label: "Table ready",  icon: Utensils    },
    { id: "seated",     label: "Enjoying",     icon: HandPlatter },
  ],
  "takeaway": [
    { id: "confirmed",  label: "Confirmed",        icon: ReceiptText },
    { id: "preparing",  label: "Preparing",        icon: ChefHat     },
    { id: "waiting",    label: "Waiting for you",  icon: Bell        },
    { id: "ready",      label: "Ready to pickup",  icon: ShoppingBag },
    { id: "picked",     label: "Picked up",        icon: HandPlatter },
  ],
}

function statusToStep(orderStatus: string): number {
  switch (orderStatus.toUpperCase()) {
    case "PENDING":
    case "CONFIRMED":
      return 0
    case "PREPARING":
      return 1
    case "READY":
      return 3
    case "COMPLETED":
      return 4
    default:
      return 0
  }
}

interface OrderTimelineProps {
  mode: FulfillmentMode
  orderStatus?: string
}

export function OrderTimeline({ mode, orderStatus = "CONFIRMED" }: OrderTimelineProps) {
  const steps = stepsByMode[mode]
  const totalSteps = steps.length
  const currentStep = statusToStep(orderStatus)
  const progressPct = totalSteps > 1 ? (currentStep / (totalSteps - 1)) * 100 : 0
  const currentLabel = steps[currentStep]?.label
  const isCancelled = orderStatus?.toUpperCase() === "CANCELLED"

  return (
    <section className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3 md:px-5">
        <div className="flex items-center gap-2">
          {isCancelled ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-destructive ring-1 ring-inset ring-destructive/20">
              Cancelled
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-success ring-1 ring-inset ring-success/20">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              Live
            </span>
          )}
          <span className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{currentLabel}</span>
          </span>
        </div>
        {!isCancelled && (
          <p className="text-[11px] text-muted-foreground tabular-nums">
            Step{" "}
            <span className="font-semibold text-foreground">
              {Math.min(currentStep + 1, totalSteps)}
            </span>{" "}
            of {totalSteps}
          </p>
        )}
      </header>

      {/* Horizontal stepper */}
      <div className="hide-scrollbar overflow-x-auto px-4 pt-5 pb-4 md:px-6 md:pt-6 md:pb-5">
        <div className="relative min-w-max md:min-w-0">
          {/* Progress bar */}
          <div className="absolute left-5 right-5 top-4.5 h-1 rounded-full bg-secondary ring-1 ring-inset ring-border/60">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700 ease-out",
                isCancelled ? "bg-destructive/40" : "bg-primary",
              )}
              style={{ width: `${isCancelled ? 0 : progressPct}%` }}
            />
          </div>

          {/* Steps */}
          <ol className="relative flex items-start justify-between gap-1">
            {steps.map((step, i) => {
              const Icon = step.icon
              const isCompleted = i < currentStep && !isCancelled
              const isCurrent = i === currentStep && !isCancelled

              return (
                <li
                  key={step.id}
                  className="flex shrink-0 flex-col items-center gap-2"
                  style={{ width: `${100 / totalSteps}%`, minWidth: "85px" }}
                >
                  <span
                    className={cn(
                      "relative flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300",
                      isCompleted &&
                        "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]",
                      isCurrent && [
                        "bg-attention text-attention-foreground scale-110",
                        "ring-[5px] ring-attention/20",
                        "shadow-[0_3px_8px_-1px_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,0.2)]",
                      ],
                      !isCompleted && !isCurrent &&
                        "bg-card text-muted-foreground ring-1 ring-inset ring-border",
                    )}
                  >
                    {isCompleted ? (
                      <Check size={15} strokeWidth={2.75} />
                    ) : (
                      <Icon size={14} strokeWidth={2.5} />
                    )}
                    {isCurrent && (
                      <span className="absolute inset-0 -m-1 rounded-full bg-attention/30 animate-ping" />
                    )}
                  </span>

                  <p
                    className={cn(
                      "text-center text-[11px] leading-tight",
                      isCurrent && "font-bold text-foreground",
                      isCompleted && "font-semibold text-foreground/80",
                      !isCompleted && !isCurrent && "font-medium text-muted-foreground",
                    )}
                  >
                    {step.label}
                  </p>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
