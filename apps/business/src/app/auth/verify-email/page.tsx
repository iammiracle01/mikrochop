import { Suspense } from "react"
import { MailCheck } from "lucide-react"
import { VerifyEmailForm } from "../_components/verify-email-form"

export default function VerifyEmailPage() {
  return (
    <div className="space-y-7">
      <div className="space-y-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-growth-muted ring-1 ring-inset ring-growth/15">
          <MailCheck size={18} strokeWidth={2.25} className="text-growth" />
        </div>
        <div className="space-y-1">
          <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-text-primary">
            Check your inbox
          </h1>
          <p className="text-[13.5px] text-text-secondary">
            We sent a 6-digit code to your email. Enter it below to finish
            setting up your account.
          </p>
        </div>
      </div>

      <Suspense>
        <VerifyEmailForm />
      </Suspense>
    </div>
  )
}
