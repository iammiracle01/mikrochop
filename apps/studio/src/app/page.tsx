// app/page.tsx
"use client";

import { useLogin } from "@/lib/hooks/use-auth";
import { useState } from "react";
import {
  Eye,
  EyeOff,
  ChefHat,
  ArrowRight,
  Shield,
  Users,
  Store,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

export default function AdminLandingPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);

  const login      = useLogin();
  const isLoading  = login.isPending;

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    login.mutate({ email, password });
  };

  const features = [
    {
      icon: Store,
      color: "text-category-analytics",
      bg: "bg-category-analytics/10",
      border: "border-category-analytics/20",
      label: "Onboard & manage all restaurant tenants",
    },
    {
      icon: Users,
      color: "text-attention",
      bg: "bg-attention/10",
      border: "border-attention/20",
      label: "Control platform users, roles & permissions",
    },
    {
      icon: Activity,
      color: "text-growth",
      bg: "bg-growth/10",
      border: "border-growth/20",
      label: "Monitor platform health & business metrics",
    },
  ];

  const stats = [
    { label: "Restaurants", value: "340+" },
    { label: "Cities", value: "12" },
    { label: "Uptime", value: "99.9%" },
  ];

  return (
    <div className="min-h-screen bg-surface flex">

      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] flex-col relative overflow-hidden bg-ink-950">

        {/* Dot-grid texture */}
        <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(circle_at_1px_1px,var(--border-strong)_1px,transparent_0)] bg-size-[32px_32px]" />

        {/* Glow blobs */}
        <div className="absolute -top-40 -left-40 w-125 h-125 rounded-full bg-action/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-100 h-100 rounded-full bg-premium/10 blur-[100px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-75 h-75 rounded-full bg-growth/10 blur-[80px] pointer-events-none" />

        {/* Content */}
        <div className="relative z-10 flex flex-col h-full p-10 xl:p-14">

          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-action flex items-center justify-center shadow-lg shadow-action/40">
              <ChefHat className="w-5 h-5 text-action-foreground" />
            </div>
            <span className="text-xl font-bold font-display text-white tracking-tight">
              MikroChop
            </span>
            <Badge className="rounded-full bg-premium/20 text-premium border border-premium/30 hover:bg-premium/20">
              Platform Admin
            </Badge>
          </div>

          {/* Hero */}
          <div className="mt-auto mb-12">
            <Badge className="mb-6 rounded-full gap-2 bg-action/10 text-action border border-action/30 hover:bg-action/10 px-3 py-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-action animate-pulse" />
              Internal Operations Console
            </Badge>

            <h1 className="text-4xl xl:text-5xl font-bold font-display text-white leading-[1.1] tracking-tight mb-5">
              Run the platform
              <br />
              that powers
              <br />
              <span className="text-action">Africa&apos;s kitchens.</span>
            </h1>

            <p className="text-ink-500 text-lg leading-relaxed max-w-md">
              This is the MikroChop internal console. Manage every tenant,
              monitor platform performance, and keep the ecosystem running
              smoothly — from one place.
            </p>
          </div>

          {/* Platform stats */}
          <div className="flex items-center gap-6 mb-8 px-4 py-4 rounded-2xl bg-white/3 border border-white/6">
            {stats.map(({ label, value }, i) => (
              <div key={label} className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-2xl font-bold font-display text-white">{value}</p>
                  <p className="text-xs text-ink-500 mt-0.5">{label}</p>
                </div>
                {i < stats.length - 1 && (
                  <div className="w-px h-8 bg-white/10" />
                )}
              </div>
            ))}
          </div>

          {/* Feature pills */}
          <div className="flex flex-col gap-3">
            {features.map(({ icon: Icon, color, bg, border, label }) => (
              <div
                key={label}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl border ${border} ${bg} backdrop-blur-sm`}
              >
                <div className={`w-8 h-8 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
                <span className="text-sm text-ink-700 font-medium">{label}</span>
              </div>
            ))}
          </div>

          <p className="mt-8 text-xs text-ink-600">
            © {new Date().getFullYear()} MikroChop Inc. — Internal use only. Unauthorised access is prohibited.
          </p>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 sm:px-12 lg:px-16 xl:px-20 relative">
        <div className="absolute top-5 right-5">
          <ThemeSwitcher className="h-9 w-9 rounded-xl border border-border-default bg-elevated" />
        </div>

        {/* Mobile logo */}
        <div className="flex lg:hidden items-center gap-3 mb-10">
          <div className="w-9 h-9 rounded-xl bg-action flex items-center justify-center shadow-md shadow-action/30">
            <ChefHat className="w-4 h-4 text-action-foreground" />
          </div>
          <span className="text-xl font-bold font-display text-text-primary tracking-tight">
            MikroChop
          </span>
          <Badge className="rounded-full bg-premium/10 text-premium border border-premium/20 hover:bg-premium/10">
            Platform Admin
          </Badge>
        </div>

        <div className="w-full max-w-100">

          {/* Heading */}
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-text-primary mb-2 tracking-tight">
              Admin sign in
            </h2>
            <p className="text-text-secondary text-sm">
              Restricted to authorised MikroChop team members only.
            </p>
          </div>

          {/* Form card */}
          <Card className="border-border-subtle shadow-sm bg-elevated rounded-2xl">
            <CardContent className="p-6 sm:p-8">
              <form onSubmit={handleSignIn} className="flex flex-col gap-5">

                {/* Email */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="email">Work email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@mikrochop.com"
                    className="bg-surface border-border-default rounded-xl focus-visible:ring-action/20 focus-visible:border-action"
                  />
                </div>

                {/* Password */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0 text-xs text-action hover:text-highlight"
                    >
                      Forgot password?
                    </Button>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="bg-surface border-border-default rounded-xl pr-11 focus-visible:ring-action/20 focus-visible:border-action"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-text-tertiary hover:text-text-secondary rounded-lg"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword
                        ? <EyeOff className="w-4 h-4" />
                        : <Eye className="w-4 h-4" />
                      }
                    </Button>
                  </div>
                </div>

                {/* Remember me */}
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="remember"
                    checked={remember}
                    onCheckedChange={(v) => setRemember(!!v)}
                    className="rounded-md border-border-default data-[state=checked]:bg-action data-[state=checked]:border-action"
                  />
                  <Label
                    htmlFor="remember"
                    className="text-sm text-text-secondary font-normal cursor-pointer"
                  >
                    Keep me signed in on this device
                  </Label>
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  disabled={isLoading || !email || !password}
                  className="w-full h-11 mt-1 rounded-xl bg-action text-action-foreground hover:bg-action/90 hover:shadow-lg hover:shadow-action/30 transition-all"
                >
                  {isLoading ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Signing in…
                    </>
                  ) : (
                    <>
                      Access Platform Console
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>

              </form>
            </CardContent>
          </Card>

          {/* Security note */}
          <div className="mt-6 flex items-center justify-center gap-2 text-text-tertiary">
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <p className="text-xs text-center">
              This system is monitored. All access attempts are logged.
            </p>
          </div>

          <Separator className="mt-8 bg-border-subtle" />

          <p className="mt-6 text-center text-xs text-text-tertiary">
            Not a MikroChop team member?{" "}
            <Button
              variant="link"
              className="h-auto p-0 text-xs text-action hover:text-highlight"
            >
              Go to restaurant login
            </Button>
          </p>

        </div>
      </div>
    </div>
  );
}