"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Building2, Upload, ChevronDown, Check, Search, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useCreateTenant } from "@/lib/hooks/use-platform";

const inputClass =
  "h-10 w-full rounded-xl border border-border/60 bg-background px-3 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all";
const textareaClass =
  "w-full rounded-xl border border-border/60 bg-background px-3 py-2.5 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all resize-none";

function FormSelect({ value, onChange, options, placeholder = "Select...", searchable = true }: {
  value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string; searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = options.find((o) => o.value === value);
  const filtered = searchable && search
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={(isOpen) => { setOpen(isOpen); if (!isOpen) setSearch(""); }}>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex h-10 w-full items-center justify-between rounded-xl border border-border/60 bg-background px-3 text-sm transition-all hover:border-sidebar-foreground/30 focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 outline-none focus-visible:ring-2 focus-visible:ring-action/20 focus-visible:ring-offset-0">
          <span className={selected ? "text-sidebar-foreground truncate" : "text-sidebar-foreground/40 truncate"}>{selected?.label ?? placeholder}</span>
          <ChevronDown className={`h-3.5 w-3.5 shrink-0 ml-2 text-sidebar-foreground/40 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="start" sideOffset={4} avoidCollisions className="w-(--radix-dropdown-menu-trigger-width) rounded-xl border-border/60 bg-card p-0 shadow-lg overflow-hidden">
        {searchable && options.length > 5 && (
          <div className="p-1.5 border-b border-border/60">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
              <input type="text" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="h-8 w-full rounded-lg border border-border/60 bg-background pl-8 pr-3 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:border-action/50 focus:ring-1 focus:ring-action/20 focus:ring-offset-0 transition-all" autoFocus />
            </div>
          </div>
        )}
        <div className="max-h-48 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <div className="px-2.5 py-6 text-center"><p className="text-sm text-sidebar-foreground/40">No results found</p></div>
          ) : filtered.map((opt) => (
            <DropdownMenuItem key={opt.value} onClick={() => { onChange(opt.value); setOpen(false); setSearch(""); }}
              className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${value === opt.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"}`}>
              <span className="truncate">{opt.label}</span>
              {value === opt.value && <Check className="h-3.5 w-3.5 shrink-0 ml-2 text-action" />}
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const businessTypes = [
  { value: "RESTAURANT", label: "Restaurant" }, { value: "CAFE", label: "Cafe" },
  { value: "BAKERY", label: "Bakery" },         { value: "FOOD_TRUCK", label: "Food Truck" },
  { value: "CLOUD_KITCHEN", label: "Cloud Kitchen" }, { value: "BAR", label: "Bar" },
];
const countries   = [{ value: "NG", label: "Nigeria" }, { value: "GH", label: "Ghana" }, { value: "KE", label: "Kenya" }, { value: "ZA", label: "South Africa" }, { value: "US", label: "United States" }, { value: "GB", label: "United Kingdom" }];
const currencies  = [{ value: "NGN", label: "₦ Nigerian Naira" }, { value: "USD", label: "$ US Dollar" }, { value: "GBP", label: "£ British Pound" }, { value: "GHS", label: "₵ Ghanaian Cedi" }, { value: "KES", label: "KSh Kenyan Shilling" }];
const timezones   = [{ value: "Africa/Lagos", label: "Africa/Lagos (WAT)" }, { value: "Africa/Accra", label: "Africa/Accra (GMT)" }, { value: "Africa/Nairobi", label: "Africa/Nairobi (EAT)" }, { value: "Europe/London", label: "Europe/London (GMT)" }, { value: "America/New_York", label: "America/New York (EST)" }];
const locales     = [{ value: "en", label: "English" }, { value: "fr", label: "French" }, { value: "yo", label: "Yoruba" }, { value: "ha", label: "Hausa" }, { value: "ig", label: "Igbo" }];
const plans       = [{ value: "starter", label: "Starter" }, { value: "growth", label: "Growth" }, { value: "enterprise", label: "Enterprise" }];
const statuses    = [{ value: "PENDING_SETUP", label: "Pending Setup" }, { value: "ACTIVE", label: "Active" }, { value: "TRIAL", label: "Trial" }];

export default function NewTenantPage() {
  const router = useRouter();
  const { mutateAsync: createTenant, isPending } = useCreateTenant();

  // Controlled text fields
  const [name,          setName]          = useState("");
  const [slug,          setSlug]          = useState("");
  const [ownerEmail,    setOwnerEmail]    = useState("");
  const [description,   setDescription]   = useState("");
  const [email,         setEmail]         = useState("");
  const [phone,         setPhone]         = useState("");
  const [website,       setWebsite]       = useState("");
  const [taxId,         setTaxId]         = useState("");
  const [street,        setStreet]        = useState("");
  const [city,          setCity]          = useState("");
  const [state,         setState]         = useState("");
  const [postalCode,    setPostalCode]    = useState("");
  const [latitude,      setLatitude]      = useState("");
  const [longitude,     setLongitude]     = useState("");
  const [deliveryRadius,setDeliveryRadius]= useState("");
  const [deliveryFee,   setDeliveryFee]   = useState("");
  const [minOrder,      setMinOrder]      = useState("");
  const [prepTime,      setPrepTime]      = useState("");

  // Selects
  const [businessType,  setBusinessType]  = useState("RESTAURANT");
  const [country,       setCountry]       = useState("NG");
  const [currency,      setCurrency]      = useState("NGN");
  const [timezone,      setTimezone]      = useState("Africa/Lagos");
  const [locale,        setLocale]        = useState("en");
  const [plan,          setPlan]          = useState("starter");
  const [tenantStatus,  setTenantStatus]  = useState("PENDING_SETUP");

  // Toggles
  const [enableDineIn,   setEnableDineIn]   = useState(true);
  const [enableTakeaway, setEnableTakeaway] = useState(true);
  const [enableDelivery, setEnableDelivery] = useState(false);
  const [enablePickup,   setEnablePickup]   = useState(true);

  // Auto-slug from name
  const handleNameChange = (v: string) => {
    setName(v);
    setSlug(v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  };

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim())       e.name       = "Restaurant name is required";
    if (!slug.trim())       e.slug       = "Slug is required";
    if (!ownerEmail.trim()) e.ownerEmail = "Owner email is required";
    if (!city.trim())       e.city       = "City is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      const result = await createTenant({
        name, slug, ownerEmail, description: description || undefined,
        businessType, email: email || undefined, phone: phone || undefined,
        website: website || undefined, taxId: taxId || undefined,
        street: street || undefined, city, state: state || undefined,
        country, postalCode: postalCode || undefined,
        latitude:  latitude  ? parseFloat(latitude)  : undefined,
        longitude: longitude ? parseFloat(longitude) : undefined,
        timezone, currency, locale,
        enableDineIn, enableTakeaway, enableDelivery, enablePickup,
        deliveryRadius: deliveryRadius ? parseFloat(deliveryRadius) : undefined,
        deliveryFee:    deliveryFee    ? parseFloat(deliveryFee)    : undefined,
        minOrderAmount: minOrder       ? parseFloat(minOrder)       : undefined,
        avgPrepMinutes: prepTime       ? parseInt(prepTime)         : undefined,
        status: tenantStatus,
      });
      router.push(`/dashboard/tenants/${result.tenant.id}`);
    } catch { /* toast is handled by mutation */ }
  };

  const errClass = "border-critical/50 focus:border-critical/70 focus:ring-critical/20";

  return (
    <div className="space-y-6 page-enter max-w-6xl">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <Building2 className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Add New Tenant</h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">Create a new restaurant tenant on the Mikrochop platform.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main */}
        <div className="xl:col-span-8 space-y-6">
          {/* Basic info */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Basic Information</h2>
              <p className="text-xs text-sidebar-foreground/40 mt-0.5">Restaurant name, type, and contact details.</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Restaurant Name *</Label>
                  <input value={name} onChange={(e) => handleNameChange(e.target.value)} type="text" placeholder="e.g. Mama Put Express" className={`${inputClass} ${errors.name ? errClass : ""}`} />
                  {errors.name && <p className="text-[11px] text-critical">{errors.name}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Business Type</Label>
                  <FormSelect value={businessType} onChange={setBusinessType} options={businessTypes} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Store Slug *</Label>
                  <div className="flex items-center">
                    <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} type="text" placeholder="store-name"
                      className={`h-10 flex-1 min-w-0 rounded-l-xl border border-r-0 px-3 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none ring-0 focus:ring-2 focus:ring-offset-0 transition-all bg-background ${errors.slug ? "border-critical/50 focus:border-critical/70 focus:ring-critical/20" : "border-border/60 focus:border-action/50 focus:ring-action/20"}`} />
                    <div className="flex h-10 items-center rounded-r-xl border border-border/60 bg-sidebar-accent/30 px-2 text-[11px] text-sidebar-foreground/40 whitespace-nowrap shrink-0">.mikrochop.com</div>
                  </div>
                  {errors.slug && <p className="text-[11px] text-critical">{errors.slug}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Owner Email *</Label>
                <input value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} type="email" placeholder="owner@restaurant.com" className={`${inputClass} ${errors.ownerEmail ? errClass : ""}`} />
                {errors.ownerEmail && <p className="text-[11px] text-critical">{errors.ownerEmail}</p>}
                <p className="text-[11px] text-sidebar-foreground/40">Existing user will be set as owner; a new account is created if not found.</p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Description</Label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description of the restaurant..." rows={3} className={textareaClass} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Business Email</Label>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="contact@restaurant.com" className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Phone</Label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="+234..." className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Website</Label>
                  <input value={website} onChange={(e) => setWebsite(e.target.value)} type="url" placeholder="https://..." className={inputClass} />
                </div>
              </div>
              <div className="space-y-1.5 sm:max-w-xs">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Tax ID</Label>
                <input value={taxId} onChange={(e) => setTaxId(e.target.value)} type="text" placeholder="Tax identification number" className={inputClass} />
              </div>
            </div>
          </section>

          {/* Location */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Location</h2>
              <p className="text-xs text-sidebar-foreground/40 mt-0.5">Physical address and coordinates.</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Street Address</Label>
                <input value={street} onChange={(e) => setStreet(e.target.value)} type="text" placeholder="123 Main Street" className={inputClass} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">City *</Label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} type="text" placeholder="Lagos" className={`${inputClass} ${errors.city ? errClass : ""}`} />
                  {errors.city && <p className="text-[11px] text-critical">{errors.city}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">State</Label>
                  <input value={state} onChange={(e) => setState(e.target.value)} type="text" placeholder="Lagos" className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Country</Label>
                  <FormSelect value={country} onChange={setCountry} options={countries} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Postal Code</Label>
                  <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} type="text" placeholder="100001" className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Latitude</Label>
                  <input value={latitude} onChange={(e) => setLatitude(e.target.value)} type="number" step="any" placeholder="6.5244" className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Longitude</Label>
                  <input value={longitude} onChange={(e) => setLongitude(e.target.value)} type="number" step="any" placeholder="3.3792" className={inputClass} />
                </div>
              </div>
            </div>
          </section>

          {/* Order types */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Order Types & Delivery</h2>
              <p className="text-xs text-sidebar-foreground/40 mt-0.5">Configure supported order types.</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Dine In",  value: enableDineIn,   setter: setEnableDineIn },
                  { label: "Takeaway", value: enableTakeaway, setter: setEnableTakeaway },
                  { label: "Delivery", value: enableDelivery, setter: setEnableDelivery },
                  { label: "Pickup",   value: enablePickup,   setter: setEnablePickup },
                ].map((t) => (
                  <button key={t.label} type="button" onClick={() => t.setter(!t.value)}
                    className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-all cursor-pointer ${t.value ? "border-action bg-action/5 text-action" : "border-border/60 bg-background text-sidebar-foreground/40 hover:border-sidebar-foreground/30"}`}>
                    <div className={`h-2.5 w-2.5 rounded-full transition-colors ${t.value ? "bg-action" : "bg-sidebar-foreground/20"}`} />
                    <span className="text-xs font-medium">{t.label}</span>
                  </button>
                ))}
              </div>
              {enableDelivery && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Delivery Radius (km)</Label>
                    <input value={deliveryRadius} onChange={(e) => setDeliveryRadius(e.target.value)} type="number" placeholder="10" className={inputClass} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Delivery Fee</Label>
                    <input value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} type="number" step="0.01" placeholder="500.00" className={inputClass} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Min Order Amount</Label>
                    <input value={minOrder} onChange={(e) => setMinOrder(e.target.value)} type="number" step="0.01" placeholder="1000.00" className={inputClass} />
                  </div>
                </div>
              )}
              <div className="space-y-1.5 sm:max-w-xs">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Estimated Prep Time (minutes)</Label>
                <input value={prepTime} onChange={(e) => setPrepTime(e.target.value)} type="number" placeholder="30" className={inputClass} />
              </div>
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="xl:col-span-4 space-y-6">
          {/* Branding */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Branding</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Logo</Label>
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-dashed border-border/60 bg-sidebar-accent/20 cursor-pointer hover:border-action/40 transition-colors">
                  <Upload className="h-4.5 w-4.5 text-sidebar-foreground/30" />
                </div>
                <p className="text-[11px] text-sidebar-foreground/40">256×256px, PNG or SVG</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Cover Image</Label>
                <div className="flex h-24 w-full items-center justify-center rounded-xl border-2 border-dashed border-border/60 bg-sidebar-accent/20 cursor-pointer hover:border-action/40 transition-colors">
                  <div className="flex flex-col items-center gap-1 text-sidebar-foreground/30">
                    <Upload className="h-4.5 w-4.5" />
                    <span className="text-[11px]">Upload cover</span>
                  </div>
                </div>
                <p className="text-[11px] text-sidebar-foreground/40">1200×400px recommended</p>
              </div>
            </div>
          </section>

          {/* Config */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Configuration</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Currency</Label>
                <FormSelect value={currency} onChange={setCurrency} options={currencies} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Timezone</Label>
                <FormSelect value={timezone} onChange={setTimezone} options={timezones} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Locale</Label>
                <FormSelect value={locale} onChange={setLocale} options={locales} />
              </div>
            </div>
          </section>

          {/* Subscription */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Subscription</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Plan</Label>
                <FormSelect value={plan} onChange={setPlan} options={plans} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Initial Status</Label>
                <FormSelect value={tenantStatus} onChange={setTenantStatus} options={statuses} />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Footer */}
      <Separator className="bg-border/60" />
      <div className="flex items-center justify-end gap-3 pb-6">
        <Button variant="outline" onClick={() => router.push("/dashboard/tenants")} disabled={isPending} className="rounded-xl border-border/60 h-10 px-5">
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isPending} className="rounded-xl bg-action text-action-foreground hover:bg-action/90 shadow-md shadow-action/20 h-10 px-6 gap-2">
          {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {isPending ? "Creating…" : "Create Tenant"}
        </Button>
      </div>
    </div>
  );
}
