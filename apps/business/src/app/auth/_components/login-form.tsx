"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { type LoginInput } from "@mikrochop/shared"
import { z } from "zod"
import { useLogin } from "@/lib/hooks/use-auth"
import { useAtom } from "jotai"
import { showPasswordAtom } from "@/lib/stores/auth-atoms"
import Link from "next/link"
import { OAuthButtons } from "./oauth-buttons"
import { motion, AnimatePresence } from "framer-motion"
import { useSearchParams } from "next/navigation"
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  AlertCircle,
  User,
  Lock,
} from "lucide-react"

// Local form schema — single "identifier" field accepts email or username
const BusinessLoginSchema = z.object({
  identifier: z.string().min(1, 'Email or username is required'),
  password:   z.string().min(1, 'Password is required'),
})
type BusinessLoginValues = z.infer<typeof BusinessLoginSchema>

function buildLoginPayload(identifier: string, password: string): LoginInput {
  const trimmed = identifier.trim()
  if (trimmed.includes('@')) {
    return { email: trimmed, password }
  }
  return { username: trimmed.toLowerCase(), password }
}

export function LoginForm() {
  const [showPassword, setShowPassword] = useAtom(showPasswordAtom)
  const searchParams = useSearchParams()
  const oauthError = searchParams.get("error")

  const form = useForm<BusinessLoginValues>({
    resolver:      zodResolver(BusinessLoginSchema),
    defaultValues: { identifier: "", password: "" },
  })

  const login = useLogin(form.setError, "email")

  const onSubmit = (data: BusinessLoginValues) => {
    form.clearErrors()
    login.mutate(buildLoginPayload(data.identifier, data.password))
  }

  const inputClass = (hasError: boolean) =>
    [
      "w-full h-11 rounded-xl border bg-card pl-10 pr-4 text-sm text-text-primary",
      "placeholder:text-text-disabled outline-none transition-all",
      hasError
        ? "border-critical focus:border-critical focus:ring-2 focus:ring-critical/10"
        : "border-border-subtle focus:border-growth focus:ring-2 focus:ring-growth/10",
    ].join(" ")

  const identifierError = form.formState.errors.identifier
  const passwordError   = form.formState.errors.password
  const formError       = passwordError ?? identifierError

  return (
    <div className="space-y-5">
      {oauthError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-critical/15 bg-critical/8 px-3.5 py-2.5"
        >
          <AlertCircle size={13} className="mt-0.5 shrink-0 text-critical" />
          <p className="text-[12.5px] leading-snug text-critical">
            {decodeURIComponent(oauthError)}
          </p>
        </div>
      )}

      <OAuthButtons />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border-subtle" />
        <span className="px-1 text-[10.5px] font-semibold uppercase tracking-wider text-text-disabled">
          or with email / username
        </span>
        <div className="h-px flex-1 bg-border-subtle" />
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
        {/* Email or username */}
        <div className="space-y-1.5">
          <label className="text-[12.5px] font-semibold text-text-secondary">
            Email or username
          </label>
          <div className="relative">
            <User
              size={14}
              strokeWidth={2.25}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled"
            />
            <input
              type="text"
              autoComplete="username"
              placeholder="kemi@spiceandgrill.com or kemi_chef"
              className={inputClass(!!identifierError)}
              {...form.register("identifier")}
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[12.5px] font-semibold text-text-secondary">
              Password
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-[11.5px] font-semibold text-growth hover:text-growth/80 transition-colors"
            >
              Forgot?
            </Link>
          </div>
          <div className="relative">
            <Lock
              size={14}
              strokeWidth={2.25}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled"
            />
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className={`${inputClass(!!passwordError)} pr-11`}
              {...form.register("password")}
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-secondary transition-colors"
            >
              {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {formError && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="flex items-center gap-1 text-[12px] text-critical"
            >
              <AlertCircle size={11} />
              {formError.message}
            </motion.p>
          )}
        </AnimatePresence>

        <button
          type="submit"
          disabled={login.isPending}
          className={[
            "group mt-1 flex h-11 w-full items-center justify-center gap-2",
            "rounded-xl bg-growth text-sm font-semibold text-growth-foreground",
            "shadow-[0_2px_5px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.1)]",
            "hover:bg-growth/90 active:scale-[0.98]",
            "disabled:cursor-not-allowed disabled:opacity-55",
            "transition-all duration-150",
          ].join(" ")}
        >
          {login.isPending ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <>
              Sign in
              <ArrowRight
                size={14}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </>
          )}
        </button>
      </form>
    </div>
  )
}
