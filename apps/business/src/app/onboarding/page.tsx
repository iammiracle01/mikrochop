"use client"

/**
 * Vendor onboarding — 5 editorial-style steps to get a tenant live on
 * Mikrochop.
 *
 * Layout: form on the left reads like an editorial article (big numbered
 * step, slim divider, large headline, generous whitespace). Right panel
 * is a single full-bleed photograph per step — no preview cards, no blobs,
 * no decorations. One accent colour (growth) used sparingly for the
 * primary CTA and progress.
 *
 *   1. Business type        → local
 *   2. Name + slug          → creates the tenant
 *   3. Address              → updates tenant profile
 *   4. Services (fulfillment) → updates tenant settings
 *   5. First menu category  → optional, creates one category
 */

import { useDebouncedCallback } from "use-debounce"
import { motion, AnimatePresence } from "framer-motion"
import { useRouter } from "next/navigation"
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ElementType,
} from "react"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Cake,
  Check,
  ChevronDown,
  ChevronRight,
  CloudCog,
  Coffee,
  Globe,
  Loader2,
  MapPin,
  PartyPopper,
  Search,
  Sparkles,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
  Wine,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { useUser, useAuthStore } from "@/lib/stores/auth-store"
import { useCheckSlug } from "@/lib/hooks/use-tenant"
import { authApi } from "@/lib/api/auth-api"
import { tenantApi } from "@/lib/api/tenant-api"
import type { CreateTenantInput } from "@mikrochop/shared"
import { ThemeSwitcher } from "@/components/theme/theme-switcher"

type BusinessType = NonNullable<CreateTenantInput["businessType"]>
type SlugStatus = "idle" | "checking" | "available" | "taken"

interface FulfillmentFlags {
  enableDineIn:   boolean
  enableTakeaway: boolean
}

const STEPS = [
  { title: "Identity", subtitle: "Pick your category" },
  { title: "Naming",   subtitle: "Claim your storefront" },
  { title: "Location", subtitle: "Where to find you" },
  { title: "Service",  subtitle: "How customers order" },
  { title: "Menu",     subtitle: "Open your kitchen" },
] as const
type StepIndex = 0 | 1 | 2 | 3 | 4

