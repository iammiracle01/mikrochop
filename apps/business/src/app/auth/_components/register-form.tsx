"use client"

import { useAtom } from "jotai"
import { showPasswordAtom } from "@/lib/stores/auth-atoms"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { RegisterSchema, type RegisterInput } from "@mikrochop/shared"
import { useRegister } from "@/lib/hooks/use-auth"
import { OAuthButtons } from "./oauth-buttons"
import { NigerianPhoneInput } from "./nigerian-phone-input"
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  AlertCircle,
  Mail,
  Lock,
  User,
} from "lucide-react"

export function RegisterForm() {
  const [showPassword, setShowPassword] = useAtom(showPasswordAtom)
  const register = useRegister()

  const form = useForm<RegisterInput>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      email:     "",
      password:  "",
      firstName: "",
      lastName:  "",
      phone:     "",
    },
  })

  const onSubmit = (data: RegisterInput) => {
    // Strip empty phone so Zod's optional check doesn't reject it.
    const payload: RegisterInput = {
      ...data,
      phone: data.phone?.trim() ? data.phone.trim() : undefined,
    }
    register.mutate(payload)
  }

  const inputClass = (hasError: boolean) =>
    [
      "w-full h-11 rounded-xl border bg-card pl-10 pr-4 text-sm text-text-primary",
      "placeholder:text-text-disabled outline-none transition-all",
      hasError
        ? "border-critical focus:border-critical focus:ring-2 focus:ring-critical/10"
        : "border-border-subtle focus:border-growth focus:ring-2 focus:ring-growth/10",
    ].join(" ")

  const labelClass = "text-[12.5px] font-semibold text-text-secondary"

  const ErrorMsg = ({ message }: { message?: string }) =>
    message ? (
      <p className="mt-1 flex items-center gap-1 text-[11.5px] text-critical">
        <AlertCircle size={11} />
        {message}
      </p>
    ) : null

  return (
    <div className="space-y-5">
      <OAuthButtons />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border-subtle" />
        <span className="px-1 text-[10.5px] font-semibold uppercase tracking-wider text-text-disabled">
          or with email
        </span>
        <div className="h-px flex-1 bg-border-subtle" />
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
        {/* Name row */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <label className={labelClass}>First name</label>
            <div className="relative">
              <User
                size={14}
                strokeWidth={2.25}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled"
              />
              <input
                type="text"
                placeholder="Kemi"
                autoComplete="given-name"
                className={inputClass(!!form.formState.errors.firstName)}
                {...form.register("firstName")}
              />
            </div>
            <ErrorMsg message={form.formState.errors.firstName?.message} />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Last name</label>
            <div className="relative">
              <User
                size={14}
                strokeWidth={2.25}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled"
              />
              <input
                type="text"
                placeholder="Osei"
                autoComplete="family-name"
                className={inputClass(!!form.formState.errors.lastName)}
                {...form.register("lastName")}
              />
            </div>
            <ErrorMsg message={form.formState.errors.lastName?.message} />
          </div>
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label className={labelClass}>Work email</label>
          <div className="relative">
            <Mail
              size={14}
              strokeWidth={2.25}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled"
            />
            <input
              type="email"
              placeholder="kemi@spiceandgrill.com"
              autoComplete="email"
              className={inputClass(!!form.formState.errors.email)}
              {...form.register("email")}
            />
          </div>
          <ErrorMsg message={form.formState.errors.email?.message} />
        </div>

        {/* Phone (optional) */}
        <div className="space-y-1.5">
          <label className={labelClass}>
            Phone <span className="font-normal text-text-disabled">(optional)</span>
          </label>
          <Controller
            control={form.control}
            name="phone"
            render={({ field }) => (
              <NigerianPhoneInput
                value={field.value ?? ""}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                hasError={!!form.formState.errors.phone}
              />
            )}
          />
          <ErrorMsg message={form.formState.errors.phone?.message} />
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label className={labelClass}>Password</label>
          <div className="relative">
            <Lock
              size={14}
              strokeWidth={2.25}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled"
            />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              className={`${inputClass(!!form.formState.errors.password)} pr-11`}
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
          <ErrorMsg message={form.formState.errors.password?.message} />
        </div>

        <button
          type="submit"
          disabled={register.isPending}
          className={[
            "group mt-2 flex h-11 w-full items-center justify-center gap-2",
            "rounded-xl bg-growth text-sm font-semibold text-growth-foreground",
            "shadow-[0_2px_5px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.1)]",
            "hover:bg-growth/90 active:scale-[0.98]",
            "disabled:cursor-not-allowed disabled:opacity-55",
            "transition-all duration-150",
          ].join(" ")}
        >
          {register.isPending ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <>
              Create account
              <ArrowRight
                size={14}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </>
          )}
        </button>

        <p className="pt-1 text-center text-[11px] leading-relaxed text-text-disabled">
          By creating an account you agree to our{" "}
          <a href="/terms" className="text-text-secondary hover:text-text-primary transition-colors underline-offset-2 hover:underline">
            Terms
          </a>{" "}
          and{" "}
          <a href="/privacy" className="text-text-secondary hover:text-text-primary transition-colors underline-offset-2 hover:underline">
            Privacy Policy
          </a>
          .
        </p>
      </form>
    </div>
  )
}
