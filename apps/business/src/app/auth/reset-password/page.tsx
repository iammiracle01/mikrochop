import { Suspense } from "react"
import { ShieldCheck } from "lucide-react"
import { ResetPasswordForm } from "../_components/reset-password-form"

export default function ResetPasswordPage() {
  return (
    <div className="space-y-7">
      <div className="space-y-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-growth-muted ring-1 ring-inset ring-growth/15">
          <ShieldCheck size={18} strokeWidth={2.25} className="text-growth" />
        </div>
        <div className="space-y-1">
          <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-text-primary">
            Set a new password
          </h1>
          <p className="text-[13.5px] text-text-secondary">
            Enter the code we sent and choose a new password.
          </p>
        </div>
      </div>

      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </div>
  )
}
