"use client"

import { useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  ChevronRight,
  CreditCard,
  Edit3,
  Heart,
  Home,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Receipt,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  User as UserIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Navbar } from "../components/navbar"
import { Footer } from "../components/marketplace/footer"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useAuth } from "../components/marketplace/_auth/auth-context"
import { VerifyDialog } from "../components/marketplace/_auth/verify-dialog"
import { useAddresses } from "@/lib/hooks/use-addresses"
import { usePaymentMethods } from "@/lib/hooks/use-payment-methods"
import { useNotifPref } from "@/lib/hooks/use-notif-pref"
import { meApi } from "@/lib/api/auth-api"
import { useAuthHasHydrated, useAuthStore } from "@/lib/stores/auth-store"
import type {
  Address as ApiAddress,
  PaymentMethod as ApiPaymentMethod,
} from "@mikrochop/shared"

type SectionId = "profile" | "addresses" | "payment" | "notifications" | "security"

const sections: { id: SectionId; label: string; icon: LucideIcon; description: string }[] = [
  { id: "profile", label: "Profile", icon: UserIcon, description: "Personal details" },
  { id: "addresses", label: "Addresses", icon: MapPin, description: "Saved addresses" },
  { id: "payment", label: "Payment", icon: CreditCard, description: "Cards & wallets" },
  { id: "notifications", label: "Notifications", icon: Bell, description: "Order alerts" },
  { id: "security", label: "Security", icon: Shield, description: "Password, 2FA" },
]

export default function ProfilePage() {
  const [active, setActive] = useState<SectionId>("profile")
  const { user, isSignedIn, setSignInDialogOpen, signOut } = useAuth()
  const hasHydrated = useAuthHasHydrated()
  const authStatus  = useAuthStore((s) => s.authStatus)

  // While Zustand is rehydrating from localStorage (or the bootstrap /me call
  // is still in flight), render a neutral loading state instead of flashing
  // the "Sign in to view your profile" CTA — that flash is what the user sees
  // on every refresh otherwise.
  if (!hasHydrated || authStatus === "idle" || authStatus === "loading") {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <div className="pt-14">
          <main className="flex-1">
            <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
              <div className="mt-3 mb-6 space-y-2">
                <div className="h-7 w-40 rounded-md bg-secondary/70 animate-pulse" />
                <div className="h-3.5 w-72 rounded bg-secondary/50 animate-pulse" />
              </div>
              <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
                <div className="h-64 rounded-2xl bg-secondary/40 ring-1 ring-border/50 animate-pulse" />
                <div className="h-[420px] rounded-2xl bg-secondary/40 ring-1 ring-border/50 animate-pulse" />
              </div>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    )
  }

  // Not signed in — gentle prompt
  if (!isSignedIn || !user) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <div className="pt-14">
          <main className="flex-1">
            <div className="mx-auto max-w-md px-4 py-20 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
                <UserIcon size={22} strokeWidth={1.75} className="text-foreground/60" />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
                Sign in to view your profile
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Manage your addresses, payment methods, and preferences in one place.
              </p>
              <button
                type="button"
                onClick={() => setSignInDialogOpen(true)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]"
              >
                Sign in
              </button>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <main className="flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
            {/* Back link */}
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft size={12} strokeWidth={2.5} />
              Back to home
            </Link>

            {/* Title */}
            <div className="mt-3 mb-6">
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                Account
              </h1>
              <p className="mt-1 text-xs text-muted-foreground md:text-sm">
                Manage your details, addresses, payment, and preferences
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
              {/* Sidebar */}
              <ProfileSidebar
                user={user}
                active={active}
                onChange={setActive}
                onSignOut={signOut}
              />

              {/* Content */}
              <div>
                {active === "profile" && <ProfileSection user={user} />}
                {active === "addresses" && <AddressesSection />}
                {active === "payment" && <PaymentSection />}
                {active === "notifications" && <NotificationsSection />}
                {active === "security" && <SecuritySection />}
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

// ── Sidebar ────────────────────────────────────────────────────────

