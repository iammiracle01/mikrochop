"use client"

import { useEffect, useState } from "react"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { useAuth } from "./auth-context"

type Step = "phone" | "code"

export function SignInDialog() {
  const {
    signInDialogOpen,
    setSignInDialogOpen,
    requestPhoneOtp,
    phoneOtpLogin,
  } = useAuth()

  const [step, setStep] = useState<Step>("phone")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [isNewUser, setIsNewUser] = useState(false)
  const [resendIn, setResendIn] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reset = () => {
    setStep("phone")
    setPhone("")
    setCode("")
    setFirstName("")
    setLastName("")
    setIsNewUser(false)
    setResendIn(0)
    setBusy(false)
    setError(null)
  }

  // Resend cooldown timer
  useEffect(() => {
    if (resendIn <= 0) return
    const t = setInterval(() => setResendIn((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [resendIn])

  // `phone` holds raw digits the user typed (no country code, no spaces).
  // We normalize to E.164 (+234…) only at the point of sending.

  // ── Step 1 — send OTP ──
  const handleSendCode = async () => {
    setError(null)
    if (!isValidNigerianLocal(phone)) {
      setError("Enter a valid Nigerian mobile number")
      return
    }
    setBusy(true)
    try {
      const { isNewUser: isNew } = await requestPhoneOtp(toE164(phone))
      setIsNewUser(isNew)
      setStep("code")
      setResendIn(45)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setBusy(false)
    }
  }

  // ── Step 2 — verify OTP ──
  const handleVerifyCode = async () => {
    setError(null)
    if (code.length < 4) {
      setError("Enter the code we sent")
      return
    }
    if (isNewUser && !firstName.trim()) {
      setError("Tell us what to call you")
      return
    }
    setBusy(true)
    try {
      await phoneOtpLogin({
        phone: toE164(phone),
        code,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
      })
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't verify code")
    } finally {
      setBusy(false)
    }
  }

  // ── Resend ──
  const handleResend = async () => {
    if (resendIn > 0) return
    setError(null)
    try {
      await requestPhoneOtp(toE164(phone))
      setResendIn(45)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't resend")
    }
  }

  return (
    <Dialog
      open={signInDialogOpen}
      onOpenChange={(open) => {
        setSignInDialogOpen(open)
        if (!open) reset()
      }}
    >
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        {/* Branded header */}
        <div className="relative bg-secondary px-6 pt-6 pb-5 ring-1 ring-inset ring-border/40">
          {step === "code" && (
            <button
              type="button"
              onClick={() => {
                setStep("phone")
                setCode("")
                setError(null)
              }}
              aria-label="Back"
              className="absolute left-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-foreground/70 hover:bg-background hover:text-foreground transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={2.5} />
            </button>
          )}

          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.08)]">
            <Sparkles size={17} strokeWidth={2.25} />
          </div>
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold tracking-tight md:text-2xl">
              {step === "phone"
                ? "Sign in to continue"
                : isNewUser
                  ? "Welcome — let's get you set up"
                  : "Welcome back"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {step === "phone"
                ? "We'll text you a code — no password needed."
                : isNewUser
                  ? `We sent a code to ${formatPreview(phone)}. Enter it below and tell us your name.`
                  : `We sent a code to ${formatPreview(phone)}.`}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* ── STEP 1: phone ───────────────────────────────────── */}
        {step === "phone" && (
          <div className="p-6 space-y-3.5">
            <div>
              <Label>Phone number</Label>
              <NigerianPhoneInput
                value={phone}
                onChange={setPhone}
                onSubmit={handleSendCode}
              />
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Enter your number — with or without the leading 0. We'll text the
                code to {phone ? formatPreview(phone) : "+234 …"}.
              </p>
            </div>

            {error && <ErrorBanner message={error} />}

            <PrimaryButton
              onClick={handleSendCode}
              disabled={busy || !phone.trim()}
              busy={busy}
              busyLabel="Sending code…"
              icon={<MessageSquare size={13} strokeWidth={2.5} />}
            >
              Continue with SMS code
            </PrimaryButton>

            <p className="flex items-start gap-1.5 pt-1 text-[11px] leading-relaxed text-muted-foreground">
              <ShieldCheck
                size={11}
                strokeWidth={2.25}
                className="mt-0.5 shrink-0 text-success"
              />
              <span>
                By continuing you agree to our terms. We won't share your number.
              </span>
            </p>
          </div>
        )}

        {/* ── STEP 2: code ────────────────────────────────────── */}
        {step === "code" && (
          <div className="p-6 space-y-3.5">
            <div>
              <Label>6-digit code</Label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                autoFocus
                placeholder="······"
                className="w-full h-14 rounded-xl bg-secondary px-4 text-center font-display text-2xl font-bold tracking-[0.4em] tabular-nums text-foreground ring-1 ring-inset ring-border/70 focus:bg-background focus:ring-foreground/30 outline-none placeholder:text-muted-foreground/40 transition-all"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && code.length >= 4) {
                    e.preventDefault()
                    handleVerifyCode()
                  }
                }}
              />

              <p className="mt-2 text-[11.5px] text-muted-foreground text-center">
                Didn't get a code?{" "}
                {resendIn > 0 ? (
                  <span className="text-muted-foreground/70 tabular-nums">
                    Resend in {resendIn}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResend}
                    className="font-semibold text-foreground underline-offset-2 hover:underline"
                  >
                    Resend
                  </button>
                )}
              </p>
            </div>

            {/* Name fields — shown only when this phone isn't registered yet. */}
            {isNewUser && (
              <div className="space-y-2 rounded-xl bg-secondary/40 px-3 py-3 ring-1 ring-inset ring-border/40">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Tell us about you
                </p>
                <InputShell>
                  <UserIcon
                    size={14}
                    strokeWidth={2.25}
                    className="text-muted-foreground"
                  />
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    autoComplete="given-name"
                    className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                  />
                </InputShell>
                <InputShell>
                  <UserIcon
                    size={14}
                    strokeWidth={2.25}
                    className="text-muted-foreground"
                  />
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name (optional)"
                    autoComplete="family-name"
                    className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                  />
                </InputShell>
              </div>
            )}

            {error && <ErrorBanner message={error} />}

            <PrimaryButton
              onClick={handleVerifyCode}
              disabled={
                busy ||
                code.length < 4 ||
                (isNewUser && !firstName.trim())
              }
              busy={busy}
              busyLabel={isNewUser ? "Creating account…" : "Verifying…"}
            >
              {isNewUser ? "Create account" : "Verify and continue"}
            </PrimaryButton>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ─── UI sub-components ───────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </span>
  )
}

function InputShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-11 items-center gap-2 rounded-xl bg-secondary px-3 ring-1 ring-inset ring-border/70 focus-within:ring-foreground/30 focus-within:bg-background transition-all">
      {children}
    </div>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-destructive/8 px-3 py-2 ring-1 ring-inset ring-destructive/25"
    >
      <AlertCircle
        size={13}
        strokeWidth={2.25}
        className="mt-0.5 shrink-0 text-destructive"
      />
      <p className="text-[12.5px] text-destructive leading-snug">{message}</p>
    </div>
  )
}

function PrimaryButton({
  children,
  busy,
  busyLabel,
  icon,
  type = "button",
  ...rest
}: {
  children: React.ReactNode
  busy?: boolean
  busyLabel?: string
  icon?: React.ReactNode
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      {...rest}
      className={cn(
        "mt-1 flex w-full items-center justify-center gap-1.5 rounded-full h-11 text-[13px] font-semibold transition-all",
        "bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]",
        "hover:shadow-[0_4px_10px_-2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.12)]",
        "active:scale-[0.98]",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]",
      )}
    >
      {busy ? (
        busyLabel ?? "Working…"
      ) : (
        <>
          {icon}
          {children}
          <ArrowRight size={13} strokeWidth={2.5} />
        </>
      )}
    </button>
  )
}

// ─── Nigerian phone input ────────────────────────────────────────
// Locks the +234 country code as a fixed chip on the left and only accepts
// digits in the input. Accepts both `0803...` (local) and `803...` (no zero)
// — both normalize to `+2348035550123` on submit.

function NigerianPhoneInput({
  value,
  onChange,
  onSubmit,
}: {
  value: string
  onChange: (digits: string) => void
  onSubmit: () => void
}) {
  // Strip the user-typed leading 0 for display formatting, but keep it in
  // state so the input feels natural ("oh I typed 0803, the 0 is still there").
  const display = formatLocal(value)

  return (
    <div className="flex h-11 items-stretch rounded-xl bg-secondary ring-1 ring-inset ring-border/70 focus-within:ring-foreground/30 focus-within:bg-background transition-all overflow-hidden">
      {/* Country prefix chip */}
      <div className="flex items-center gap-1.5 pl-3 pr-3 border-r border-border/70 select-none">
        <span className="text-base leading-none" aria-hidden>
          🇳🇬
        </span>
        <span className="font-semibold text-sm tabular-nums text-foreground">
          +234
        </span>
      </div>
      <input
        type="tel"
        inputMode="numeric"
        value={display}
        onChange={(e) => {
          // Keep only digits, cap at 11 (allows the leading 0 form)
          const digits = e.target.value.replace(/\D/g, "").slice(0, 11)
          onChange(digits)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            onSubmit()
          }
        }}
        placeholder="803 555 0123"
        autoFocus
        autoComplete="tel-national"
        className="flex-1 min-w-0 bg-transparent px-3 text-sm tabular-nums text-foreground outline-none placeholder:text-muted-foreground"
        aria-label="Phone number"
      />
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────

/** Strip leading 0, return the 10-digit national part. */
function stripLeadingZero(digits: string): string {
  return digits.startsWith("0") ? digits.slice(1) : digits
}

/** Auto-format for display — adds spaces as `0803 555 0123` or `803 555 0123`. */
function formatLocal(digits: string): string {
  if (!digits) return ""
  // With leading 0 → 4-3-4 groups: 0803 555 0123
  // Without leading 0 → 3-3-4 groups: 803 555 0123
  if (digits.startsWith("0")) {
    return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 11)]
      .filter(Boolean)
      .join(" ")
  }
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 10)]
    .filter(Boolean)
    .join(" ")
}

/** Convert what the user typed into E.164 (e.g. +2348035550123). */
function toE164(digits: string): string {
  const stripped = stripLeadingZero(digits.replace(/\D/g, ""))
  return `+234${stripped}`
}

/** Pretty preview for the description text — "+234 803 555 0123". */
function formatPreview(digits: string): string {
  const stripped = stripLeadingZero(digits.replace(/\D/g, ""))
  if (!stripped) return "+234 …"
  const groups = [
    stripped.slice(0, 3),
    stripped.slice(3, 6),
    stripped.slice(6, 10),
  ].filter(Boolean)
  return `+234 ${groups.join(" ")}`
}

/** Validate a Nigerian mobile number. After stripping the leading 0, the
 *  national number must be 10 digits starting with 7, 8, or 9 (MTN, Airtel,
 *  Glo, 9mobile prefixes all start in that range). */
function isValidNigerianLocal(digits: string): boolean {
  const stripped = stripLeadingZero(digits.replace(/\D/g, ""))
  return /^[789]\d{9}$/.test(stripped)
}
