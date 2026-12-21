"use client";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, UserPlus, ChevronDown, Check, Search, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useCreateUser, useTenants } from "@/lib/hooks/use-platform";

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
            <div className="px-2.5 py-6 text-center"><p className="text-sm text-sidebar-foreground/40">No results</p></div>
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

const countries     = [{ value: "NG", label: "Nigeria" }, { value: "GH", label: "Ghana" }, { value: "KE", label: "Kenya" }, { value: "ZA", label: "South Africa" }, { value: "US", label: "United States" }, { value: "GB", label: "United Kingdom" }];
const platformRoles = [{ value: "USER", label: "User" }, { value: "ADMIN", label: "Admin" }];
const tenantRoles   = [{ value: "OWNER", label: "Owner" }, { value: "ADMIN", label: "Admin" }, { value: "MANAGER", label: "Manager" }, { value: "STAFF", label: "Staff" }];
const authProviders = [{ value: "LOCAL", label: "Email & Password" }, { value: "GOOGLE", label: "Google" }];
const userStatuses  = [{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }];

export default function NewUserPage() {
  const router = useRouter();
  const { mutateAsync: createUser, isPending } = useCreateUser();
  const { data: tenantsData } = useTenants({ limit: 200 });

  const tenantOptions = useMemo(() => [
    { value: "", label: "No tenant (platform user)" },
    ...(tenantsData?.data ?? []).map((t: any) => ({ value: t.id, label: t.name })),
  ], [tenantsData]);

  // Text fields
  const [firstName,      setFirstName]      = useState("");
  const [lastName,       setLastName]       = useState("");
  const [email,          setEmail]          = useState("");
  const [phone,          setPhone]          = useState("");
  const [username,       setUsername]       = useState("");
  const [street,         setStreet]         = useState("");
  const [city,           setCity]           = useState("");
  const [state,          setState]          = useState("");
  const [postalCode,     setPostalCode]     = useState("");
  const [position,       setPosition]       = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");

  // Selects
  const [country,       setCountry]       = useState("NG");
  const [platformRole,  setPlatformRole]  = useState("USER");
  const [tenantId,      setTenantId]      = useState("");
  const [tenantRole,    setTenantRole]    = useState("STAFF");
  const [authProvider,  setAuthProvider]  = useState("LOCAL");
  const [userStatus,    setUserStatus]    = useState("ACTIVE");

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = "First name is required";
    if (!email.trim() && !phone.trim()) e.email = "Email or phone is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      const result = await createUser({
        firstName, lastName: lastName || undefined,
        email: email || undefined, phone: phone || undefined,
        username: username || undefined,
        role: platformRole, status: userStatus,
        street: street || undefined, city: city || undefined,
        state: state || undefined, country,
        postalCode: postalCode || undefined,
        tenantId:   tenantId   || undefined,
        tenantRole: tenantId   ? tenantRole : undefined,
        position:   tenantId && position ? position : undefined,
        welcomeMessage: welcomeMessage || undefined,
      });
      router.push(`/dashboard/users/${result.user.id}`);
    } catch { /* toast handled by mutation */ }
  };

  const errClass = "border-critical/50 focus:border-critical/70 focus:ring-critical/20";

  return (
    <div className="space-y-6 page-enter max-w-6xl">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/users")} className="h-9 w-9 rounded-xl text-sidebar-foreground/50 hover:text-sidebar-foreground shrink-0 mt-0.5">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-action/10">
              <UserPlus className="h-4.5 w-4.5 text-action" />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Add New User</h1>
          </div>
          <p className="text-sm text-sidebar-foreground/60">Invite a new user to the Mikrochop platform.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main */}
        <div className="xl:col-span-8 space-y-6">
          {/* Personal info */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Personal Information</h2>
              <p className="text-xs text-sidebar-foreground/40 mt-0.5">Basic details about the user.</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">First Name *</Label>
                  <input value={firstName} onChange={(e) => setFirstName(e.target.value)} type="text" placeholder="First name" className={`${inputClass} ${errors.firstName ? errClass : ""}`} />
                  {errors.firstName && <p className="text-[11px] text-critical">{errors.firstName}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Last Name</Label>
                  <input value={lastName} onChange={(e) => setLastName(e.target.value)} type="text" placeholder="Last name" className={inputClass} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Email Address *</Label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="email@example.com" className={`${inputClass} ${errors.email ? errClass : ""}`} />
                {errors.email && <p className="text-[11px] text-critical">{errors.email}</p>}
                <p className="text-[11px] text-sidebar-foreground/40">An invitation email will be sent to this address.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Username</Label>
                  <input value={username} onChange={(e) => setUsername(e.target.value)} type="text" placeholder="username" className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">Phone Number</Label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="+234..." className={inputClass} />
                </div>
              </div>
            </div>
          </section>

          {/* Address */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Address</h2>
              <p className="text-xs text-sidebar-foreground/40 mt-0.5">Optional — can be added later by the user.</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Street Address</Label>
                <input value={street} onChange={(e) => setStreet(e.target.value)} type="text" placeholder="123 Main Street" className={inputClass} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-sidebar-foreground/70">City</Label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} type="text" placeholder="Lagos" className={inputClass} />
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
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="xl:col-span-4 space-y-6">
          {/* Role */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Role & Assignment</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Platform Role</Label>
                <FormSelect value={platformRole} onChange={setPlatformRole} options={platformRoles} />
                <p className="text-[11px] text-sidebar-foreground/40">Most users should be &quot;User&quot;.</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Assign to Tenant</Label>
                <FormSelect value={tenantId} onChange={setTenantId} options={tenantOptions} placeholder="Select a tenant" />
                <p className="text-[11px] text-sidebar-foreground/40">Leave empty for platform-level users.</p>
              </div>
              {tenantId && (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Tenant Role</Label>
                    <FormSelect value={tenantRole} onChange={setTenantRole} options={tenantRoles} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-sidebar-foreground/70">Position</Label>
                    <input value={position} onChange={(e) => setPosition(e.target.value)} type="text" placeholder="e.g. Head Chef, Cashier" className={inputClass} />
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Auth */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Authentication</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Auth Provider</Label>
                <FormSelect value={authProvider} onChange={setAuthProvider} options={authProviders} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Initial Status</Label>
                <FormSelect value={userStatus} onChange={setUserStatus} options={userStatuses} />
              </div>
            </div>
          </section>

          {/* Invitation */}
          <section className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/60">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Invitation</h2>
            </div>
            <div className="p-5 space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-sidebar-foreground/70">Welcome Message</Label>
                <textarea value={welcomeMessage} onChange={(e) => setWelcomeMessage(e.target.value)} placeholder="Add a personal message to the invite email..." rows={4} className={textareaClass} />
              </div>
              <p className="text-[11px] text-sidebar-foreground/40">The user will receive an email with a link to set up their account.</p>
            </div>
          </section>
        </div>
      </div>

      {/* Footer */}
      <Separator className="bg-border/60" />
      <div className="flex items-center justify-end gap-3 pb-6">
        <Button variant="outline" onClick={() => router.push("/dashboard/users")} disabled={isPending} className="rounded-xl border-border/60 h-10 px-5">
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isPending} className="rounded-xl bg-action text-action-foreground hover:bg-action/90 shadow-md shadow-action/20 h-10 px-6 gap-2">
          {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {isPending ? "Creating…" : "Create User"}
        </Button>
      </div>
    </div>
  );
}