function ProfileSidebar({
  user,
  active,
  onChange,
  onSignOut,
}: {
  user: { name: string; email: string | null }
  active: SectionId
  onChange: (id: SectionId) => void
  onSignOut: () => void
}) {
  const initials = getInitials(user.name)

  return (
    <aside className="lg:sticky lg:top-20 lg:self-start">
      {/* Profile card */}
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12 ring-1 ring-foreground/5">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-bold tracking-tight text-foreground">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {user.email ?? "Add an email"}
            </p>
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="mt-3 rounded-2xl bg-card p-1.5 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
        <Link
          href="/orders"
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-foreground/80 hover:bg-secondary hover:text-foreground transition-colors"
        >
          <Receipt size={14} strokeWidth={2.25} className="text-foreground/65" />
          My orders
          <ChevronRight
            size={13}
            strokeWidth={2.5}
            className="ml-auto text-muted-foreground/60"
          />
        </Link>
        <Link
          href="/favorites"
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-foreground/80 hover:bg-secondary hover:text-foreground transition-colors"
        >
          <Heart size={14} strokeWidth={2.25} className="text-foreground/65" />
          Saved places
          <ChevronRight
            size={13}
            strokeWidth={2.5}
            className="ml-auto text-muted-foreground/60"
          />
        </Link>
      </div>

      {/* Section nav */}
      <nav
        aria-label="Account sections"
        className="mt-3 hide-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-card p-1.5 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] lg:flex-col lg:overflow-visible"
      >
        {sections.map((s) => {
          const Icon = s.icon
          const isActive = s.id === active
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onChange(s.id)}
              className={cn(
                "group flex shrink-0 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-secondary text-foreground ring-1 ring-inset ring-foreground/15"
                  : "text-foreground/75 hover:bg-secondary/60 hover:text-foreground lg:w-full"
              )}
            >
              <Icon
                size={14}
                strokeWidth={2.25}
                className={isActive ? "text-foreground" : "text-foreground/55"}
              />
              <span className="whitespace-nowrap">{s.label}</span>
              <span className="ml-auto hidden text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50 lg:inline">
                {s.description}
              </span>
            </button>
          )
        })}
      </nav>

      {/* Sign out */}
      <button
        type="button"
        onClick={onSignOut}
        className="mt-3 flex w-full items-center gap-2.5 rounded-2xl bg-card px-3.5 py-2.5 text-sm font-medium text-destructive ring-1 ring-border/50 hover:bg-destructive/5 hover:ring-destructive/30 transition-all"
      >
        <LogOut size={14} strokeWidth={2.25} />
        Sign out
      </button>
    </aside>
  )
}

// ── Section wrapper ────────────────────────────────────────────────

function SectionCard({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl bg-card p-5 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] md:p-6">
      <header className="mb-5 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground md:text-xl">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground md:text-[13px]">
              {description}
            </p>
          )}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

// ── Profile section ───────────────────────────────────────────────

