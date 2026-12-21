import { Suspense } from "react"
import Link from "next/link"
import { LoginForm } from "../_components/login-form"
import { VerifiedBanner } from "../_components/verified-banner"

export default function SignIn() {
  return (
    <div className="space-y-7">
      <div className="space-y-1.5">
        <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-text-primary">
          Welcome back
        </h1>
        <p className="text-[13.5px] text-text-secondary">
          Sign in to your Mikrochop dashboard.
        </p>
      </div>

      <Suspense>
        <VerifiedBanner />
        <LoginForm />
      </Suspense>

      <p className="text-center text-[12.5px] text-text-tertiary">
        New to Mikrochop?{" "}
        <Link
          href="/auth/sign-up"
          className="font-semibold text-growth hover:text-growth/80 transition-colors"
        >
          Get started free →
        </Link>
      </p>
    </div>
  )
}
