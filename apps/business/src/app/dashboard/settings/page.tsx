// app/dashboard/settings/page.tsx
"use client";

/**
 * Settings — tabbed store configuration.
 *
 * Tabs:
 *   Profile    — name, description, contact, address
 *   Branding   — logo + cover image (upload via media service)
 *   Storefront — currency + which order types are enabled
 *
 * Each tab tracks its own dirty state and saves independently.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useBootstrapProfile,
  useBootstrapSettings,
  useUpdateTenantProfile,
  useUpdateTenantBranding,
  useUpdateTenantSettings,
  useTenantId,
} from "@/lib/hooks/use-dashboard";
import { useUploadMedia } from "@/lib/hooks/use-media";
import {
  Loader2,
  Save,
  Building2,
  ImageIcon,
  Store,
  Clock,
  Check,
  Upload,
  X,
  Globe,
  Mail,
  Phone,
  MapPin,
  Utensils,
  ShoppingBag,
  MessageCircle,
  AtSign,
  FileText,
  Megaphone,
  Power,
  Plus,
  Trash2,
  Landmark,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useBanks, useRegisterPayout } from "@/lib/hooks/use-dashboard";
import { RequirePermission } from "@/app/dashboard/_components/require-permission";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Tab = "profile" | "hours" | "storefront" | "branding" | "payouts";

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "profile",    label: "Profile",    icon: Building2 },
  { id: "hours",      label: "Hours",      icon: Clock },
  { id: "storefront", label: "Storefront", icon: Store },
  { id: "branding",   label: "Branding",   icon: ImageIcon },
  { id: "payouts",    label: "Payouts",    icon: Landmark },
];

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("profile");

  return (
    <RequirePermission permission="settings.view">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="mb-7">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Configure how your store shows up — its identity, branding, and which
          ways customers can order.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-8 lg:gap-12 items-start">
        {/* Vertical tab rail (desktop) */}
        <nav className="lg:sticky lg:top-20 hidden lg:block space-y-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const isActive = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] font-semibold transition-colors",
                  isActive
                    ? "bg-sunken text-text-primary"
                    : "text-text-tertiary hover:bg-hover hover:text-text-primary",
                )}
              >
                <Icon size={14} strokeWidth={2} className={isActive ? "text-text-primary" : "text-text-disabled"} />
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* Mobile horizontal tabs */}
        <div className="flex items-center gap-1 border-b border-border-subtle lg:hidden -mt-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            const isActive = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "relative inline-flex items-center gap-2 h-10 px-4 text-[12.5px] font-semibold transition-colors",
                  isActive ? "text-text-primary" : "text-text-tertiary hover:text-text-primary",
                )}
              >
                <Icon size={13} strokeWidth={2} />
                {t.label}
                {isActive && (
                  <span className="absolute -bottom-px left-3 right-3 h-0.5 rounded-full bg-growth" />
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="min-w-0 max-w-2xl">
          {tab === "profile" && <ProfileTab />}
          {tab === "hours" && <HoursTab />}
          {tab === "storefront" && <StorefrontTab />}
          {tab === "branding" && <BrandingTab />}
          {tab === "payouts" && <PayoutsTab />}
        </div>
      </div>
    </div>
    </RequirePermission>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// PROFILE
// ═══════════════════════════════════════════════════════════════════════

interface ProfileForm {
  name: string;
  description: string;
  email: string;
  phone: string;
  website: string;
  whatsapp: string;
  instagram: string;
  street: string;
  landmark: string;
  city: string;
  state: string;
  country: string;
  timezone: string;
  businessRegNumber: string;
  taxId: string;
}

function ProfileTab() {
  const profile = useBootstrapProfile() as any;
  const update  = useUpdateTenantProfile();

  const initial = useMemo<ProfileForm>(() => ({
    name:        profile?.name ?? "",
    description: profile?.description ?? "",
    email:       profile?.email ?? "",
    phone:       profile?.phone ?? "",
    website:     profile?.website ?? "",
    whatsapp:    profile?.whatsapp ?? "",
    instagram:   profile?.instagram ?? "",
    street:      profile?.street ?? "",
    landmark:    profile?.landmark ?? "",
    city:        profile?.city ?? "",
    state:       profile?.state ?? "",
    country:     profile?.country ?? "",
    timezone:    profile?.timezone ?? "",
    businessRegNumber: profile?.businessRegNumber ?? "",
    taxId:             profile?.taxId ?? "",
  }), [profile]);

  const [form, setForm] = useState<ProfileForm | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (profile && !form) setForm(initial);
  }, [profile, form, initial]);

  const set = useCallback(
    <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) =>
      setForm((p) => (p ? { ...p, [k]: v } : p)),
    [],
  );

  if (!form) return <TabSkeleton />;

  const isDirty = JSON.stringify(form) !== JSON.stringify(initial);
  const canSave = form.name.trim().length > 0 && isDirty && !update.isPending;

  const handleSave = () => {
    if (!canSave) return;
    setSubmitError(null);
    update.mutate(
      {
        name:        form.name.trim(),
        description: form.description.trim() || undefined,
        email:       form.email.trim() || undefined,
        phone:       form.phone.trim() || undefined,
        website:     form.website.trim() || undefined,
        whatsapp:    form.whatsapp.trim() || undefined,
        instagram:   form.instagram.trim() || undefined,
        street:      form.street.trim() || undefined,
        landmark:    form.landmark.trim() || undefined,
        city:        form.city.trim() || undefined,
        state:       form.state.trim() || undefined,
        country:     form.country.trim() || undefined,
        timezone:    form.timezone.trim() || undefined,
        businessRegNumber: form.businessRegNumber.trim() || undefined,
        taxId:             form.taxId.trim() || undefined,
      } as any,
      { onError: (e: any) => setSubmitError(e?.message ?? "Could not save") },
    );
  };

  return (
    <>
      <FormSection number="01" title="Identity">
        <Field label="Business name" required>
          <input
            type="text"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            maxLength={100}
            className={inputCls}
          />
        </Field>
        <Field label="Description">
          <textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="A short line customers see on your storefront."
            className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
          />
        </Field>
      </FormSection>

      <FormSection number="02" title="Contact">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Email">
            <IconInput icon={Mail}>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="hello@store.com"
                className={cn(inputCls, "pl-9")}
              />
            </IconInput>
          </Field>
          <Field label="Phone">
            <IconInput icon={Phone}>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="+234 8XX XXX XXXX"
                className={cn(inputCls, "pl-9")}
              />
            </IconInput>
          </Field>
        </div>
        <Field label="Website">
          <IconInput icon={Globe}>
            <input
              type="url"
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
              placeholder="https://…"
              className={cn(inputCls, "pl-9")}
            />
          </IconInput>
        </Field>
      </FormSection>

      <FormSection number="03" title="Social" subtitle="Where customers reach you outside the storefront.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="WhatsApp">
            <IconInput icon={MessageCircle}>
              <input
                type="tel"
                value={form.whatsapp}
                onChange={(e) => set("whatsapp", e.target.value)}
                placeholder="+234 8XX XXX XXXX"
                className={cn(inputCls, "pl-9")}
              />
            </IconInput>
          </Field>
          <Field label="Instagram">
            <IconInput icon={AtSign}>
              <input
                type="text"
                value={form.instagram}
                onChange={(e) => set("instagram", e.target.value)}
                placeholder="@yourhandle"
                className={cn(inputCls, "pl-9")}
              />
            </IconInput>
          </Field>
        </div>
      </FormSection>

      <FormSection number="04" title="Address">
        <Field label="Street">
          <IconInput icon={MapPin}>
            <input
              type="text"
              value={form.street}
              onChange={(e) => set("street", e.target.value)}
              placeholder="Street address"
              className={cn(inputCls, "pl-9")}
            />
          </IconInput>
        </Field>
        <Field label="Landmark">
          <input
            type="text"
            value={form.landmark}
            onChange={(e) => set("landmark", e.target.value)}
            placeholder="e.g. opposite the GTBank, beside…"
            className={inputCls}
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="City">
            <input type="text" value={form.city} onChange={(e) => set("city", e.target.value)} className={inputCls} />
          </Field>
          <Field label="State">
            <input type="text" value={form.state} onChange={(e) => set("state", e.target.value)} className={inputCls} />
          </Field>
          <Field label="Country">
            <input type="text" value={form.country} onChange={(e) => set("country", e.target.value)} placeholder="NG" className={inputCls} />
          </Field>
        </div>
      </FormSection>

      <FormSection number="05" title="Compliance" subtitle="Shown on receipts. Optional but recommended.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="CAC / Reg. number">
            <IconInput icon={FileText}>
              <input
                type="text"
                value={form.businessRegNumber}
                onChange={(e) => set("businessRegNumber", e.target.value)}
                placeholder="RC 1234567"
                className={cn(inputCls, "pl-9")}
              />
            </IconInput>
          </Field>
          <Field label="Tax ID (TIN)">
            <IconInput icon={FileText}>
              <input
                type="text"
                value={form.taxId}
                onChange={(e) => set("taxId", e.target.value)}
                placeholder="TIN"
                className={cn(inputCls, "pl-9")}
              />
            </IconInput>
          </Field>
        </div>
      </FormSection>

      {submitError && <ErrorBanner message={submitError} />}

      <SaveBar
        show={isDirty}
        canSave={canSave}
        saving={update.isPending}
        onDiscard={() => setForm(initial)}
        onSave={handleSave}
      />
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// BRANDING
// ═══════════════════════════════════════════════════════════════════════

function BrandingTab() {
  const profile  = useBootstrapProfile() as any;
  const tenantId = useTenantId();
  const update   = useUpdateTenantBranding();
  const upload   = useUploadMedia();

  const [logo, setLogo]   = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  const [initialised, setInitialised] = useState(false);
  const [uploading, setUploading] = useState<"logo" | "cover" | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (profile && !initialised) {
      setLogo(profile.logo ?? null);
      setCover(profile.coverImage ?? null);
      setInitialised(true);
    }
  }, [profile, initialised]);

  if (!initialised) return <TabSkeleton />;

  const isDirty = logo !== (profile?.logo ?? null) || cover !== (profile?.coverImage ?? null);

  const handleUpload = async (file: File, kind: "logo" | "cover") => {
    setSubmitError(null);

    // Show the picked image instantly (local preview) while it uploads.
    const localUrl = URL.createObjectURL(file);
    if (kind === "logo") setLogo(localUrl);
    else setCover(localUrl);
    setUploading(kind);
    setProgress(0);

    try {
      const result = await upload.mutateAsync({
        file,
        entityType: "TENANT",
        entityId:   tenantId ?? undefined,
        tenantId:   tenantId ?? undefined,
        purpose:    kind === "logo" ? "LOGO" : "COVER",
        onProgress: (p) => setProgress(p),
      });
      const url = result.media?.url;
      if (url) {
        if (kind === "logo") setLogo(url);
        else setCover(url);
      }
    } catch (e: any) {
      // Upload failed — drop the preview back to the last saved image.
      if (kind === "logo") setLogo(profile?.logo ?? null);
      else setCover(profile?.coverImage ?? null);
      setSubmitError(e?.message ?? "Upload failed");
    } finally {
      URL.revokeObjectURL(localUrl);
      setUploading(null);
      setProgress(null);
    }
  };

  const handleSave = () => {
    setSubmitError(null);
    // Never persist a transient local preview URL — only hosted (http) URLs.
    // A blob: url means an upload is still in flight or failed.
    const isHosted = (u: string | null) => !!u && /^https?:\/\//.test(u);
    if (!isHosted(logo) && !isHosted(cover)) {
      setSubmitError("Please wait for the image to finish uploading.");
      return;
    }
    update.mutate(
      {
        ...(isHosted(logo) ? { logo } : {}),
        ...(isHosted(cover) ? { coverImage: cover } : {}),
      } as any,
      { onError: (e: any) => setSubmitError(e?.message ?? "Could not save") },
    );
  };

  return (
    <>
      <FormSection number="01" title="Logo" subtitle="Square image shown in your navbar, receipts, and emails.">
        <div className="flex items-center gap-5">
          <BrandDrop
            onFile={(f) => handleUpload(f, "logo")}
            disabled={!!uploading}
            className="h-20 w-20 shrink-0 rounded-2xl bg-sunken border border-border-subtle"
          >
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-2xl">
              {logo ? (
                <img src={logo} alt="" className="h-full w-full object-cover" />
              ) : (
                <Building2 size={24} className="text-text-disabled" strokeWidth={1.5} />
              )}
            </div>
            {uploading === "logo" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl bg-background/75 backdrop-blur-sm">
                <Loader2 size={16} className="animate-spin text-text-primary" />
                <span className="text-[10px] font-bold tabular-nums text-text-secondary">
                  {progress ?? 0}%
                </span>
              </div>
            )}
          </BrandDrop>
          <div>
            <UploadButton
              kind="logo"
              uploading={uploading === "logo"}
              onFile={(f) => handleUpload(f, "logo")}
            />
            {logo && (
              <button
                type="button"
                onClick={() => setLogo(null)}
                className="ml-2 text-[11.5px] font-semibold text-text-tertiary hover:text-critical transition-colors"
              >
                Remove
              </button>
            )}
            <p className="text-[10.5px] text-text-disabled mt-2">Drag &amp; drop or click · JPG, PNG, WEBP · square works best · max 5MB</p>
          </div>
        </div>
      </FormSection>

      <FormSection number="02" title="Cover image" subtitle="The hero banner customers see first on your public storefront.">
        <div className="space-y-3">
          <BrandDrop
            onFile={(f) => handleUpload(f, "cover")}
            disabled={!!uploading}
            className="aspect-3/1 w-full rounded-2xl bg-sunken border border-border-subtle"
          >
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-2xl">
              {cover ? (
                <img src={cover} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-text-disabled">
                  <ImageIcon size={22} strokeWidth={1.5} />
                  <p className="text-[11px] font-semibold text-text-tertiary">
                    Drop an image here or click to upload
                  </p>
                </div>
              )}
            </div>
            {uploading === "cover" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-background/75 backdrop-blur-sm">
                <Loader2 size={20} className="animate-spin text-text-primary" />
                <div className="h-1 w-2/5 max-w-40 overflow-hidden rounded-full bg-sunken">
                  <div
                    className="h-full rounded-full bg-growth transition-[width] duration-200"
                    style={{ width: `${progress ?? 0}%` }}
                  />
                </div>
                <span className="text-[10.5px] font-bold tabular-nums text-text-secondary">
                  Uploading {progress ?? 0}%
                </span>
              </div>
            )}
          </BrandDrop>
          <div className="flex items-center gap-2">
            <UploadButton
              kind="cover"
              uploading={uploading === "cover"}
              onFile={(f) => handleUpload(f, "cover")}
            />
            {cover && (
              <button
                type="button"
                onClick={() => setCover(null)}
                className="text-[11.5px] font-semibold text-text-tertiary hover:text-critical transition-colors"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </FormSection>

      {submitError && <ErrorBanner message={submitError} />}

      <SaveBar
        show={isDirty}
        canSave={isDirty && !update.isPending && !uploading}
        saving={update.isPending}
        onDiscard={() => {
          setLogo(profile?.logo ?? null);
          setCover(profile?.coverImage ?? null);
        }}
        onSave={handleSave}
      />
    </>
  );
}