function ProfileSection({ user }: { user: { name: string; email: string | null } }) {
  const storeUser = useAuthStore((s) => s.user)
  const setMe = useAuthStore((s) => s.setMe)

  const initialFirst = storeUser?.firstName ?? user.name.split(" ")[0] ?? ""
  const initialLast =
    storeUser?.lastName ??
    user.name.split(" ").slice(1).join(" ") ?? ""

  const [firstName, setFirstName] = useState(initialFirst)
  const [lastName,  setLastName]  = useState(initialLast)
  const [phone,     setPhone]     = useState(storeUser?.phone ?? "")
  const [email,     setEmail]     = useState(user.email ?? "")
  const [editing,   setEditing]   = useState<null | "name" | "phone" | "email">(null)
  const [busy,      setBusy]      = useState(false)
  const [error,     setError]     = useState<string | null>(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const [verifying, setVerifying] = useState<null | "email" | "phone">(null)

  const handleSaveName = async () => {
    const first = firstName.trim()
    if (!first) {
      setError("First name is required")
      return
    }
    setBusy(true)
    setError(null)
    try {
      // Only include lastName when it has a value. Empty → null on the server.
      const last = lastName.trim()
      const res = await meApi.updateProfile({
        firstName: first,
        lastName:  last.length ? last : null,
      })
      setMe({
        ...(storeUser ?? res.user),
        firstName: res.user.firstName,
        lastName:  res.user.lastName,
        tenants: [],
      } as any)
      setEditing(null)
      flashSaved()
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not update name")
    } finally {
      setBusy(false)
    }
  }

  const handleSavePhone = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await meApi.updateProfile({
        phone: phone.trim() || null,
      })
      setMe({
        ...(storeUser ?? res.user),
        phone: res.user.phone,
        tenants: [],
      } as any)
      setEditing(null)
      flashSaved()
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not update phone")
    } finally {
      setBusy(false)
    }
  }

  const handleSaveEmail = async () => {
    setBusy(true)
    setError(null)
    try {
      const trimmed = email.trim().toLowerCase()
      const res = await meApi.updateProfile({
        email: trimmed.length ? trimmed : null,
      })
      setMe({
        ...(storeUser ?? res.user),
        email:         res.user.email,
        emailVerified: res.user.emailVerified,
        tenants: [],
      } as any)
      setEditing(null)
      flashSaved()
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not update email")
    } finally {
      setBusy(false)
    }
  }

  const flashSaved = () => {
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 1800)
  }

  return (
    <div className="space-y-5">
      <SectionCard
        title="Personal details"
        description="Your name, contact info, and how vendors see you"
      >
        <div className="mb-5 flex items-center gap-4 rounded-xl bg-secondary/40 p-4 ring-1 ring-inset ring-border/40">
          <Avatar className="h-16 w-16 ring-2 ring-foreground/5">
            <AvatarFallback className="bg-primary text-primary-foreground text-base font-bold">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold tracking-tight text-foreground">
              {[firstName, lastName].filter(Boolean).join(" ") || user.name}
            </p>
            <p className="text-[11.5px] text-muted-foreground">
              Customer · Joined{" "}
              {storeUser?.createdAt
                ? new Date(storeUser.createdAt).toLocaleDateString(undefined, {
                    month: "short",
                    year: "numeric",
                  })
                : "—"}
            </p>
          </div>
          <button
            type="button"
            disabled
            title="Photo upload coming soon"
            className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[11.5px] font-semibold text-foreground/60 ring-1 ring-inset ring-border/60 cursor-not-allowed"
          >
            <Edit3 size={11} strokeWidth={2.5} />
            Change photo
          </button>
        </div>

        {error && <ErrorBanner message={error} />}
        {savedFlash && (
          <div className="mb-3 rounded-xl bg-success/10 px-3 py-2 ring-1 ring-inset ring-success/25 text-[12px] font-semibold text-success">
            Saved
          </div>
        )}

        <div className="divide-y divide-border/40">
          {/* Name row */}
          <EditableField
            icon={UserIcon}
            label="Name"
            valueDisplay={
              [firstName, lastName].filter(Boolean).join(" ") || "—"
            }
            editing={editing === "name"}
            busy={busy}
            onEdit={() => setEditing("name")}
            onCancel={() => {
              setFirstName(initialFirst)
              setLastName(initialLast)
              setEditing(null)
              setError(null)
            }}
            onSave={handleSaveName}
          >
            <div className="grid grid-cols-2 gap-2">
              <FormInput
                label="First name"
                value={firstName}
                onChange={setFirstName}
              />
              <FormInput
                label="Last name"
                value={lastName}
                onChange={setLastName}
              />
            </div>
          </EditableField>

          {/* Email row */}
          <EditableField
            icon={Mail}
            label="Email"
            valueDisplay={user.email ?? "Add an email"}
            verified={user.email ? storeUser?.emailVerified ?? false : undefined}
            editing={editing === "email"}
            busy={busy}
            actionLabel={user.email ? "Edit" : "Add"}
            onVerify={
              user.email && !storeUser?.emailVerified
                ? () => setVerifying("email")
                : undefined
            }
            onEdit={() => setEditing("email")}
            onCancel={() => {
              setEmail(user.email ?? "")
              setEditing(null)
              setError(null)
            }}
            onSave={handleSaveEmail}
          >
            <FormInput
              label="Email"
              value={email}
              onChange={setEmail}
              type="email"
              placeholder="you@example.com"
            />
          </EditableField>

          {/* Phone row */}
          <EditableField
            icon={Phone}
            label="Phone"
            valueDisplay={phone || "Not set"}
            verified={phone ? storeUser?.phoneVerified ?? false : undefined}
            editing={editing === "phone"}
            busy={busy}
            onVerify={
              phone && !storeUser?.phoneVerified
                ? () => setVerifying("phone")
                : undefined
            }
            onEdit={() => setEditing("phone")}
            onCancel={() => {
              setPhone(storeUser?.phone ?? "")
              setEditing(null)
              setError(null)
            }}
            onSave={handleSavePhone}
          >
            <FormInput
              label="Phone"
              value={phone}
              onChange={setPhone}
              placeholder="+234 ..."
              type="tel"
            />
          </EditableField>
        </div>
      </SectionCard>

      {/* Verification dialog (email + phone share the same component) */}
      <VerifyDialog
        open={verifying !== null}
        onOpenChange={(open) => {
          if (!open) setVerifying(null)
        }}
        channel={verifying ?? "email"}
        target={
          verifying === "email"
            ? user.email ?? ""
            : storeUser?.phone ?? ""
        }
      />
    </div>
  )
}