const BUSINESS_TYPES: {
  value: BusinessType
  label: string
  hint:  string
  icon:  ElementType
  photo: string
}[] = [
  { value: "RESTAURANT",    label: "Restaurant",    hint: "Dine-in + takeout",   icon: UtensilsCrossed, photo: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80" },
  { value: "CAFE",          label: "Café",          hint: "Coffee + light bites", icon: Coffee,         photo: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1600&q=80" },
  { value: "BAKERY",        label: "Bakery",        hint: "Bread + pastries",     icon: Cake,           photo: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1600&q=80" },
  { value: "BAR",           label: "Bar / Lounge",  hint: "Drinks + nightlife",   icon: Wine,           photo: "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?auto=format&fit=crop&w=1600&q=80" },
  { value: "FOOD_TRUCK",    label: "Food Truck",    hint: "Mobile kitchen",       icon: Truck,          photo: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=1600&q=80" },
  { value: "CLOUD_KITCHEN", label: "Cloud Kitchen", hint: "Online orders only",   icon: CloudCog,       photo: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=1600&q=80" },
  { value: "CATERING",      label: "Catering",      hint: "Events + parties",     icon: PartyPopper,    photo: "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1600&q=80" },
  { value: "OTHER",         label: "Other",         hint: "Something else",       icon: Store,          photo: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=80" },
]

const NG_CITIES = [
  "Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano", "Enugu",
  "Benin City", "Kaduna", "Calabar", "Uyo", "Owerri", "Warri",
  "Jos", "Onitsha", "Aba", "Ilorin", "Akure", "Abeokuta",
]

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
}

const pad2 = (n: number) => n.toString().padStart(2, "0")

// ─── Page ──────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter()
  const user   = useUser()
  const checkSlug = useCheckSlug()

  const [step, setStep] = useState<StepIndex>(0)

  // Step state
  const [businessType, setBusinessType] = useState<BusinessType>("RESTAURANT")
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [slugTouched, setSlugTouched] = useState(false)
  const [slugStatus, setSlugStatus] = useState<SlugStatus>("idle")
  const latestSlugRef = useRef("")
  const [city, setCity]     = useState("Lagos")
  const [street, setStreet] = useState("")
  const [state, setState]   = useState("")
  const [fulfill, setFulfill] = useState<FulfillmentFlags>({
    enableDineIn:   true,
    enableTakeaway: true,
  })
  const [firstCategory, setFirstCategory] = useState("")

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // ── Slug check ──
  const debouncedCheck = useDebouncedCallback(async (s: string) => {
    if (s.length < 2) {
      setSlugStatus("idle")
      return
    }
    latestSlugRef.current = s
    setSlugStatus("checking")
    try {
      const result = await checkSlug.mutateAsync(s)
      if (latestSlugRef.current === s) {
        setSlugStatus(result.available ? "available" : "taken")
      }
    } catch {
      if (latestSlugRef.current === s) setSlugStatus("idle")
    }
  }, 350)

  const handleNameChange = (v: string) => {
    setName(v)
    if (!slugTouched) {
      const g = slugify(v)
      setSlug(g)
      debouncedCheck(g)
    }
  }

  const handleSlugChange = (v: string) => {
    const cleaned = slugify(v)
    setSlug(cleaned)
    setSlugTouched(true)
    debouncedCheck(cleaned)
  }

  // ── Validation ──
  const stepValid = useMemo<Record<StepIndex, boolean>>(() => ({
    0: !!businessType,
    1:
      name.trim().length >= 2 &&
      slug.length >= 2 &&
      slugStatus !== "taken" &&
      slugStatus !== "checking",
    2: city.trim().length > 0,
    3:
      fulfill.enableDineIn ||
      fulfill.enableTakeaway,
    4: true,
  }), [businessType, name, slug, slugStatus, city, fulfill])

  const canGoNext = stepValid[step]
  const isLastStep = step === 4

  const handleFinish = useCallback(async () => {
    if (submitting) return
    setSubmitting(true)
    setSubmitError(null)

    try {
      const created = await tenantApi.create({
        name:         name.trim(),
        slug,
        businessType,
        country:      "NG",
        timezone:     "Africa/Lagos",
        currency:     "NGN",
      })
      const tenant = created.tenant

      if (street.trim() || state.trim() || city.trim()) {
        try {
          await tenantApi.updateProfile(tenant.id, {
            street: street.trim() || undefined,
            city:   city.trim()   || undefined,
            state:  state.trim()  || undefined,
          })
        } catch (err) {
          console.warn("Address save failed (non-fatal):", err)
        }
      }

      try {
        await tenantApi.updateSettings(tenant.id, {
          ...fulfill,
        })
      } catch (err) {
        console.warn("Settings save failed (non-fatal):", err)
      }

      if (firstCategory.trim()) {
        try {
          await tenantApi.createCategory(tenant.id, {
            name:      firstCategory.trim(),
            sortOrder: 0,
            isActive:  true,
          })
        } catch (err) {
          console.warn("Category create failed (non-fatal):", err)
        }
      }

      try {
        const me = await authApi.getMe()
        useAuthStore.getState().setMe(me)
        useAuthStore.getState().setActiveTenant(tenant.id)
      } catch {
        /* dashboard layout will retry */
      }

      toast.success(`${tenant.name} is ready!`)
      router.push("/dashboard")
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        "Something went wrong. Please try again."
      setSubmitError(msg)
      if (msg.toLowerCase().includes("slug")) {
        setSlugStatus("taken")
        setStep(1)
      }
      setSubmitting(false)
    }
  }, [
    submitting, name, slug, businessType,
    street, city, state, fulfill, firstCategory,
    router,
  ])

  const handleNext = () => {
    if (!canGoNext) return
    if (isLastStep) {
      handleFinish()
      return
    }
    setStep((s) => (s + 1) as StepIndex)
  }

  const handleBack = () => {
    if (step > 0) setStep((s) => (s - 1) as StepIndex)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return
      if (e.target instanceof HTMLButtonElement) return
      if (e.target instanceof HTMLTextAreaElement) return
      if (!canGoNext) return
      e.preventDefault()
      handleNext()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [canGoNext, handleNext])

  const selectedType = BUSINESS_TYPES.find((t) => t.value === businessType)

  const stepLabel = STEPS[step]
  const totalSteps = STEPS.length
  const progressPct = ((step + 1) / totalSteps) * 100

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ─── Top bar ──────────────────────────────────────────────── */}
      <header className="px-5 pt-4 sm:px-10">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-growth">
              <span className="font-display text-[11px] font-black text-growth-foreground">
                M
              </span>
            </div>
            <span className="font-display text-[13px] font-bold tracking-tight text-text-primary">
              Mikrochop <span className="text-text-tertiary font-medium">· Business</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold text-text-tertiary hover:text-text-primary hover:bg-sunken transition-colors"
            >
              Skip for now
            </button>
            <ThemeSwitcher />
          </div>
        </div>
      </header>

      {/* ─── Slim progress bar ───────────────────────────────────── */}
      <div className="px-5 pt-4 sm:px-10">
        <div className="mx-auto max-w-[1600px] space-y-2">
          <div className="flex items-end justify-between text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-tertiary">
            <span>
              <span className="text-text-primary">{pad2(step + 1)}</span>{" "}
              <span className="text-text-disabled">/ {pad2(totalSteps)}</span>
              <span className="mx-2 text-text-disabled">·</span>
              <span className="text-text-secondary">{stepLabel.title}</span>
            </span>
            <span className="hidden text-text-disabled sm:inline">
              {stepLabel.subtitle}
            </span>
          </div>
          <div className="relative h-px w-full bg-border-subtle">
            <motion.div
              className="absolute inset-y-0 left-0 bg-growth"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>
      </div>

      {/* ─── Body: form + photograph ─────────────────────────────── */}
      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 px-5 pb-10 pt-10 sm:px-10 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:pb-14">
        {/* Form column */}
        <div className="flex flex-col">
          <div className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-xl"
              >
                {step === 0 && (
                  <TypeStep
                    user={user}
                    stepNum={step + 1}
                    value={businessType}
                    onChange={setBusinessType}
                  />
                )}
                {step === 1 && (
                  <NameStep
                    stepNum={step + 1}
                    name={name}
                    slug={slug}
                    slugStatus={slugStatus}
                    onNameChange={handleNameChange}
                    onSlugChange={handleSlugChange}
                  />
                )}
                {step === 2 && (
                  <AddressStep
                    stepNum={step + 1}
                    city={city}
                    street={street}
                    state={state}
                    onCity={setCity}
                    onStreet={setStreet}
                    onState={setState}
                  />
                )}
                {step === 3 && (
                  <ServicesStep
                    stepNum={step + 1}
                    value={fulfill}
                    onChange={setFulfill}
                  />
                )}
                {step === 4 && (
                  <CategoryStep
                    stepNum={step + 1}
                    value={firstCategory}
                    onChange={setFirstCategory}
                  />
                )}
              </motion.div>
            </AnimatePresence>

            {submitError && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="mt-6 flex items-start gap-2 rounded-xl border border-critical/15 bg-critical/8 px-3.5 py-2.5 max-w-xl"
              >
                <AlertCircle size={13} className="mt-0.5 shrink-0 text-critical" />
                <p className="text-[12.5px] leading-snug text-critical">
                  {submitError}
                </p>
              </motion.div>
            )}
          </div>

          {/* Controls anchored to the bottom of the column */}
          <div className="mt-10 flex max-w-xl items-center justify-between border-t border-border-subtle pt-6">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 0 || submitting}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold",
                "text-text-secondary hover:text-text-primary hover:bg-sunken",
                "transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed",
              ].join(" ")}
            >
              <ArrowLeft size={13} strokeWidth={2.5} />
              Back
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext || submitting}
              className={[
                "group inline-flex items-center gap-2 rounded-full pl-5 pr-4 py-3",
                "bg-growth text-[13px] font-semibold text-growth-foreground",
                "shadow-[0_2px_5px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.1)]",
                "hover:bg-growth/90 active:scale-[0.98]",
                "disabled:cursor-not-allowed disabled:opacity-50",
                "transition-all duration-150",
              ].join(" ")}
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Creating your store…
                </>
              ) : isLastStep ? (
                <>
                  Finish setup
                  <ArrowRight size={14} strokeWidth={2.5} />
                </>
              ) : (
                <>
                  Continue
                  <ChevronRight
                    size={15}
                    strokeWidth={2.5}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </>
              )}
            </button>
          </div>
        </div>

        {/* ─── Right column (desktop only) ──────────────────────────
            Step 1: full-bleed photo of the selected business type (the photo
            carries semantic meaning — it IS the selected category).
            Steps 2–5: typographic chapter pages on a solid sunken surface,
            showing the data the user has just entered as oversized display
            type. No decorative photography. */}
        <aside className="hidden lg:block">
          <div className="relative h-full overflow-hidden rounded-3xl bg-sunken">
            <AnimatePresence mode="wait">
              <motion.div
                key={`rp-${step}-${selectedType?.value ?? ""}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0"
              >
                {step === 0 ? (
                  <TypePhoto
                    stepLabel={stepLabel}
                    stepNum={step + 1}
                    selected={selectedType}
                  />
                ) : (
                  <TypographicPanel
                    stepLabel={stepLabel}
                    stepNum={step + 1}
                    step={step}
                    name={name}
                    slug={slug}
                    city={city}
                    street={street}
                    state={state}
                    fulfill={fulfill}
                    firstCategory={firstCategory}
                    type={selectedType}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </aside>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════
// Shared editorial heading
// ════════════════════════════════════════════════════════════════════

function Heading({
  stepNum,
  title,
  subtitle,
}: {
  stepNum:  number
  title:    React.ReactNode
  subtitle: string
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-4">
        <span className="font-display text-[64px] font-black leading-none tracking-tight text-text-primary/12 sm:text-[80px]">
          {pad2(stepNum)}
        </span>
        <span className="h-px w-12 self-end bg-primary/15" />
      </div>
      <div className="space-y-3">
        <h2 className="font-display text-[34px] font-black leading-[1.03] tracking-tight text-text-primary sm:text-[40px]">
          {title}
        </h2>
        <p className="max-w-md text-[14px] leading-relaxed text-text-secondary">
          {subtitle}
        </p>
      </div>
    </div>
  )
}

function Field({
  label,
  optional,
  counter,
  labelIcon: LabelIcon,
  children,
}: {
  label:     string
  optional?: boolean
  counter?:  string
  labelIcon?: ElementType
  children:  React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-text-tertiary">
          {LabelIcon && (
            <LabelIcon size={11} strokeWidth={2.25} className="text-text-disabled" />
          )}
          {label}
          {optional && (
            <span className="font-normal normal-case tracking-normal text-text-disabled">
              (optional)
            </span>
          )}
        </label>
        {counter && (
          <span className="text-[10.5px] tabular-nums text-text-disabled">
            {counter}
          </span>
        )}
      </div>
      {children}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════
// STEP 1 — Business Type
// ════════════════════════════════════════════════════════════════════

function TypeStep({
  user,
  stepNum,
  value,
  onChange,
}: {
  user: { firstName?: string | null } | null
  stepNum: number
  value: BusinessType
  onChange: (v: BusinessType) => void
}) {
  return (
    <div className="space-y-9">
      <Heading
        stepNum={stepNum}
        title={
          <>
            What kind of business
            <br />
            do you run?
          </>
        }
        subtitle={`Hey ${user?.firstName ?? "there"} 👋 — pick the closest match. You can change this later.`}
      />

      <div className="grid grid-cols-2 gap-2">
        {BUSINESS_TYPES.map((t) => {
          const active = value === t.value
          const Icon = t.icon
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => onChange(t.value)}
              className={[
                "group relative flex items-center gap-3 rounded-xl border p-3 text-left",
                "transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-growth/30",
                active
                  ? "border-text-primary bg-primary text-primary-foreground"
                  : "border-border-subtle bg-card hover:border-text-primary/30 hover:bg-hover",
              ].join(" ")}
            >
              <div
                className={[
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                  active
                    ? "bg-background/10 text-background"
                    : "bg-sunken text-text-disabled group-hover:text-text-secondary",
                ].join(" ")}
              >
                <Icon size={16} strokeWidth={2.25} />
              </div>
              <div className="min-w-0">
                <p
                  className={[
                    "text-[12.5px] font-semibold leading-tight",
                    active ? "text-background" : "text-text-secondary",
                  ].join(" ")}
                >
                  {t.label}
                </p>
                <p
                  className={[
                    "mt-0.5 truncate text-[10.5px] leading-tight",
                    active ? "text-background/60" : "text-text-disabled",
                  ].join(" ")}
                >
                  {t.hint}
                </p>
              </div>
              {active && (
                <Check
                  size={12}
                  strokeWidth={2.75}
                  className="ml-auto shrink-0 text-background"
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════
// STEP 2 — Name + slug
// ════════════════════════════════════════════════════════════════════

function NameStep({
  stepNum,
  name,
  slug,
  slugStatus,
  onNameChange,
  onSlugChange,
}: {
  stepNum: number
  name: string
  slug: string
  slugStatus: SlugStatus
  onNameChange: (v: string) => void
  onSlugChange: (v: string) => void
}) {
  return (
    <div className="space-y-9">
      <Heading
        stepNum={stepNum}
        title="Name your store."
        subtitle="This is what customers will see on the marketplace. Take your time — it's the first impression."
      />

      <div className="space-y-6">
        <Field label="Business name" counter={`${name.length}/60`}>
          <input
            type="text"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g. Mama's Kitchen"
            maxLength={60}
            autoFocus
            className="h-12 w-full rounded-xl border border-border-subtle bg-card px-4 text-base text-text-primary placeholder:text-text-disabled outline-none transition-all focus:border-text-primary focus:ring-2 focus:ring-text-primary/10"
          />
        </Field>

        <AnimatePresence>
          {slug.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <Field label="Store URL" labelIcon={Globe}>
                <div
                  className={[
                    "flex items-center overflow-hidden rounded-xl border bg-card transition-all",
                    slugStatus === "taken"
                      ? "border-critical focus-within:ring-2 focus-within:ring-critical/10"
                      : slugStatus === "available"
                        ? "border-growth focus-within:ring-2 focus-within:ring-growth/10"
                        : "border-border-subtle focus-within:border-text-primary focus-within:ring-2 focus-within:ring-text-primary/10",
                  ].join(" ")}
                >
                  <span className="select-none whitespace-nowrap border-r border-border-subtle bg-sunken px-3 py-3 text-[12.5px] text-text-disabled">
                    mikrochop.com/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => onSlugChange(e.target.value)}
                    maxLength={40}
                    className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-text-primary outline-none"
                  />
                  <div className="px-3">
                    {slugStatus === "checking" && (
                      <Loader2 size={13} className="animate-spin text-text-disabled" />
                    )}
                    {slugStatus === "available" && (
                      <Check size={13} className="text-growth" />
                    )}
                    {slugStatus === "taken" && (
                      <X size={13} className="text-critical" />
                    )}
                  </div>
                </div>
                <AnimatePresence mode="wait">
                  {slugStatus === "taken" && (
                    <motion.p
                      key="taken"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-1.5 flex items-center gap-1 text-[11.5px] text-critical"
                    >
                      <AlertCircle size={11} />
                      Already taken — try a different name
                    </motion.p>
                  )}
                  {slugStatus === "available" && (
                    <motion.p
                      key="ok"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-1.5 flex items-center gap-1 text-[11.5px] text-growth"
                    >
                      <Check size={11} />
                      mikrochop.com/{slug} is yours
                    </motion.p>
                  )}
                </AnimatePresence>
              </Field>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════
// STEP 3 — Address
// ════════════════════════════════════════════════════════════════════

function AddressStep({
  stepNum,
  city,
  street,
  state,
  onCity,
  onStreet,
  onState,
}: {
  stepNum: number
  city:   string
  street: string
  state:  string
  onCity:   (v: string) => void
  onStreet: (v: string) => void
  onState:  (v: string) => void
}) {
  return (
    <div className="space-y-9">
      <Heading
        stepNum={stepNum}
        title="Where are you based?"
        subtitle="Customers use this to find you on the marketplace. You can update it later."
      />

      <div className="space-y-6">
        <Field label="City">
          <CitySearch value={city} onChange={onCity} />
        </Field>

        <Field label="Street address" optional>
          <input
            type="text"
            value={street}
            onChange={(e) => onStreet(e.target.value)}
            placeholder="12 Adeola Odeku Street, Victoria Island"
            className="h-12 w-full rounded-xl border border-border-subtle bg-card px-4 text-sm text-text-primary placeholder:text-text-disabled outline-none transition-all focus:border-text-primary focus:ring-2 focus:ring-text-primary/10"
          />
        </Field>

        <Field label="State or region" optional>
          <input
            type="text"
            value={state}
            onChange={(e) => onState(e.target.value)}
            placeholder="Lagos State"
            className="h-12 w-full rounded-xl border border-border-subtle bg-card px-4 text-sm text-text-primary placeholder:text-text-disabled outline-none transition-all focus:border-text-primary focus:ring-2 focus:ring-text-primary/10"
          />
        </Field>
      </div>
    </div>
  )
}

function CitySearch({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState(value)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => setQuery(value), [value])

  useEffect(() => {
    if (!open) return
    const handle = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return NG_CITIES
    return NG_CITIES.filter((c) => c.toLowerCase().includes(q))
  }, [query])

  const pick = (city: string) => {
    onChange(city)
    setQuery(city)
    setOpen(false)
  }

  return (
    <div ref={wrapperRef} className="relative">
      <div
        className={[
          "flex h-12 items-center gap-2 rounded-xl border bg-card pl-4 pr-2",
          "transition-all",
          open
            ? "border-text-primary ring-2 ring-text-primary/10"
            : "border-border-subtle hover:border-border-default",
        ].join(" ")}
      >
        <Search size={14} strokeWidth={2.25} className="shrink-0 text-text-disabled" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            if (query.trim().length > 0) onChange(query.trim())
          }}
          placeholder="Search a city…"
          className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-disabled"
        />
        <button
          type="button"
          aria-label={open ? "Close city list" : "Open city list"}
          onClick={() => setOpen((o) => !o)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-text-disabled hover:bg-sunken hover:text-text-secondary transition-colors"
        >
          <ChevronDown
            size={14}
            strokeWidth={2.25}
            className={["transition-transform duration-150", open ? "rotate-180" : ""].join(" ")}
          />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-border-subtle bg-card p-1 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.18),0_4px_12px_-6px_rgba(0,0,0,0.08)]"
          >
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-[12px] text-text-disabled">
                No matches. We'll use "{query}".
              </p>
            ) : (
              filtered.map((c) => {
                const active = c === value
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => pick(c)}
                    className={[
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-text-secondary hover:bg-sunken hover:text-text-primary",
                    ].join(" ")}
                  >
                    <span className="flex items-center gap-2">
                      <MapPin
                        size={11}
                        strokeWidth={2.25}
                        className={active ? "text-background/80" : "text-text-disabled"}
                      />
                      {c}
                    </span>
                    {active && <Check size={12} strokeWidth={2.75} />}
                  </button>
                )
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════
// STEP 4 — Services (fulfillment) — Pickup removed
// ════════════════════════════════════════════════════════════════════

function ServicesStep({
  stepNum,
  value,
  onChange,
}: {
  stepNum: number
  value: FulfillmentFlags
  onChange: (v: FulfillmentFlags) => void
}) {
  const toggle = (key: keyof FulfillmentFlags) =>
    onChange({ ...value, [key]: !value[key] })

  const modes: {
    key:   keyof FulfillmentFlags
    label: string
    hint:  string
    icon:  ElementType
  }[] = [
    { key: "enableDineIn",   label: "Dine-in",  hint: "Customers eat at your restaurant.",          icon: Users },
    { key: "enableTakeaway", label: "Takeaway", hint: "Customers order, then collect from your counter.", icon: UtensilsCrossed },
  ]

  return (
    <div className="space-y-9">
      <Heading
        stepNum={stepNum}
        title="How will you serve customers?"
        subtitle="Pick all that apply. You can turn any of these on or off later from settings."
      />

      <div className="divide-y divide-border-subtle border-y border-border-subtle">
        {modes.map((m) => {
          const active = value[m.key]
          const Icon = m.icon
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => toggle(m.key)}
              className={[
                "group flex w-full items-center gap-4 py-5 text-left",
                "outline-none focus-visible:ring-2 focus-visible:ring-text-primary/20",
                "transition-colors",
              ].join(" ")}
            >
              <div
                className={[
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-sunken text-text-disabled",
                ].join(" ")}
              >
                <Icon size={18} strokeWidth={2.25} />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={[
                    "font-display text-[16px] font-bold leading-tight tracking-tight",
                    active ? "text-text-primary" : "text-text-secondary",
                  ].join(" ")}
                >
                  {m.label}
                </p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-text-tertiary">
                  {m.hint}
                </p>
              </div>
              <div
                className={[
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-card ring-1 ring-inset ring-border-default",
                ].join(" ")}
              >
                {active && <Check size={12} strokeWidth={2.75} />}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════
// STEP 5 — First category
// ════════════════════════════════════════════════════════════════════

function CategoryStep({
  stepNum,
  value,
  onChange,
}: {
  stepNum: number
  value: string
  onChange: (v: string) => void
}) {
  const suggestions = ["Main dishes", "Drinks", "Sides", "Desserts", "Breakfast"]

  return (
    <div className="space-y-9">
      <Heading
        stepNum={stepNum}
        title="Open your menu."
        subtitle="Add one section to start. Totally optional — you can skip this and build the menu from your dashboard."
      />

      <div className="space-y-6">
        <Field label="Category name" optional>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="e.g. Main dishes"
            maxLength={40}
            autoFocus
            className="h-12 w-full rounded-xl border border-border-subtle bg-card px-4 text-base text-text-primary placeholder:text-text-disabled outline-none transition-all focus:border-text-primary focus:ring-2 focus:ring-text-primary/10"
          />
        </Field>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
            Quick picks
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChange(s)}
                className={[
                  "rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
                  value === s
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-text-tertiary ring-1 ring-inset ring-border-subtle hover:bg-hover hover:text-text-primary",
                ].join(" ")}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <p className="flex items-start gap-2 text-[11.5px] leading-snug text-text-tertiary">
          <Sparkles size={11} className="mt-0.5 shrink-0 text-text-disabled" />
          <span>
            You can add more categories and dishes from your dashboard once
            setup is complete.
          </span>
        </p>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════
// Right-side panels
// ════════════════════════════════════════════════════════════════════

interface StepLabel {
  title:    string
  subtitle: string
}

/** Bottom caption block reused across every right-side panel. */
function PanelCaption({
  stepLabel,
  stepNum,
  tone = "dark",
}: {
  stepLabel: StepLabel
  stepNum:   number
  /** "dark" = white text for use over a photo; "light" = themed text on solid bg. */
  tone?:     "dark" | "light"
}) {
  const eyebrowCls =
    tone === "dark"
      ? "text-white/65"
      : "text-text-tertiary"
  const titleCls =
    tone === "dark"
      ? "text-white"
      : "text-text-primary"
  const subtitleCls =
    tone === "dark"
      ? "text-white/65"
      : "text-text-tertiary"

  return (
    <div className="absolute inset-x-0 bottom-0 p-8 xl:p-10">
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className={`text-[10.5px] font-bold uppercase tracking-[0.22em] ${eyebrowCls}`}>
            Chapter {pad2(stepNum)}
          </p>
          <h3 className={`mt-1 font-display text-[28px] font-black leading-[1.05] tracking-tight xl:text-[32px] ${titleCls}`}>
            {stepLabel.title}
          </h3>
        </div>
        <p className={`hidden max-w-[12rem] text-right text-[11.5px] leading-relaxed xl:block ${subtitleCls}`}>
          {stepLabel.subtitle}
        </p>
      </div>
    </div>
  )
}

/** Step 1 only — full-bleed photo of the selected business type. */
function TypePhoto({
  stepLabel,
  stepNum,
  selected,
}: {
  stepLabel: StepLabel
  stepNum:   number
  selected:  (typeof BUSINESS_TYPES)[number] | undefined
}) {
  if (!selected) return null
  return (
    <>
      <img
        src={selected.photo}
        alt=""
        className="h-full w-full object-cover"
        loading="eager"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
      <PanelCaption stepLabel={stepLabel} stepNum={stepNum} tone="dark" />
    </>
  )
}

/** Steps 2–5 — typographic chapter pages. Big display text over a quiet
 *  sunken background, hairline detail, no decorative imagery. */
function TypographicPanel({
  stepLabel,
  stepNum,
  step,
  name,
  slug,
  city,
  street,
  state,
  fulfill,
  firstCategory,
  type,
}: {
  stepLabel: StepLabel
  stepNum:   number
  step:      StepIndex
  name:      string
  slug:      string
  city:      string
  street:    string
  state:     string
  fulfill:   FulfillmentFlags
  firstCategory: string
  type:      (typeof BUSINESS_TYPES)[number] | undefined
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Subtle paper-grain feel: a very faint horizontal hairline grid. */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "1px 80px",
          color: "var(--foreground)",
        }}
      />

      <div className="relative flex h-full w-full flex-col justify-center px-10 pb-32 xl:px-14">
        {step === 1 && <NamingPage name={name} slug={slug} type={type} />}
        {step === 2 && <LocationPage city={city} street={street} state={state} />}
        {step === 3 && <ServicePage fulfill={fulfill} />}
        {step === 4 && <MenuPage category={firstCategory} type={type} />}
      </div>

      <PanelCaption stepLabel={stepLabel} stepNum={stepNum} tone="light" />
    </div>
  )
}

// ── Step 2 page — name + slug as oversized brand mark ────────────

function NamingPage({
  name,
  slug,
  type,
}: {
  name: string
  slug: string
  type: (typeof BUSINESS_TYPES)[number] | undefined
}) {
  const displayName = name || "Your store"
  const displaySlug = slug || "your-store"
  return (
    <div className="space-y-6">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary">
        Storefront mark
      </p>
      <motion.h1
        key={displayName}
        initial={{ opacity: 0.7, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="font-display text-[clamp(40px,5vw,72px)] font-black leading-[0.95] tracking-tight text-text-primary break-words"
      >
        {displayName}
      </motion.h1>
      <div className="flex items-center gap-3 text-[12px] text-text-secondary">
        <Globe size={12} strokeWidth={2.25} className="text-text-disabled" />
        <span className="font-mono tabular-nums">
          mikrochop.com/<span className="text-text-primary">{displaySlug}</span>
        </span>
      </div>
      {type && (
        <p className="text-[11px] uppercase tracking-[0.18em] text-text-disabled">
          Filed under · {type.label}
        </p>
      )}
    </div>
  )
}

// ── Step 3 page — address as oversized destination ────────────────

function LocationPage({
  city,
  street,
  state,
}: {
  city:   string
  street: string
  state:  string
}) {
  const displayCity = city || "—"
  return (
    <div className="space-y-6">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary">
        Located in
      </p>
      <motion.h1
        key={displayCity}
        initial={{ opacity: 0.7, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="font-display text-[clamp(40px,5vw,72px)] font-black leading-[0.95] tracking-tight text-text-primary break-words"
      >
        {displayCity}
      </motion.h1>
      <div className="space-y-1 text-[13px] leading-relaxed text-text-secondary">
        {street && <p>{street}</p>}
        {state && <p className="text-text-tertiary">{state}</p>}
        <p className="text-text-tertiary">Nigeria</p>
      </div>
    </div>
  )
}

// ── Step 4 page — services as a table of contents ────────────────

function ServicePage({ fulfill }: { fulfill: FulfillmentFlags }) {
  const rows: { label: string; on: boolean }[] = [
    { label: "Dine-in",  on: fulfill.enableDineIn },
    { label: "Takeaway", on: fulfill.enableTakeaway },
  ]
  return (
    <div className="space-y-6">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary">
        Services on offer
      </p>
      <ul className="divide-y divide-border-subtle border-y border-border-subtle">
        {rows.map((r) => (
          <li
            key={r.label}
            className="flex items-baseline justify-between gap-4 py-4"
          >
            <span
              className={[
                "font-display text-[32px] font-black tracking-tight leading-none xl:text-[40px]",
                r.on ? "text-text-primary" : "text-text-primary/20 line-through decoration-[1px]",
              ].join(" ")}
            >
              {r.label}
            </span>
            <span
              className={[
                "shrink-0 text-[10.5px] font-bold uppercase tracking-[0.22em]",
                r.on ? "text-text-secondary" : "text-text-disabled",
              ].join(" ")}
            >
              {r.on ? "On" : "Off"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ── Step 5 page — first category as a chapter title ──────────────

function MenuPage({
  category,
  type,
}: {
  category: string
  type:     (typeof BUSINESS_TYPES)[number] | undefined
}) {
  const displayCategory = category || "Your first section"
  return (
    <div className="space-y-6">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary">
        Menu opens with
      </p>
      <motion.h1
        key={displayCategory}
        initial={{ opacity: 0.7, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="font-display text-[clamp(40px,5vw,72px)] font-black leading-[0.95] tracking-tight text-text-primary break-words"
      >
        {displayCategory}
      </motion.h1>
      <p className="text-[11px] uppercase tracking-[0.18em] text-text-disabled">
        Section · {type?.label ?? "Restaurant"} · Page 01
      </p>
    </div>
  )
}