// Wraps a preview area to make it a drag-and-drop + click-to-browse target,
// same interaction as the product image dropzone.
function BrandDrop({
  onFile,
  disabled,
  className,
  children,
}: {
  onFile:     (file: File) => void;
  disabled?:  boolean;
  className?: string;
  children:   React.ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const pick = (f?: File | null) => {
    if (f) onFile(f);
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="Upload image"
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => e.key === "Enter" && !disabled && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDrag(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        if (!disabled) pick(e.dataTransfer.files?.[0]);
      }}
      className={cn(
        "relative cursor-pointer transition-shadow outline-none",
        "hover:border-primary/25 focus-visible:ring-2 focus-visible:ring-growth/40",
        disabled && "pointer-events-none opacity-80",
        drag && "ring-2 ring-growth ring-offset-2 ring-offset-background",
        className,
      )}
    >
      {children}
      {drag && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl border-2 border-dashed border-growth bg-growth/10">
          <Upload size={18} className="text-growth" />
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function UploadButton({
  kind,
  uploading,
  onFile,
}: {
  kind:      "logo" | "cover";
  uploading: boolean;
  onFile:    (file: File) => void;
}) {
  return (
    <label
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors cursor-pointer",
        uploading && "opacity-60 pointer-events-none",
      )}
    >
      {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} strokeWidth={2.25} />}
      {uploading ? "Uploading…" : `Upload ${kind}`}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        disabled={uploading}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </label>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// STOREFRONT
// ═══════════════════════════════════════════════════════════════════════

interface StorefrontForm {
  published: boolean;
  currency: string;
  enableDineIn: boolean;
  enableTakeaway: boolean;
  // numeric inputs held as strings for clean editing
  minOrderAmount: string;
  avgPrepMinutes: string;
  taxRate: string;
  serviceChargeRate: string;
  packagingFee: string;
  announcement: string;
}

// number | null → string for an input field
const numStr = (v: any) => (v === null || v === undefined ? "" : String(v));
// string → number | undefined (omit empties so they don't overwrite with 0)
const toNum = (v: string) => {
  const t = v.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
};

const ORDER_TYPES: { key: keyof StorefrontForm; label: string; description: string; icon: any }[] = [
  { key: "enableDineIn",   label: "Dine-in",   description: "Guests order and eat at your tables.", icon: Utensils },
  { key: "enableTakeaway", label: "Takeaway",  description: "Customers collect food to go.",        icon: ShoppingBag },
];

const CURRENCIES = ["NGN", "USD", "GBP", "EUR", "GHS", "KES", "ZAR"];

function StorefrontTab() {
  const settings = useBootstrapSettings() as any;
  const profile  = useBootstrapProfile() as any;
  const update   = useUpdateTenantSettings();

  const initial = useMemo<StorefrontForm>(() => ({
    // Anything other than INACTIVE (incl. legacy PENDING_SETUP) reads as "live".
    published:      (profile?.status ?? settings?.status) !== "INACTIVE",
    currency:       settings?.currency ?? profile?.currency ?? "NGN",
    enableDineIn:   settings?.enableDineIn ?? profile?.enableDineIn ?? true,
    enableTakeaway: settings?.enableTakeaway ?? profile?.enableTakeaway ?? true,
    minOrderAmount:           numStr(settings?.minOrderAmount),
    avgPrepMinutes:           numStr(settings?.avgPrepMinutes),
    taxRate:                  numStr(settings?.taxRate),
    serviceChargeRate:        numStr(settings?.serviceChargeRate),
    packagingFee:             numStr(settings?.packagingFee),
    announcement:             settings?.announcement ?? "",
  }), [settings, profile]);

  const [form, setForm] = useState<StorefrontForm | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if ((settings || profile) && !form) setForm(initial);
  }, [settings, profile, form, initial]);

  const set = useCallback(
    <K extends keyof StorefrontForm>(k: K, v: StorefrontForm[K]) =>
      setForm((p) => (p ? { ...p, [k]: v } : p)),
    [],
  );

  if (!form) return <TabSkeleton />;

  const isDirty = JSON.stringify(form) !== JSON.stringify(initial);
  const noOrderType = !form.enableDineIn && !form.enableTakeaway;
  const canSave = isDirty && !noOrderType && !update.isPending;

  const handleSave = () => {
    if (!canSave) return;
    setSubmitError(null);
    update.mutate(
      {
        status:         form.published ? "ACTIVE" : "INACTIVE",
        currency:       form.currency,
        enableDineIn:   form.enableDineIn,
        enableTakeaway: form.enableTakeaway,
        minOrderAmount:           toNum(form.minOrderAmount),
        avgPrepMinutes:           toNum(form.avgPrepMinutes),
        taxRate:                  toNum(form.taxRate),
        serviceChargeRate:        toNum(form.serviceChargeRate),
        packagingFee:             toNum(form.packagingFee),
        announcement:             form.announcement.trim() || undefined,
      } as any,
      { onError: (e: any) => setSubmitError(e?.message ?? "Could not save") },
    );
  };

  return (
    <>
      {/* Marketplace visibility */}
      <div className="mb-8 flex items-start justify-between gap-4 rounded-2xl border border-border-subtle bg-card p-4">
        <div className="flex items-start gap-3">
          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", form.published ? "bg-growth/10 text-growth" : "bg-sunken text-text-disabled")}>
            <Store size={16} />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-text-primary">
              {form.published ? "Live in the marketplace" : "Hidden from the marketplace"}
            </p>
            <p className="text-[11.5px] text-text-tertiary mt-0.5 max-w-sm leading-snug">
              {form.published
                ? "Customers can find and order from your store."
                : "Your store won't appear to customers until you go live."}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={form.published}
          onClick={() => set("published", !form.published)}
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition-colors",
            form.published ? "bg-growth" : "bg-border-default",
          )}
        >
          <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform", form.published ? "translate-x-[22px]" : "translate-x-0.5")} />
        </button>
      </div>

      <FormSection number="01" title="Currency">
        <Field label="Display currency">
          <div className="flex flex-wrap gap-1.5">
            {CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set("currency", c)}
                className={cn(
                  "inline-flex h-9 items-center px-3.5 rounded-full text-[12px] font-semibold transition-colors tabular-nums",
                  form.currency === c
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary",
                )}
              >
                {c}
              </button>
            ))}
          </div>
          <p className="text-[10.5px] text-text-disabled mt-2">
            Prices across your menu and receipts use this currency.
          </p>
        </Field>
      </FormSection>

      <FormSection number="02" title="Order types" subtitle="How customers can order from you. At least one must be on.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ORDER_TYPES.map((ot) => {
            const active = !!form[ot.key];
            const Icon = ot.icon;
            return (
              <button
                key={ot.key}
                type="button"
                onClick={() => set(ot.key, !active as any)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors",
                  active ? "border-primary/30 bg-card" : "border-border-subtle bg-card hover:bg-hover",
                )}
              >
                <div className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                  active ? "bg-sunken text-text-primary" : "bg-sunken text-text-disabled",
                )}>
                  <Icon size={15} strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-text-primary">{ot.label}</p>
                    <span
                      className={cn(
                        "relative h-5 w-9 rounded-full transition-colors shrink-0",
                        active ? "bg-primary" : "bg-border-default",
                      )}
                    >
                      <span className={cn(
                        "absolute top-0.5 h-4 w-4 rounded-full bg-background transition-all",
                        active ? "left-4.5" : "left-0.5",
                      )} />
                    </span>
                  </div>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5 leading-snug">{ot.description}</p>
                </div>
              </button>
            );
          })}
        </div>
        {noOrderType && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-critical/20 bg-critical/5 px-3.5 py-3">
            <X size={12} className="text-critical mt-0.5 shrink-0" />
            <p className="text-[11.5px] text-critical leading-relaxed">
              At least one order type must be enabled, or customers can't order anything.
            </p>
          </div>
        )}
      </FormSection>

      <FormSection number="03" title="Ordering" subtitle="Limits that apply to every order. Leave blank to skip.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={`Minimum order (${form.currency})`}>
            <input
              type="number" inputMode="decimal" min={0}
              value={form.minOrderAmount}
              onChange={(e) => set("minOrderAmount", e.target.value)}
              placeholder="0.00"
              className={cn(inputCls, "tabular-nums")}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection number="04" title="Charges" subtitle="Added at checkout on top of the order subtotal.">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Tax rate (%)">
            <input
              type="number" inputMode="decimal" min={0} max={100} step="0.1"
              value={form.taxRate}
              onChange={(e) => set("taxRate", e.target.value)}
              placeholder="7.5"
              className={cn(inputCls, "tabular-nums")}
            />
          </Field>
          <Field label="Service charge (%)">
            <input
              type="number" inputMode="decimal" min={0} max={100} step="0.1"
              value={form.serviceChargeRate}
              onChange={(e) => set("serviceChargeRate", e.target.value)}
              placeholder="0"
              className={cn(inputCls, "tabular-nums")}
            />
          </Field>
          <Field label={`Packaging (${form.currency})`}>
            <input
              type="number" inputMode="decimal" min={0}
              value={form.packagingFee}
              onChange={(e) => set("packagingFee", e.target.value)}
              placeholder="0.00"
              className={cn(inputCls, "tabular-nums")}
            />
          </Field>
        </div>
        <Field label="Avg. prep time (min)">
          <input
            type="number" inputMode="numeric" min={0}
            value={form.avgPrepMinutes}
            onChange={(e) => set("avgPrepMinutes", e.target.value)}
            placeholder="e.g. 20"
            className={cn(inputCls, "tabular-nums max-w-45")}
          />
          <span className="mt-1.5 block text-[10.5px] text-text-disabled">
            How long the kitchen typically needs before an order is ready.
          </span>
        </Field>
      </FormSection>

      <FormSection number="05" title="Announcement" subtitle="A short banner shown across your storefront. Leave blank to hide.">
        <Field label="Notice">
          <IconInput icon={Megaphone}>
            <input
              type="text"
              value={form.announcement}
              onChange={(e) => set("announcement", e.target.value)}
              maxLength={280}
              placeholder="e.g. Closed on public holidays · New menu this week"
              className={cn(inputCls, "pl-9")}
            />
          </IconInput>
        </Field>
      </FormSection>

      {submitError && <ErrorBanner message={submitError} />}

      <SaveBar
        show={isDirty}
        canSave={canSave}
        saving={update.isPending}
        onDiscard={() => setForm(initial)}
        onSave={handleSave}
      />
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// HOURS
// ═══════════════════════════════════════════════════════════════════════