function EditableField({
  icon: Icon,
  label,
  valueDisplay,
  verified,
  editing,
  busy,
  actionLabel = "Edit",
  onEdit,
  onCancel,
  onSave,
  onVerify,
  children,
}: {
  icon: LucideIcon
  label: string
  valueDisplay: string
  verified?: boolean
  editing: boolean
  busy: boolean
  actionLabel?: string
  onEdit: () => void
  onCancel: () => void
  onSave: () => void
  /** When provided and `verified===false`, the Unverified badge becomes a button. */
  onVerify?: () => void
  children: React.ReactNode
}) {
  if (editing) {
    return (
      <div className="py-3 space-y-2.5">
        {children}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSave}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11.5px] font-semibold text-primary-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 transition-all disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="inline-flex items-center rounded-full px-3 py-1.5 text-[11.5px] font-semibold text-foreground/70 hover:bg-secondary hover:text-foreground transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/60 ring-1 ring-inset ring-border/40">
        <Icon size={14} strokeWidth={2.25} className="text-foreground/65" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          {label}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5">
          <p className="truncate text-sm font-semibold text-foreground">{valueDisplay}</p>
          {verified === true && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-success-muted px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-success">
              Verified
            </span>
          )}
          {verified === false && (
            onVerify ? (
              <button
                type="button"
                onClick={onVerify}
                className="inline-flex items-center gap-0.5 rounded-md bg-attention-muted px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-attention hover:bg-attention/15 transition-colors"
              >
                Verify now
              </button>
            ) : (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-attention-muted px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-attention">
                Unverified
              </span>
            )
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-foreground/65 hover:bg-secondary hover:text-foreground transition-colors"
      >
        <Edit3 size={10} strokeWidth={2.5} />
        {actionLabel}
      </button>
    </div>
  )
}

// ── Addresses section ─────────────────────────────────────────────

function iconForLabel(label: string | undefined): LucideIcon {
  const l = (label ?? "").toLowerCase()
  if (l.includes("home")) return Home
  if (l.includes("work") || l.includes("office")) return Briefcase
  if (l.includes("gym") || l.includes("studio")) return Sparkles
  return MapPin
}

function AddressesSection() {
  const { addresses, loading, loaded, error, add, remove, setDefault } = useAddresses()
  const [showForm, setShowForm] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  return (
    <SectionCard
      title="Saved addresses"
      description="Saved spots for faster checkout"
      action={
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11.5px] font-semibold text-primary-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 transition-all"
        >
          <Plus size={11} strokeWidth={2.5} />
          {showForm ? "Cancel" : "New address"}
        </button>
      }
    >
      {showForm && (
        <NewAddressForm
          onCancel={() => setShowForm(false)}
          onSubmit={async (payload) => {
            await add(payload)
            setShowForm(false)
          }}
        />
      )}

      {error && <ErrorBanner message={error} />}

      {!loaded && loading ? (
        <LoadingRow label="Loading your addresses…" />
      ) : addresses.length === 0 ? (
        <EmptyResourceState
          label="No saved addresses yet"
          hint="Add one for faster checkout."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <AddressCard
              key={a.id}
              address={a}
              busy={busyId === a.id}
              onMakeDefault={async () => {
                setBusyId(a.id)
                try {
                  await setDefault(a.id)
                } finally {
                  setBusyId(null)
                }
              }}
              onDelete={async () => {
                setBusyId(a.id)
                try {
                  await remove(a.id)
                } finally {
                  setBusyId(null)
                }
              }}
            />
          ))}
        </div>
      )}
    </SectionCard>
  )
}

