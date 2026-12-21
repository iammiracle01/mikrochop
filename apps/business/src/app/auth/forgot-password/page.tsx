import { KeyRound } from "lucide-react"
import { ForgotPasswordForm } from "../_components/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-7">
      <div className="space-y-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-growth-muted ring-1 ring-inset ring-growth/15">
          <KeyRound size={18} strokeWidth={2.25} className="text-growth" />
        </div>
        <div className="space-y-1">
          <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-text-primary">
            Reset your password
          </h1>
          <p className="text-[13.5px] text-text-secondary">
            Enter your email or phone and we'll send a reset code.
          </p>
        </div>
      </div>

      <ForgotPasswordForm />
    </div>
  )
}
