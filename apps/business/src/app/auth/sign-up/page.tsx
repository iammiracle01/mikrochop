import Link from "next/link"
import { RegisterForm } from "../_components/register-form"

export default function SignUp() {
  return (
    <div className="space-y-7">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-growth-muted px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-growth">
          Free to start
        </span>
        <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-text-primary">
          Open your store on Mikrochop
        </h1>
        <p className="text-[13.5px] text-text-secondary">
          Takes under 2 minutes. No credit card needed.
        </p>
      </div>

      <RegisterForm />

      <p className="text-center text-[12.5px] text-text-tertiary">
        Already have an account?{" "}
        <Link
          href="/auth/sign-in"
          className="font-semibold text-growth hover:text-growth/80 transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
