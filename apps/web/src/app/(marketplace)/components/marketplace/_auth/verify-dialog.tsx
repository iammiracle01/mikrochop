"use client"

/**
 * VerifyDialog — shared email + phone verification dialog.
 *
 * Used from the profile page when the user wants to verify (or re-verify after
 * change) their email or phone. Auto-sends an OTP on open, accepts a 6-digit
 * code, and on success refreshes `/me` so the verified badge updates.
 */

import { useEffect, useRef, useState } from "react"
import { AlertCircle, ShieldCheck } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { authApi, meApi } from "@/lib/api/auth-api"
import { useAuthStore } from "@/lib/stores/auth-store"

type Channel = "email" | "phone"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  channel: Channel
  target: string
  onVerified?: () => void
}

export function VerifyDialog({
  open,
  onOpenChange,
  channel,
  target,
  onVerified,
}: Props) {
  const setMe = useAuthStore((s) => s.setMe)

  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resendIn, setResendIn] = useState(0)
  const sentRef = useRef<string | null>(null)

  // ── Auto-send on first open for this target ────────────────────────
  useEffect(() => {
    if (!open) {
      sentRef.current = null
      return
    }
    if (sentRef.current === target) return
    sentRef.current = target

    setCode("")
    setError(null)
    setSending(true)
    const sendFn =
      channel === "email"
        ? authApi.sendVerificationEmail({ email: target })
        : authApi.sendVerificationSms({ phone: target })
    sendFn
      .then(() => setResendIn(45))
      .catch((err: any) => {
        setError(
          err?.response?.data?.message ??
            `Couldn't send the code. Try again in a moment.`,
        )
      })
      .finally(() => setSending(false))
  }, [open, target, channel])

  // ── Resend cooldown timer ──────────────────────────────────────────
  useEffect(() => {
    if (resendIn <= 0) return
    const t = setInterval(
      () => setResendIn((s) => Math.max(0, s - 1)),
      1000,
    )
    return () => clearInterval(t)
  }, [resendIn])

  const handleResend = async () => {
    if (resendIn > 0 || sending) return
    setError(null)
    setSending(true)
    try {
      if (channel === "email") {
        await authApi.sendVerificationEmail({ email: target })
      } else {
        await authApi.sendVerificationSms({ phone: target })
      }
      setResendIn(45)
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Couldn't resend.")
    } finally {
      setSending(false)
    }
  }

  const handleVerify = async () => {
    setError(null)
    if (code.length < 4) {
      setError("Enter the code we sent")
      return
    }
    setBusy(true)
    try {
      if (channel === "email") {
        await authApi.verifyEmail({ email: target, code })
      } else {
        await authApi.verifyPhone({ phone: target, code })
      }
      // Refresh /me so the store reflects new emailVerified/phoneVerified.
      try {
        const me = await meApi.me()
        setMe(me)
      } catch {
        /* swallow — verified is true server-side regardless */
      }
      onVerified?.()
      onOpenChange(false)
      setCode("")
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Couldn't verify code.")
    } finally {
      setBusy(false)
    }
  }

  const title = channel === "email" ? "Verify your email" : "Verify your phone"
  const sentLabel =
    channel === "email"
      ? `Sent to ${target}. Check your inbox (and spam).`
      : `Sent to ${target} via SMS.`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden">
        <div className="relative bg-secondary px-6 pt-6 pb-5 ring-1 ring-inset ring-border/40">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.08)]">
            <ShieldCheck size={17} strokeWidth={2.25} />
          </div>
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold tracking-tight">
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {sending ? "Sending code…" : sentLabel}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-3.5">
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              6-digit code
            </span>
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
                  handleVerify()
                }
              }}
            />

            <p className="mt-2 text-[11.5px] text-muted-foreground text-center">
              Didn't get it?{" "}
              {resendIn > 0 ? (
                <span className="text-muted-foreground/70 tabular-nums">
                  Resend in {resendIn}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={sending}
                  className="font-semibold text-foreground underline-offset-2 hover:underline disabled:opacity-50"
                >
                  Resend
                </button>
              )}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-destructive/8 px-3 py-2 ring-1 ring-inset ring-destructive/25"
            >
              <AlertCircle
                size={13}
                strokeWidth={2.25}
                className="mt-0.5 shrink-0 text-destructive"
              />
              <p className="text-[12.5px] text-destructive leading-snug">
                {error}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleVerify}
            disabled={busy || code.length < 4}
            className={cn(
              "mt-1 flex w-full items-center justify-center gap-1.5 rounded-full h-11 text-[13px] font-semibold transition-all",
              "bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]",
              "hover:shadow-[0_4px_10px_-2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.12)]",
              "active:scale-[0.98]",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            {busy
              ? "Verifying…"
              : channel === "email"
                ? "Verify email"
                : "Verify phone"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
