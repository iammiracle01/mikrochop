import { ShoppingBag, Utensils, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { FulfillmentMode } from "./place-card"

export const fulfillmentMeta: Record<
  FulfillmentMode,
  { icon: LucideIcon; label: string; shortLabel: string }
> = {
  "dine-in": { icon: Utensils, label: "Dine-in", shortLabel: "Dine-in" },
  "takeaway": { icon: ShoppingBag, label: "Takeaway", shortLabel: "Takeaway" },
}

const orderedModes: FulfillmentMode[] = ["dine-in", "takeaway"]

interface FulfillmentBadgesProps {
  modes: FulfillmentMode[]
  size?: "sm" | "md"
  variant?: "icon" | "chip"
  className?: string
}

export function FulfillmentBadges({
  modes,
  size = "sm",
  variant = "icon",
  className,
}: FulfillmentBadgesProps) {
  // Render in fixed order regardless of input order
  const supported = orderedModes.filter((m) => modes.includes(m))

  if (supported.length === 0) return null

  if (variant === "chip") {
    return (
      <div className={cn("flex flex-wrap gap-1", className)}>
        {supported.map((mode) => {
          const meta = fulfillmentMeta[mode]
          const Icon = meta.icon
          return (
            <span
              key={mode}
              className={cn(
                "inline-flex items-center gap-1 rounded-full bg-secondary text-foreground/80",
                "ring-1 ring-inset ring-border/40",
                size === "md"
                  ? "px-2.5 py-1 text-[11px] font-semibold"
                  : "px-2 py-0.5 text-[10px] font-semibold"
              )}
            >
              <Icon
                size={size === "md" ? 12 : 10}
                strokeWidth={2.25}
              />
              {meta.label}
            </span>
          )
        })}
      </div>
    )
  }

  // Icon-only variant — compact row of icons with tooltips
  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      {supported.map((mode) => {
        const meta = fulfillmentMeta[mode]
        const Icon = meta.icon
        return (
          <span
            key={mode}
            title={meta.label}
            aria-label={meta.label}
            className={cn(
              "inline-flex items-center gap-0.5 text-muted-foreground"
            )}
          >
            <Icon
              size={size === "md" ? 13 : 11}
              strokeWidth={2.25}
            />
          </span>
        )
      })}
    </div>
  )
}