function AddressCard({
  address,
  busy,
  onMakeDefault,
  onDelete,
}: {
  address: ApiAddress
  busy: boolean
  onMakeDefault: () => Promise<void> | void
  onDelete: () => Promise<void> | void
}) {
  const Icon = iconForLabel(address.label)
  const cityLine = [address.city, address.state].filter(Boolean).join(", ")
  return (
    <article
      className={cn(
        "relative flex flex-col gap-2 rounded-xl bg-card p-3.5 ring-1 transition-all",
        address.isDefault
          ? "ring-foreground/30 shadow-[0_1px_3px_-1px_rgba(0,0,0,0.06)]"
          : "ring-border/50 hover:ring-foreground/15",
        busy && "opacity-60 pointer-events-none",
      )}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary ring-1 ring-inset ring-border/40">
          <Icon size={14} strokeWidth={2.25} className="text-foreground/70" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="font-display text-sm font-bold tracking-tight text-foreground">
              {address.label ?? "Address"}
            </p>
            {address.isDefault && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-foreground/[0.08] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-foreground ring-1 ring-inset ring-border/50">
                <Star size={8} strokeWidth={2.5} fill="currentColor" />
                Default
              </span>
            )}
          </div>
          <p className="mt-0.5 line-clamp-1 text-[12px] text-foreground/80">
            {address.street}
          </p>
          {cityLine && (
            <p className="text-[11px] text-muted-foreground">{cityLine}</p>
          )}
        </div>
      </div>

      {address.instructions && (
        <p className="flex items-start gap-1 rounded-lg bg-secondary/40 px-2.5 py-1.5 text-[11px] text-muted-foreground ring-1 ring-inset ring-border/30">
          <MessageSquare
            size={10}
            strokeWidth={2.25}
            className="mt-0.5 shrink-0 text-foreground/50"
          />
          {address.instructions}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        {!address.isDefault ? (
          <button
            type="button"
            onClick={onMakeDefault}
            disabled={busy}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-foreground/75 ring-1 ring-inset ring-border/40 hover:bg-secondary/70 hover:text-foreground transition-all"
          >
            <Star size={10} strokeWidth={2.5} />
            Make default
          </button>
        ) : (
          <span className="text-[10.5px] font-medium text-muted-foreground">
            Used for checkout by default
          </span>
        )}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Delete"
            onClick={onDelete}
            disabled={busy}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <Trash2 size={11} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </article>
  )
}

// ── Inline new-address form ──────────────────────────────────────

function NewAddressForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void
  onSubmit: (payload: {
    label?: string
    street: string
    city: string
    state?: string
    country: string
    instructions?: string
    isDefault?: boolean
  }) => Promise<void>
}) {
  const [label, setLabel] = useState("Home")
  const [street, setStreet] = useState("")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [instructions, setInstructions] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await onSubmit({
        label: label.trim() || undefined,
        street: street.trim(),
        city: city.trim(),
        state: state.trim() || undefined,
        country: "NG",
        instructions: instructions.trim() || undefined,
      })
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? "Could not save")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-4 rounded-xl bg-secondary/40 p-4 ring-1 ring-inset ring-border/50 space-y-3"
    >
      <div className="grid grid-cols-2 gap-2">
        <FormInput label="Label" value={label} onChange={setLabel} placeholder="Home" />
        <FormInput label="State" value={state} onChange={setState} placeholder="Lagos" />
      </div>
      <FormInput
        label="Street address"
        value={street}
        onChange={setStreet}
        placeholder="14 Ozumba Mbadiwe Ave, Apt 4B"
        required
      />
      <FormInput
        label="City / Area"
        value={city}
        onChange={setCity}
        placeholder="Victoria Island"
        required
      />
      <FormTextarea
        label="Address notes (optional)"
        value={instructions}
        onChange={setInstructions}
        placeholder="Gate code 0421. Leave at door."
      />

      {error && <ErrorBanner message={error} inline />}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={busy || !street.trim() || !city.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-primary-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 transition-all disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save address"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center rounded-full px-3 py-2 text-[12px] font-semibold text-foreground/70 hover:bg-secondary hover:text-foreground transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function FormInput({
  label,
  value,
  onChange,
  placeholder,
  required,
  type = "text",
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
  type?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-lg bg-background px-3 py-2 text-sm text-foreground ring-1 ring-inset ring-border/60 placeholder:text-muted-foreground outline-none focus:ring-foreground/30 transition-all"
      />
    </label>
  )
}

function FormTextarea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={2}
        className="w-full resize-none rounded-lg bg-background px-3 py-2 text-sm text-foreground ring-1 ring-inset ring-border/60 placeholder:text-muted-foreground outline-none focus:ring-foreground/30 transition-all"
      />
    </label>
  )
}

function ErrorBanner({ message, inline }: { message: string; inline?: boolean }) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-xl bg-destructive/8 px-3 py-2 ring-1 ring-inset ring-destructive/25",
        !inline && "mb-3",
      )}
    >
      <AlertCircle size={13} strokeWidth={2.25} className="mt-0.5 shrink-0 text-destructive" />
      <p className="text-[12.5px] text-destructive leading-snug">{message}</p>
    </div>
  )
}

function LoadingRow({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-xl bg-secondary/30 p-6 text-muted-foreground ring-1 ring-dashed ring-border/40">
      <Loader2 size={14} strokeWidth={2.25} className="animate-spin" />
      <span className="text-xs font-semibold">{label}</span>
    </div>
  )
}

function EmptyResourceState({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-secondary/30 p-6 text-center ring-1 ring-dashed ring-border/40">
      <p className="text-sm font-semibold text-foreground">{label}</p>
      {hint && <p className="mt-1 text-[11.5px] text-muted-foreground">{hint}</p>}
    </div>
  )
}