type Period = { open: string; close: string };
type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
type OpeningHours = Partial<Record<DayKey, Period[]>>;

const DAYS: { key: DayKey; label: string }[] = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

function normalizeHours(raw: any): OpeningHours {
  const out: OpeningHours = {};
  if (raw && typeof raw === "object") {
    for (const { key } of DAYS) {
      const periods = raw[key];
      if (Array.isArray(periods)) {
        out[key] = periods
          .filter((p) => p && typeof p.open === "string" && typeof p.close === "string")
          .map((p) => ({ open: p.open, close: p.close }));
      }
    }
  }
  return out;
}

function HoursTab() {
  const settings = useBootstrapSettings() as any;
  const update   = useUpdateTenantSettings();

  const initial = useMemo(() => ({
    hours: normalizeHours(settings?.openingHours),
    accepting: settings?.isAcceptingOrders ?? true,
  }), [settings]);

  const [hours, setHours] = useState<OpeningHours | null>(null);
  const [accepting, setAccepting] = useState<boolean>(true);
  const [ready, setReady] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (settings && !ready) {
      setHours(initial.hours);
      setAccepting(initial.accepting);
      setReady(true);
    }
  }, [settings, ready, initial]);

  if (!ready || !hours) return <TabSkeleton />;

  const isDirty =
    JSON.stringify(hours) !== JSON.stringify(initial.hours) ||
    accepting !== initial.accepting;

  // Validate: every period has open < close
  const invalid = DAYS.some(({ key }) =>
    (hours[key] ?? []).some((p) => !p.open || !p.close || p.open >= p.close),
  );
  const canSave = isDirty && !invalid && !update.isPending;

  const setDay = (key: DayKey, periods: Period[]) =>
    setHours((h) => ({ ...(h ?? {}), [key]: periods }));

  const toggleDay = (key: DayKey, open: boolean) =>
    setDay(key, open ? [{ open: "09:00", close: "17:00" }] : []);

  const addPeriod = (key: DayKey) =>
    setDay(key, [...(hours[key] ?? []), { open: "09:00", close: "17:00" }]);

  const removePeriod = (key: DayKey, i: number) =>
    setDay(key, (hours[key] ?? []).filter((_, idx) => idx !== i));

  const editPeriod = (key: DayKey, i: number, field: keyof Period, value: string) =>
    setDay(key, (hours[key] ?? []).map((p, idx) => (idx === i ? { ...p, [field]: value } : p)));

  const copyMondayToAll = () => {
    const mon = hours.mon ?? [];
    const next: OpeningHours = {};
    for (const { key } of DAYS) next[key] = mon.map((p) => ({ ...p }));
    setHours(next);
  };

  const handleSave = () => {
    if (!canSave) return;
    setSubmitError(null);
    // Strip empty days to keep the JSON compact
    const payload: OpeningHours = {};
    for (const { key } of DAYS) {
      const periods = hours[key] ?? [];
      if (periods.length) payload[key] = periods;
    }
    update.mutate(
      { openingHours: payload, isAcceptingOrders: accepting } as any,
      { onError: (e: any) => setSubmitError(e?.message ?? "Could not save") },
    );
  };

  return (
    <>
      <FormSection number="01" title="Order acceptance">
        <button
          type="button"
          onClick={() => setAccepting((v) => !v)}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors",
            accepting ? "border-border-subtle bg-card hover:bg-hover" : "border-critical/30 bg-critical/5",
          )}
        >
          <div className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            accepting ? "bg-sunken text-growth" : "bg-critical/10 text-critical",
          )}>
            <Power size={15} strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-text-primary">
              {accepting ? "Accepting orders" : "Orders paused"}
            </p>
            <p className="text-[10.5px] text-text-tertiary mt-0.5 leading-snug">
              {accepting
                ? "Customers can place new orders during open hours."
                : "New orders are blocked — your hours stay untouched."}
            </p>
          </div>
          <span className={cn(
            "relative h-5 w-9 rounded-full transition-colors shrink-0",
            accepting ? "bg-growth" : "bg-border-default",
          )}>
            <span className={cn(
              "absolute top-0.5 h-4 w-4 rounded-full bg-background transition-all",
              accepting ? "left-4.5" : "left-0.5",
            )} />
          </span>
        </button>
      </FormSection>

      <FormSection
        number="02"
        title="Opening hours"
        subtitle="Set when you're open. Add a second slot for split shifts (e.g. lunch and dinner)."
      >
        <div className="space-y-2.5">
          {DAYS.map(({ key, label }) => {
            const periods = hours[key] ?? [];
            const isOpen = periods.length > 0;
            return (
              <div
                key={key}
                className="rounded-xl border border-border-subtle bg-card px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] font-semibold text-text-primary w-24 shrink-0">
                    {label}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-[11px] font-semibold",
                      isOpen ? "text-text-tertiary" : "text-text-disabled",
                    )}>
                      {isOpen ? "Open" : "Closed"}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleDay(key, !isOpen)}
                      className={cn(
                        "relative h-5 w-9 rounded-full transition-colors shrink-0",
                        isOpen ? "bg-primary" : "bg-border-default",
                      )}
                    >
                      <span className={cn(
                        "absolute top-0.5 h-4 w-4 rounded-full bg-background transition-all",
                        isOpen ? "left-4.5" : "left-0.5",
                      )} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-3 space-y-2">
                    {periods.map((p, i) => {
                      const bad = !!p.open && !!p.close && p.open >= p.close;
                      return (
                        <div key={i} className="flex items-center gap-2">
                          <input
                            type="time"
                            value={p.open}
                            onChange={(e) => editPeriod(key, i, "open", e.target.value)}
                            className={cn(timeCls, bad && "border-critical/40")}
                          />
                          <span className="text-text-disabled text-[12px]">—</span>
                          <input
                            type="time"
                            value={p.close}
                            onChange={(e) => editPeriod(key, i, "close", e.target.value)}
                            className={cn(timeCls, bad && "border-critical/40")}
                          />
                          <button
                            type="button"
                            onClick={() => removePeriod(key, i)}
                            className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-text-disabled hover:bg-hover hover:text-critical transition-colors"
                            aria-label="Remove slot"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => addPeriod(key)}
                      className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
                    >
                      <Plus size={12} strokeWidth={2.5} /> Add slot
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={copyMondayToAll}
          className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <Check size={12} strokeWidth={2.5} /> Copy Monday to every day
        </button>

        {invalid && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-critical/20 bg-critical/5 px-3.5 py-3">
            <X size={12} className="text-critical mt-0.5 shrink-0" />
            <p className="text-[11.5px] text-critical leading-relaxed">
              Each slot's closing time must be after its opening time.
            </p>
          </div>
        )}
      </FormSection>

      {submitError && <ErrorBanner message={submitError} />}

      <SaveBar
        show={isDirty}
        canSave={canSave}
        saving={update.isPending}
        onDiscard={() => {
          setHours(initial.hours);
          setAccepting(initial.accepting);
        }}
        onSave={handleSave}
      />
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// SHARED PRIMITIVES
// ═══════════════════════════════════════════════════════════════════════

const inputCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-primary/30 focus:ring-1 focus:ring-text-primary/15";

const timeCls =
  "h-9 w-[110px] rounded-lg border border-border-subtle bg-card px-2.5 text-[12.5px] text-text-primary tabular-nums outline-none transition-colors focus:border-primary/30 focus:ring-1 focus:ring-text-primary/15";

function FormSection({
  number, title, subtitle, children,
}: { number: string; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle py-8 first-of-type:border-t-0 first-of-type:pt-0">
      <header className="flex items-baseline gap-4 mb-5">
        <span className="font-display text-[28px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-[18px] font-extrabold leading-tight tracking-tight text-text-primary">
            {title}
          </h2>
          {subtitle && <p className="text-[12px] text-text-tertiary mt-1 leading-relaxed">{subtitle}</p>}
        </div>
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
        {label}
        {required && <span className="ml-1 text-critical">*</span>}
      </span>
      {children}
    </label>
  );
}

function IconInput({ icon: Icon, children }: { icon: any; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon size={12} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
      {children}
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mt-6 flex items-start gap-2 rounded-xl border border-critical/20 bg-critical/5 px-4 py-3">
      <X size={13} className="text-critical mt-0.5 shrink-0" />
      <p className="text-[12px] text-critical leading-relaxed">{message}</p>
    </div>
  );
}

function SaveBar({
  show, canSave, saving, onDiscard, onSave,
}: {
  show: boolean; canSave: boolean; saving: boolean; onDiscard: () => void; onSave: () => void;
}) {
  if (!show) return null;
  return (
    <div className="mt-10 pt-5 border-t border-border-subtle flex items-center justify-between gap-3 sticky bottom-0 bg-background/95 backdrop-blur-md -mx-4 sm:-mx-6 px-4 sm:px-6 pb-5 z-20">
      <p className="text-[11px] text-text-disabled hidden sm:block">You have unsaved changes.</p>
      <div className="flex items-center gap-2 ml-auto">
        <button
          type="button"
          onClick={onDiscard}
          className="inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!canSave}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors",
            canSave ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
          )}
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
          Save changes
        </button>
      </div>
    </div>
  );
}

// ─── Payouts tab — connect a bank for split settlement ──────────────────

function PayoutsTab() {
  const [provider, setProvider] = useState<"paystack" | "flutterwave">("paystack");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [done, setDone] = useState<{ provider: string; feePercent: number } | null>(null);

  const banksQ = useBanks(provider);
  const banksLoading = Boolean(banksQ.isLoading);
  const banksError  = Boolean(banksQ.isError);
  const banks: { name: string; code: string }[] = Array.isArray(banksQ.data)
    ? (banksQ.data as { name: string; code: string }[])
    : [];
  const uniqueBanks = useMemo(
    () => Array.from(new Map(banks.map((b) => [b.code, b])).values()),
    [banks],
  );
  const register = useRegisterPayout();

  const canSubmit =
    !!bankCode && accountNumber.trim().length >= 10 && !register.isPending;

  const submit = () => {
    if (!canSubmit) return;
    setDone(null);
    register.mutate(
      { provider, bankCode, accountNumber: accountNumber.trim() },
      {
        onSuccess: (res: any) =>
          setDone({ provider: res?.provider ?? provider, feePercent: res?.feePercent ?? 0 }),
      },
    );
  };

  const PROVIDERS = [
    { id: "paystack" as const, label: "Paystack" },
    { id: "flutterwave" as const, label: "Flutterwave" },
  ];

  return (
    <div className="space-y-7">
      <FormSection
        number="01"
        title="Payouts"
        subtitle="Connect your bank so order payments settle straight to you. We deduct a small platform fee per transaction; the rest is yours."
      >
        {done ? (
          <div className="flex items-start gap-3 rounded-xl border border-growth/25 bg-growth/5 px-4 py-3.5">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-growth" />
            <div className="text-[12.5px] leading-relaxed">
              <p className="font-semibold text-text-primary">Payout account connected</p>
              <p className="text-text-secondary">
                Future paid orders settle to your bank via{" "}
                <span className="capitalize">{done.provider}</span>
                {done.feePercent ? ` (minus a ${done.feePercent}% platform fee)` : ""}.
              </p>
              <button
                type="button"
                onClick={() => setDone(null)}
                className="mt-1.5 text-[11.5px] font-semibold text-text-tertiary hover:text-text-primary"
              >
                Update details
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Provider */}
            <Field label="Payment provider">
              <div className="flex gap-2">
                {PROVIDERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setProvider(p.id);
                      setBankCode("");
                    }}
                    className={cn(
                      "h-10 flex-1 rounded-xl border text-[13px] font-semibold transition-colors",
                      provider === p.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border-subtle bg-card text-text-secondary hover:bg-hover",
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </Field>

            {/* Bank */}
            <Field label="Bank">
              <Select
                value={bankCode}
                onValueChange={setBankCode}
                disabled={banksLoading || banksError}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      banksLoading ? "Loading banks…" :
                      banksError   ? "Provider not configured" :
                      "Select your bank"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {uniqueBanks.map((b) => (
                    <SelectItem key={b.code} value={b.code}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {banksError ? (
                <span className="mt-1.5 block text-[11px] text-critical">
                  <span className="capitalize">{provider}</span> API keys are not configured on the server.
                  Add <code className="font-mono">{provider === "flutterwave" ? "FLW_SECRET_KEY" : "PAYSTACK_SECRET_KEY"}</code> to your <code className="font-mono">.env</code>.
                </span>
              ) : null}
            </Field>

            {/* Account number */}
            <Field label="Account number">
              <input
                type="text"
                inputMode="numeric"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="0123456789"
                className={cn(inputCls, "tabular-nums")}
              />
            </Field>

            {register.error ? (
              <p className="text-[12px] font-medium text-critical">
                {(register.error as any)?.message ?? "Could not connect payout account."}
              </p>
            ) : null}

            <button
              type="button"
              onClick={submit}
              disabled={!canSubmit}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[13.5px] font-semibold text-primary-foreground transition-opacity disabled:opacity-50"
            >
              {register.isPending ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Connecting…
                </>
              ) : (
                <>
                  <Landmark size={15} /> Connect payout account
                </>
              )}
            </button>
          </div>
        )}
      </FormSection>
    </div>
  );
}

function TabSkeleton() {
  return (
    <div className="animate-pulse space-y-8">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="space-y-4">
          <div className="h-4 w-32 rounded bg-sunken" />
          <div className="h-10 rounded-xl bg-sunken" />
          <div className="h-10 rounded-xl bg-sunken" />
        </div>
      ))}
    </div>
  );
}
