"use client"

/**
 * Nigerian phone input — locked +234 prefix chip on the left.
 *
 * Stores raw digits internally (with or without leading 0). The parent
 * receives the *E.164* form (e.g. "+2348035550123") via `onChange`, so
 * downstream code never has to deal with formatting.
 *
 * Validity is a 10-digit national number starting with 7, 8, or 9 (covers
 * all current Nigerian mobile prefixes).
 */

import { useEffect, useState } from "react"

interface Props {
  /** Current E.164 value, e.g. "+2348035550123". Empty string when not set. */
  value: string
  /** Called with the new E.164 value (or "" if user clears it). */
  onChange: (e164: string) => void
  hasError?: boolean
  autoFocus?: boolean
  placeholder?: string
  onBlur?: () => void
  name?: string
}

export function NigerianPhoneInput({
  value,
  onChange,
  hasError,
  autoFocus,
  placeholder = "803 555 0123",
  onBlur,
  name,
}: Props) {
  // Internal raw digits — what the user actually typed. Synced from `value`
  // prop on mount and when the parent resets it.
  const [digits, setDigits] = useState<string>(() => e164ToLocal(value))

  useEffect(() => {
    setDigits((prev) => {
      const next = e164ToLocal(value)
      // Avoid clobbering local edits if parent value already matches
      return next === prev ? prev : next
    })
  }, [value])

  const display = formatLocal(digits)

  const handle = (raw: string) => {
    const onlyDigits = raw.replace(/\D/g, "").slice(0, 11)
    setDigits(onlyDigits)
    onChange(onlyDigits.length ? toE164(onlyDigits) : "")
  }

  return (
    <div
      className={[
        "flex h-11 items-stretch overflow-hidden rounded-xl border bg-card transition-all",
        hasError
          ? "border-critical focus-within:ring-2 focus-within:ring-critical/10"
          : "border-border-subtle focus-within:border-growth focus-within:ring-2 focus-within:ring-growth/10",
      ].join(" ")}
    >
      <div className="flex shrink-0 select-none items-center gap-1.5 border-r border-border-subtle bg-sunken px-3">
        <span aria-hidden className="text-base leading-none">
          🇳🇬
        </span>
        <span className="text-sm font-semibold tabular-nums text-text-secondary">
          +234
        </span>
      </div>
      <input
        type="tel"
        inputMode="numeric"
        name={name}
        value={display}
        onChange={(e) => handle(e.target.value)}
        onBlur={onBlur}
        autoFocus={autoFocus}
        autoComplete="tel-national"
        placeholder={placeholder}
        aria-label="Phone number"
        className="min-w-0 flex-1 bg-transparent px-3 text-sm tabular-nums text-text-primary outline-none placeholder:text-text-disabled"
      />
    </div>
  )
}

// ── Helpers ─────────────────────────────────────────────────────────

function stripLeadingZero(digits: string): string {
  return digits.startsWith("0") ? digits.slice(1) : digits
}

export function toE164(digits: string): string {
  const stripped = stripLeadingZero(digits.replace(/\D/g, ""))
  return stripped ? `+234${stripped}` : ""
}

/** Convert a stored E.164 ("+2348035550123") back to local digits for editing. */
function e164ToLocal(e164: string): string {
  if (!e164) return ""
  if (e164.startsWith("+234")) return e164.slice(4).replace(/\D/g, "").slice(0, 11)
  // Anything else: just keep the digits the user might already have entered
  return e164.replace(/\D/g, "").slice(0, 11)
}

function formatLocal(digits: string): string {
  if (!digits) return ""
  if (digits.startsWith("0")) {
    return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 11)]
      .filter(Boolean)
      .join(" ")
  }
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 10)]
    .filter(Boolean)
    .join(" ")
}

export function isValidNigerianMobile(e164: string): boolean {
  if (!e164.startsWith("+234")) return false
  const national = e164.slice(4)
  return /^[789]\d{9}$/.test(national)
}