// ── Payment section ──────────────────────────────────────────────

function PaymentSection() {
  const { methods, loading, loaded, error, setDefault, remove } = usePaymentMethods()
  const [busyId, setBusyId] = useState<string | null>(null)

  return (
    <div className="space-y-5">
      <SectionCard
        title="Payment methods"
        description="Cards and wallets you've saved"
        action={
          <button
            type="button"
            disabled
            title="Cards are saved automatically after your first checkout — no manual add for now."
            className="inline-flex items-center gap-1.5 rounded-full bg-primary/30 px-3.5 py-1.5 text-[11.5px] font-semibold text-primary-foreground/80 cursor-not-allowed"
          >
            <Plus size={11} strokeWidth={2.5} />
            Saved at checkout
          </button>
        }
      >
        {error && <ErrorBanner message={error} />}
        {!loaded && loading ? (
          <LoadingRow label="Loading payment methods…" />
        ) : methods.length === 0 ? (
          <EmptyResourceState
            label="No saved cards yet"
            hint="Pay with a card at checkout once and it'll show up here for next time."
          />
        ) : (
          <div className="space-y-2.5">
            {methods.map((m) => (
              <PaymentCard
                key={m.id}
                method={m}
                busy={busyId === m.id}
                onMakeDefault={async () => {
                  setBusyId(m.id)
                  try {
                    await setDefault(m.id)
                  } finally {
                    setBusyId(null)
                  }
                }}
                onDelete={async () => {
                  setBusyId(m.id)
                  try {
                    await remove(m.id)
                  } finally {
                    setBusyId(null)
                  }
                }}
              />
            ))}
          </div>
        )}
      </SectionCard>

      {/* Alternative payment methods */}
      <SectionCard
        title="Other ways to pay"
        description="Mikrochop balance, vouchers and cash"
      >
        <div className="space-y-2">
          <OtherPayRow
            icon={Sparkles}
            label="Mikrochop wallet"
            sub="Balance: ₦5,200 · Top up to earn 5% extra"
            actionLabel="Top up"
          />
          <OtherPayRow
            icon={Receipt}
            label="Vouchers"
            sub="No active vouchers"
            actionLabel="Redeem code"
          />
          <OtherPayRow
            icon={ShoppingBag}
            label="Cash"
            sub="Pay when you collect your order"
            actionLabel="Manage"
          />
        </div>
      </SectionCard>
    </div>
  )
}

