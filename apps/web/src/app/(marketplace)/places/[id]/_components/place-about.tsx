"use client"

import { useState } from "react"
import {
  Clock, MapPin, Phone, Star, MessageSquare, CalendarCheck,
  Globe, ExternalLink, ChevronDown, Mail,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { Place } from "../../../components/marketplace/place-card"
import { MessageDialog } from "./message-dialog"

interface PlaceAboutProps {
  place: Place
}

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const
const DAY_LABELS: Record<string, string> = {
  mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu",
  fri: "Fri", sat: "Sat", sun: "Sun",
}

function todayKey(): string {
  const keys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
  return keys[new Date().getDay()]
}

function formatSlots(slots: { open: string; close: string }[]): string {
  if (!slots?.length) return "Closed"
  return slots.map((s) => `${s.open}–${s.close}`).join(", ")
}

export function PlaceAbout({ place }: PlaceAboutProps) {
  const [msgOpen, setMsgOpen]         = useState(false)
  const [hoursOpen, setHoursOpen]     = useState(false)

  const hasDescription = !!place.description?.trim()
  const hasCuisines    = place.cuisine.length > 0
  const hasPhone       = !!place.phone
  const hasEmail       = !!place.email
  const hasWebsite     = !!place.website
  const hasAddress     = !!place.address
  const hasMap         = !!(place.latitude && place.longitude)
  const hasRatings     = place.reviewCount > 0
  const hasDineIn      = place.fulfillment.includes("dine-in")
  const hasHours       = !!place.openingHours && Object.keys(place.openingHours).length > 0
  const hasContactBlock = hasPhone || hasEmail || hasWebsite || hasAddress || hasHours

  const todaySlots  = place.openingHours?.[todayKey()] ?? null
  const isOpenToday = todaySlots && todaySlots.length > 0

  return (
    <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">

      {/* About + Cuisines — merged into one card */}
      {(hasDescription || hasCuisines) && (
        <div className="rounded-2xl border border-border/60 bg-card p-4 space-y-3">
          {hasDescription && (
            <div>
              <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                About
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground line-clamp-4">
                {place.description}
              </p>
            </div>
          )}
          {hasCuisines && (
            <div>
              <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Cuisine
              </h3>
              <div className="flex flex-wrap gap-1">
                {place.cuisine.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-foreground/80"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Contact + Hours — merged into one card */}
      {hasContactBlock && (
        <div className="rounded-2xl border border-border/60 bg-card divide-y divide-border/50">

          {/* Hours row — collapsible weekly schedule */}
          {hasHours && (
            <div className="p-3">
              <button
                type="button"
                onClick={() => setHoursOpen((o) => !o)}
                className="flex w-full items-center gap-2.5 text-left"
              >
                <Clock size={13} strokeWidth={2.25} className="shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">
                    {formatSlots(todaySlots ?? [])}
                  </p>
                  {isOpenToday && (
                    <p className="text-[11px] text-success">Open now</p>
                  )}
                </div>
                <ChevronDown
                  size={13}
                  strokeWidth={2.25}
                  className={cn(
                    "shrink-0 text-muted-foreground transition-transform duration-200",
                    hoursOpen && "rotate-180"
                  )}
                />
              </button>

              {hoursOpen && (
                <div className="mt-2.5 space-y-1 pl-[21px]">
                  {DAYS.map((d) => {
                    const slots  = place.openingHours?.[d] ?? []
                    const isToday = d === todayKey()
                    return (
                      <div key={d} className="flex items-center justify-between gap-2">
                        <span className={cn("text-xs font-medium", isToday ? "text-foreground" : "text-muted-foreground")}>
                          {DAY_LABELS[d]}
                        </span>
                        <span className={cn("text-xs", isToday ? "font-semibold text-foreground" : "text-muted-foreground")}>
                          {formatSlots(slots)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {hasAddress && (
            <div className="flex items-start gap-2.5 p-3">
              <MapPin size={13} strokeWidth={2.25} className="mt-0.5 shrink-0 text-muted-foreground" />
              {hasMap ? (
                <a
                  href={`https://maps.google.com/?q=${place.latitude},${place.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-1 text-sm font-medium text-foreground hover:text-foreground/70 transition-colors"
                >
                  {place.address}
                  <ExternalLink size={10} className="mt-1 shrink-0 text-muted-foreground" />
                </a>
              ) : (
                <p className="text-sm font-medium text-foreground">{place.address}</p>
              )}
            </div>
          )}

          {hasPhone && (
            <div className="flex items-center gap-2.5 p-3">
              <Phone size={13} strokeWidth={2.25} className="shrink-0 text-muted-foreground" />
              <a href={`tel:${place.phone}`} className="text-sm font-medium text-foreground hover:text-foreground/70 transition-colors">
                {place.phone}
              </a>
            </div>
          )}

          {hasEmail && (
            <div className="flex items-center gap-2.5 p-3">
              <Mail size={13} strokeWidth={2.25} className="shrink-0 text-muted-foreground" />
              <a href={`mailto:${place.email}`} className="truncate text-sm font-medium text-foreground hover:text-foreground/70 transition-colors">
                {place.email}
              </a>
            </div>
          )}

          {hasWebsite && (
            <div className="flex items-center gap-2.5 p-3">
              <Globe size={13} strokeWidth={2.25} className="shrink-0 text-muted-foreground" />
              <a
                href={place.website!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-foreground hover:text-foreground/70 transition-colors"
              >
                <span className="truncate">{place.website?.replace(/^https?:\/\//, "")}</span>
                <ExternalLink size={10} className="shrink-0 text-muted-foreground" />
              </a>
            </div>
          )}
        </div>
      )}

      {/* Ratings summary */}
      {hasRatings && (
        <div className="rounded-2xl border border-border/60 bg-card p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Reviews
            </h3>
            <div className="flex items-center gap-1">
              <Star size={11} className="fill-foreground text-foreground" />
              <span className="text-sm font-bold text-foreground">{place.rating.toFixed(1)}</span>
              <span className="text-xs text-muted-foreground">({place.reviewCount})</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {[5, 4, 3, 2, 1].map((star) => (
              <div key={star} className="flex items-center gap-2">
                <span className="w-3 text-right text-[10px] font-medium text-muted-foreground">{star}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-foreground/70"
                    style={{
                      width: star === Math.round(place.rating)
                        ? `${Math.min(100, 40 + (place.rating - Math.round(place.rating) + 1) * 30)}%`
                        : star > place.rating ? "5%" : "30%",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2">
        {hasDineIn && (
          <button
            type="button"
            className="flex w-full items-center gap-2.5 rounded-2xl border border-border/60 bg-card p-3 text-left transition-colors hover:bg-secondary/40"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary">
              <CalendarCheck size={13} strokeWidth={2.25} className="text-foreground/70" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">Reserve a table</p>
              <p className="text-[11px] text-muted-foreground">Book ahead to secure your spot</p>
            </div>
          </button>
        )}

        <button
          type="button"
          onClick={() => setMsgOpen(true)}
          className="flex w-full items-center gap-2.5 rounded-2xl border border-border/60 bg-card p-3 text-left transition-colors hover:bg-secondary/40"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary">
            <MessageSquare size={13} strokeWidth={2.25} className="text-foreground/70" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">Message {place.name}</p>
            <p className="text-[11px] text-muted-foreground">Ask about the menu or hours</p>
          </div>
        </button>
      </div>

      <MessageDialog
        open={msgOpen}
        onClose={() => setMsgOpen(false)}
        placeName={place.name}
        slug={place.id}
      />
    </aside>
  )
}