function PaymentCard({
  method,
  busy,
  onMakeDefault,
  onDelete,
}: {
  method: ApiPaymentMethod
  busy: boolean
  onMakeDefault: () => Promise<void> | void
  onDelete: () => Promise<void> | void
}) {
  const label = method.brand
    ? method.brand.charAt(0).toUpperCase() + method.brand.slice(1)
    : method.type === "WALLET"
      ? method.walletLabel ?? "Wallet"
      : method.type === "BANK"
        ? method.bankName ?? "Bank"
        : method.provider
  const last4 = method.last4 ?? method.bankAccountLast4 ?? "····"
  const exp =
    method.expMonth && method.expYear
      ? `${String(method.expMonth).padStart(2, "0")}/${String(method.expYear).slice(-2)}`
      : null
  return (
    <article
      className={cn(
        "flex items-center gap-3 rounded-xl bg-card p-3.5 ring-1 transition-all",
        method.isDefault
          ? "ring-foreground/30 shadow-[0_1px_3px_-1px_rgba(0,0,0,0.06)]"
          : "ring-border/50 hover:ring-foreground/15",
        busy && "opacity-60 pointer-events-none",
      )}
    >
      <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-foreground text-[10px] font-black uppercase tracking-wider text-background">
        {label.slice(0, 4)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="font-display text-sm font-bold tracking-tight text-foreground tabular-nums">
            •••• {last4}
          </p>
          {method.isDefault && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-primary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary-foreground">
              <Star size={8} strokeWidth={2.5} fill="currentColor" />
              Default
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[11px] text-muted-foreground truncate">
          {[label, exp && `Exp ${exp}`, method.holderName]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="flex items-center gap-1">
        {!method.isDefault && (
          <button
            type="button"
            onClick={onMakeDefault}
            disabled={busy}
            className="hidden rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-foreground/75 ring-1 ring-inset ring-border/40 hover:bg-secondary/70 hover:text-foreground transition-all sm:inline-flex"
          >
            Make default
          </button>
        )}
        <button
          type="button"
          aria-label="Remove"
          onClick={onDelete}
          disabled={busy}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <Trash2 size={13} strokeWidth={2.5} />
        </button>
      </div>
    </article>
  )
}

function OtherPayRow({
  icon: Icon,
  label,
  sub,
  actionLabel,
}: {
  icon: LucideIcon
  label: string
  sub: string
  actionLabel: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-secondary/40 p-3 ring-1 ring-inset ring-border/40">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card ring-1 ring-inset ring-border/40">
        <Icon size={14} strokeWidth={2.25} className="text-foreground/70" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="text-[11px] text-muted-foreground">{sub}</p>
      </div>
      <button
        type="button"
        className="inline-flex items-center rounded-full bg-card px-3 py-1.5 text-[11.5px] font-semibold text-foreground/80 ring-1 ring-inset ring-border/50 hover:bg-secondary hover:text-foreground transition-all"
      >
        {actionLabel}
      </button>
    </div>
  )
}

// ── Notifications section ────────────────────────────────────────

type TopicCopy = {
  id: string
  label: string
  description: string
}

const NOTIF_TOPICS: TopicCopy[] = [
  { id: "orders", label: "Order updates", description: "Receipts, status changes, ETA updates" },
  { id: "pickup", label: "Pickup alerts", description: "Ready for pickup, status updates" },
  { id: "promotions", label: "Promotions & offers", description: "Discounts, vendor promos, loyalty rewards" },
  { id: "news", label: "Product news", description: "New vendors, features and city launches" },
]

function NotificationsSection() {
  const { pref, loading, loaded, error, setTopicChannel, update } = useNotifPref()

  return (
    <div className="space-y-5">
      <SectionCard
        title="Notifications"
        description="Choose how you want to hear from us"
      >
        {error && <ErrorBanner message={error} />}
        {!loaded && loading ? (
          <LoadingRow label="Loading preferences…" />
        ) : (
          <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-border/40">
            <div className="grid grid-cols-[1fr_repeat(3,40px)] gap-2 bg-secondary/40 px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:grid-cols-[1fr_repeat(3,60px)]">
              <span>Topic</span>
              <span className="text-center">Push</span>
              <span className="text-center">Email</span>
              <span className="text-center">SMS</span>
            </div>
            <div className="divide-y divide-border/30 bg-card">
              {NOTIF_TOPICS.map((topic) => {
                const ch = pref.topics[topic.id] ?? {
                  push: false,
                  email: false,
                  sms: false,
                }
                return (
                  <NotifRow
                    key={topic.id}
                    topic={topic}
                    channels={ch}
                    onToggle={(channel, on) =>
                      setTopicChannel(topic.id, channel, on).catch(() => {})
                    }
                  />
                )
              })}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-info-muted p-3 ring-1 ring-inset ring-info/20">
          <Bell size={14} strokeWidth={2.25} className="mt-0.5 shrink-0 text-info" />
          <p className="text-[11.5px] leading-relaxed text-foreground/80">
            <span className="font-semibold text-foreground">Critical alerts</span> (failed
            payment, account security) are always sent on every channel and can't be turned off.
          </p>
        </div>
      </SectionCard>

      <SectionCard
        title="Quiet hours"
        description="Pause non-critical notifications during set hours"
      >
        <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary/40 p-3.5 ring-1 ring-inset ring-border/40">
          <div>
            <p className="text-sm font-semibold text-foreground">
              {pref.quietHoursStart && pref.quietHoursEnd
                ? `${pref.quietHoursStart} → ${pref.quietHoursEnd}`
                : "10:00 → 07:00"}
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              Order updates still come through; promos are held
            </p>
          </div>
          <ToggleCompact
            on={pref.quietHoursEnabled}
            onChange={(on) =>
              update({
                quietHoursEnabled: on,
                quietHoursStart: pref.quietHoursStart ?? "22:00",
                quietHoursEnd:   pref.quietHoursEnd   ?? "07:00",
                quietHoursTz:    pref.quietHoursTz    ?? "Africa/Lagos",
              }).catch(() => {})
            }
          />
        </div>
      </SectionCard>
    </div>
  )
}

function NotifRow({
  topic,
  channels,
  onToggle,
}: {
  topic: TopicCopy
  channels: { push: boolean; email: boolean; sms: boolean }
  onToggle: (channel: "push" | "email" | "sms", on: boolean) => void
}) {
  return (
    <div className="grid grid-cols-[1fr_repeat(3,40px)] items-center gap-2 px-3.5 py-3 sm:grid-cols-[1fr_repeat(3,60px)]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{topic.label}</p>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">{topic.description}</p>
      </div>
      <ToggleCompact on={channels.push} onChange={(v) => onToggle("push", v)} />
      <ToggleCompact on={channels.email} onChange={(v) => onToggle("email", v)} />
      <ToggleCompact on={channels.sms} onChange={(v) => onToggle("sms", v)} />
    </div>
  )
}

function ToggleCompact({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cn(
        "mx-auto inline-flex h-5 w-9 items-center rounded-full ring-1 ring-inset transition-all duration-150",
        on
          ? "bg-primary ring-foreground/40"
          : "bg-secondary ring-border/50"
      )}
    >
      <span
        className={cn(
          "block h-4 w-4 rounded-full bg-background shadow-sm transition-transform duration-150",
          on ? "translate-x-4" : "translate-x-0.5"
        )}
      />
    </button>
  )
}

// ── Security section ─────────────────────────────────────────────

function SecuritySection() {
  return (
    <div className="space-y-5">
      <SectionCard
        title="Security"
        description="Protect your account with strong defaults"
      >
        <div className="divide-y divide-border/40">
          <SecurityRow
            icon={Shield}
            label="Password"
            sub="Last changed 3 months ago"
            actionLabel="Change"
          />
          <SecurityRow
            icon={Phone}
            label="Two-factor authentication"
            sub="Add an extra layer at sign-in"
            badgeLabel="Off"
            badgeTone="attention"
            actionLabel="Set up"
          />
          <SecurityRow
            icon={Mail}
            label="Recovery email"
            sub="Used if you lose access"
            badgeLabel="Not set"
            badgeTone="attention"
            actionLabel="Add"
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Active sessions"
        description="Devices currently signed in to your account"
      >
        <div className="space-y-2">
          <SessionRow
            device="Chrome · macOS"
            location="Lagos, Nigeria"
            isCurrent
            lastActive="Now"
          />
          <SessionRow
            device="Mikrochop iOS"
            location="Lagos, Nigeria"
            lastActive="2 days ago"
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Danger zone"
        description="Permanent account actions"
      >
        <div className="flex items-start justify-between gap-3 rounded-xl bg-destructive/5 p-4 ring-1 ring-inset ring-destructive/20">
          <div>
            <p className="text-sm font-bold text-destructive">Delete account</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-foreground/70">
              Permanently remove your account, order history, addresses and payment
              methods. This can't be undone.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-destructive px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-[0_1px_3px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.15)] hover:brightness-110 transition-all"
          >
            <Trash2 size={11} strokeWidth={2.5} />
            Delete account
          </button>
        </div>
      </SectionCard>
    </div>
  )
}

function SecurityRow({
  icon: Icon,
  label,
  sub,
  badgeLabel,
  badgeTone,
  actionLabel,
}: {
  icon: LucideIcon
  label: string
  sub: string
  badgeLabel?: string
  badgeTone?: "success" | "attention"
  actionLabel: string
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/60 ring-1 ring-inset ring-border/40">
        <Icon size={14} strokeWidth={2.25} className="text-foreground/65" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-semibold text-foreground">{label}</p>
          {badgeLabel && (
            <span
              className={cn(
                "inline-flex items-center rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                badgeTone === "success"
                  ? "bg-success-muted text-success"
                  : "bg-attention-muted text-attention"
              )}
            >
              {badgeLabel}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">{sub}</p>
      </div>
      <button
        type="button"
        className="inline-flex items-center rounded-full bg-secondary px-3 py-1.5 text-[11.5px] font-semibold text-foreground/80 ring-1 ring-inset ring-border/40 hover:bg-secondary/70 hover:text-foreground transition-all"
      >
        {actionLabel}
      </button>
    </div>
  )
}

function SessionRow({
  device,
  location,
  lastActive,
  isCurrent,
}: {
  device: string
  location: string
  lastActive: string
  isCurrent?: boolean
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-secondary/40 p-3 ring-1 ring-inset ring-border/40">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card ring-1 ring-inset ring-border/40">
        <Building2 size={14} strokeWidth={2.25} className="text-foreground/70" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-semibold text-foreground">{device}</p>
          {isCurrent && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-success-muted px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-success">
              <span className="h-1 w-1 rounded-full bg-success" />
              This device
            </span>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground">
          {location} · {lastActive}
        </p>
      </div>
      {!isCurrent && (
        <button
          type="button"
          className="inline-flex items-center rounded-full bg-card px-3 py-1.5 text-[11.5px] font-semibold text-destructive ring-1 ring-inset ring-destructive/20 hover:bg-destructive/5 transition-all"
        >
          Sign out
        </button>
      )}
    </div>
  )
}

// ── Helpers ──────────────────────────────────────────────────────

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0 || parts[0] === "") return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
