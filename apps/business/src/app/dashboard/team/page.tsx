// app/dashboard/team/page.tsx
"use client";

/**
 * Team — staff and member roster.
 *
 * Card grid grouped by role (Owners / Managers / Front of house / Kitchen).
 * Pending invites surface in their own section at the top so the owner sees
 * them immediately. Invite-by-email opens an inline modal.
 *
 * Each member card shows name, role, position, status, and contact.
 */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Mail,
  ChevronRight,
  Loader2,
  Send,
  ChevronDown,
  UserCog,
  UserPlus,
  User,
  Phone,
  KeyRound,
  Copy,
  Check,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useMembers,
  useMemberInvites,
  useInviteMember,
  useCreateMember,
  useRevokeMemberInvite,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";
import { RequirePermission } from "../_components/require-permission";
import { usePermission } from "@/lib/stores/auth-store";

type Role = "OWNER" | "ADMIN" | "MANAGER" | "CASHIER" | "KITCHEN" | "STAFF";

interface Member {
  id?: string;
  user?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    avatar?: string;
  } | null;
  role?: Role | string;
  position?: string | null;
  status?: "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED" | string;
  hourlyRate?: number | null;
  createdAt?: string | null;
}

interface Invite {
  id?: string;
  email?: string;
  role?: Role | string;
  position?: string | null;
  status?: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED" | string;
  createdAt?: string | null;
  expiresAt?: string | null;
}

const ROLE_LABEL: Record<Role, string> = {
  OWNER:   "Owner",
  ADMIN:   "Admin",
  MANAGER: "Manager",
  CASHIER: "Cashier",
  KITCHEN: "Kitchen",
  STAFF:   "Staff",
};

const STATUS_META: Record<
  string,
  { label: string; dotCls: string }
> = {
  ACTIVE:     { label: "Active",     dotCls: "bg-growth"          },
  INACTIVE:   { label: "Inactive",   dotCls: "bg-text-disabled"   },
  ON_LEAVE:   { label: "On leave",   dotCls: "bg-text-secondary"  },
  TERMINATED: { label: "Terminated", dotCls: "bg-critical"        },
};

// Logical groups for the listing
const ROLE_GROUPS: { key: string; label: string; roles: Role[] }[] = [
  { key: "leadership",  label: "Leadership",       roles: ["OWNER", "ADMIN", "MANAGER"] },
  { key: "front",       label: "Front of house",   roles: ["CASHIER", "STAFF"] },
  { key: "kitchen",     label: "Kitchen",          roles: ["KITCHEN"] },
];

export default function TeamPage() {
  const router         = useRouter();
  const membersQ       = useMembers();
  const invitesQ       = useMemberInvites();
  const inviteMember   = useInviteMember();
  const createMember   = useCreateMember();
  const revokeInvite   = useRevokeMemberInvite();
  const canInvite      = usePermission('team.invite');

  const members = asArray<Member>(membersQ.data);
  const invites = asArray<Invite>(invitesQ.data).filter(
    (i) => i.status === "PENDING",
  );

  const [search,     setSearch]     = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [addOpen,    setAddOpen]    = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== "all" && m.role !== roleFilter) return false;
      if (!q) return true;
      const name = `${m.user?.firstName ?? ""} ${m.user?.lastName ?? ""}`.trim();
      return [name, m.user?.email ?? "", m.position ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [members, roleFilter, search]);

  // Group by ROLE_GROUPS
  const grouped = useMemo(() => {
    return ROLE_GROUPS.map((g) => ({
      ...g,
      items: filtered.filter((m) => g.roles.includes(m.role as Role)),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  const activeCount = members.filter((m) => m.status === "ACTIVE").length;

  return (
    <RequirePermission permission="team.view">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Everyone with access to your store dashboard. Create a teammate's login
          directly, or send an email invite — each gets a role with the right
          permissions.
        </p>
        {canInvite && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
          >
            <UserPlus size={14} strokeWidth={2.5} />
            Add teammate
          </button>
        )}
      </header>

      {/* Tally ribbon */}
      {members.length > 0 && (
        <div className="rounded-xl border border-border-subtle bg-card mb-5 px-4 py-3 flex items-center gap-5 flex-wrap text-[12px]">
          <Stat label="Members" value={String(members.length)} sub={`${activeCount} active`} />
          <span className="h-8 w-px bg-border-subtle" />
          <Stat label="Pending invites" value={String(invites.length)} />
        </div>
      )}

      {/* Pending invites section */}
      {invites.length > 0 && (
        <section className="mb-7">
          <header className="flex items-baseline gap-3 mb-3">
            <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.22em] text-text-primary">
              Pending invites
            </h2>
            <span className="text-[10.5px] font-bold tabular-nums text-text-disabled">
              {invites.length}
            </span>
            <span className="flex-1 h-px bg-border-subtle" />
          </header>
          <div className="overflow-hidden rounded-xl border border-border-subtle">
            {invites.map((inv, i) => (
              <div
                key={inv.id ?? i}
                className={cn(
                  "flex items-center gap-3 px-4 py-3",
                  i < invites.length - 1 && "border-b border-border-subtle",
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sunken border border-border-subtle text-text-tertiary shrink-0">
                  <Mail size={13} strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-text-primary truncate">
                    {inv.email}
                  </p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5">
                    {ROLE_LABEL[inv.role as Role] ?? inv.role}
                    {inv.position && (
                      <span className="text-text-disabled"> · {inv.position}</span>
                    )}
                    {inv.expiresAt && (
                      <>
                        <span className="text-border-default"> · </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={9} className="text-text-disabled" />
                          Expires {formatRelativeFuture(inv.expiresAt)}
                        </span>
                      </>
                    )}
                  </p>
                </div>
                {canInvite && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!inv.id) return;
                      if (!confirm(`Revoke invite to ${inv.email}?`)) return;
                      revokeInvite.mutate({ inviteId: inv.id });
                    }}
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-text-tertiary hover:text-critical transition-colors shrink-0"
                  >
                    <X size={11} strokeWidth={2.25} />
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Toolbar */}
      {members.length > 0 && (
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <div className="relative flex-1 min-w-50">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teammates, positions, emails…"
              className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <RoleFilter value={roleFilter} onChange={setRoleFilter} />
        </div>
      )}

      {membersQ.isLoading ? (
        <GridSkeleton />
      ) : members.length === 0 ? (
        <EmptyState onAdd={() => setAddOpen(true)} />
      ) : grouped.length === 0 ? (
        <NoMatches onClear={() => { setSearch(""); setRoleFilter("all"); }} />
      ) : (
        <div className="space-y-10">
          {grouped.map((group) => (
            <section key={group.key}>
              <header className="flex items-baseline gap-3 mb-4">
                <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.22em] text-text-primary">
                  {group.label}
                </h2>
                <span className="text-[10.5px] font-bold tabular-nums text-text-disabled">
                  {group.items.length}
                </span>
                <span className="flex-1 h-px bg-border-subtle" />
              </header>
              <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((m) => (
                  <MemberCard
                    key={m.id}
                    member={m}
                    onClick={() => m.id && router.push(`/dashboard/team/${m.id}`)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {addOpen && (
        <AddTeammateModal
          isInviting={inviteMember.isPending}
          isCreating={createMember.isPending}
          onCancel={() => setAddOpen(false)}
          onInvite={(data) =>
            inviteMember.mutate(data as any, {
              onSuccess: () => setAddOpen(false),
            })
          }
          onCreate={(data, onResult) =>
            createMember.mutate(data as any, {
              onSuccess: (res: any) => onResult(res?.account ?? null),
            })
          }
        />
      )}
    </div>
    </RequirePermission>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────

function MemberCard({
  member,
  onClick,
}: {
  member:  Member;
  onClick: () => void;
}) {
  const m = member;
  const u = m.user ?? {};
  const fullName = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || "Pending user";
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "?";

  const status = (m.status ?? "ACTIVE") as keyof typeof STATUS_META;
  const sMeta = STATUS_META[status] ?? STATUS_META.ACTIVE;

  return (
    <article
      onClick={onClick}
      className="group relative rounded-xl border border-border-subtle bg-card p-4 cursor-pointer transition-colors hover:bg-hover hover:border-text-primary/15"
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full overflow-hidden bg-sunken border border-border-subtle">
          {u.avatar ? (
            <img src={u.avatar} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-[12px] font-bold text-text-secondary">{initials}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-text-primary truncate">
            {fullName}
          </p>
          <p className="text-[11px] text-text-tertiary truncate mt-0.5">
            {ROLE_LABEL[m.role as Role] ?? m.role}
            {m.position && (
              <span className="text-text-disabled"> · {m.position}</span>
            )}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-border-subtle bg-card px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-text-secondary shrink-0",
            status !== "ACTIVE" && "opacity-80",
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", sMeta.dotCls)} />
          {sMeta.label}
        </span>
      </div>

      <div className="space-y-1.5 text-[11.5px] min-h-8">
        {u.email && (
          <ContactLine icon={Mail} value={u.email} />
        )}
        {u.phone && (
          <ContactLine icon={Clock} value={u.phone} />
        )}
        {!u.email && !u.phone && (
          <p className="text-[11px] text-text-disabled italic">
            No contact details on file.
          </p>
        )}
      </div>

      {m.hourlyRate != null && Number(m.hourlyRate) > 0 && (
        <p className="mt-3 pt-3 border-t border-border-subtle text-[10.5px] text-text-disabled">
          Hourly rate{" "}
          <span className="font-semibold text-text-secondary tabular-nums">
            ₦{Number(m.hourlyRate).toLocaleString()}
          </span>
        </p>
      )}

      <ChevronRight
        size={12}
        className="absolute right-3 bottom-3 text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity"
      />
    </article>
  );
}

function ContactLine({
  icon: Icon, value,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  value: string;
}) {
  return (
    <div className="flex items-center gap-1.5 text-text-secondary">
      <Icon size={10} strokeWidth={2} className="text-text-disabled shrink-0" />
      <span className="truncate">{value}</span>
    </div>
  );
}

// ─── Role filter ────────────────────────────────────────────────────────

function RoleFilter({
  value,
  onChange,
}: {
  value:    Role | "all";
  onChange: (v: Role | "all") => void;
}) {
  const [open, setOpen] = useState(false);
  const roles: Role[] = ["OWNER", "ADMIN", "MANAGER", "CASHIER", "KITCHEN", "STAFF"];

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12px] font-semibold transition-colors",
          value !== "all"
            ? "border-text-primary/30 text-text-primary"
            : "border-border-subtle text-text-secondary hover:text-text-primary hover:bg-hover",
        )}
      >
        <UserCog size={12} className="text-text-tertiary" />
        <span className="truncate max-w-32">
          {value === "all" ? "All roles" : ROLE_LABEL[value]}
        </span>
        <ChevronDown size={11} className="text-text-tertiary" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-2 min-w-44 rounded-xl border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
            <button
              type="button"
              onClick={() => {
                onChange("all");
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors",
                value === "all"
                  ? "bg-sunken text-text-primary font-semibold"
                  : "text-text-secondary hover:bg-hover hover:text-text-primary",
              )}
            >
              All roles
            </button>
            <div className="my-1 h-px bg-border-subtle" />
            {roles.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  onChange(r);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors",
                  value === r
                    ? "bg-sunken text-text-primary font-semibold"
                    : "text-text-secondary hover:bg-hover hover:text-text-primary",
                )}
              >
                {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Add teammate modal ──────────────────────────────────────────────────

const ROLES: { value: Role; label: string; description: string }[] = [
  { value: "STAFF",   label: "Staff",   description: "General access. Can view but not edit settings." },
  { value: "CASHIER", label: "Cashier", description: "Takes orders, handles payments." },
  { value: "KITCHEN", label: "Kitchen", description: "Sees orders to prepare, marks them ready." },
  { value: "MANAGER", label: "Manager", description: "Full operational access. Edits menu, staff, inventory." },
  { value: "ADMIN",   label: "Admin",   description: "All manager rights + billing and account settings." },
];

type CreatedAccount = { created: boolean; email: string; tempPassword?: string };

function AddTeammateModal({
  isInviting,
  isCreating,
  onCancel,
  onInvite,
  onCreate,
}: {
  isInviting: boolean;
  isCreating: boolean;
  onCancel:   () => void;
  onInvite:   (data: { email: string; role: Role; position?: string }) => void;
  onCreate:   (
    data: { firstName: string; lastName?: string; email: string; phone?: string; role: Role; position?: string; password?: string },
    onResult: (account: CreatedAccount | null) => void,
  ) => void;
}) {
  const [mode, setMode] = useState<"create" | "invite">("create");

  // Shared
  const [email, setEmail]       = useState("");
  const [role, setRole]         = useState<Role>("STAFF");
  const [position, setPosition] = useState("");
  // Create-only
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName]   = useState("");
  const [phone, setPhone]         = useState("");
  const [setPw, setSetPw]         = useState(false);
  const [password, setPassword]   = useState("");

  // Post-create credentials panel
  const [result, setResult] = useState<CreatedAccount | null>(null);

  const emailValid = /\S+@\S+\.\S+/.test(email.trim());
  const canInvite  = emailValid;
  const canCreate  =
    emailValid && firstName.trim().length > 0 && (!setPw || password.length >= 8);
  const isSaving   = isInviting || isCreating;

  function submit() {
    if (mode === "invite") {
      if (!canInvite) return;
      onInvite({
        email: email.trim(),
        role,
        ...(position.trim() ? { position: position.trim() } : {}),
      });
      return;
    }
    if (!canCreate) return;
    onCreate(
      {
        firstName: firstName.trim(),
        ...(lastName.trim() ? { lastName: lastName.trim() } : {}),
        email: email.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        role,
        ...(position.trim() ? { position: position.trim() } : {}),
        ...(setPw && password ? { password } : {}),
      },
      (account) => setResult(account),
    );
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div
        role="dialog"
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg max-h-[90vh] overflow-y-auto thin-scrollbar rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl"
      >
        {result ? (
          <CredentialsPanel account={result} onDone={onCancel} />
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
                  Add a teammate
                </h3>
                <p className="text-[12px] text-text-tertiary mt-1">
                  {mode === "create"
                    ? "Create their login now — they can sign in straight away."
                    : "Send an email link so they set their own password."}
                </p>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary hover:bg-hover transition-colors"
              >
                <X size={14} />
              </button>
            </div>

            {/* Mode toggle */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border-subtle bg-sunken p-1 mb-5">
              <ModeTab
                active={mode === "create"}
                icon={UserPlus}
                label="Create account"
                onClick={() => setMode("create")}
              />
              <ModeTab
                active={mode === "invite"}
                icon={Send}
                label="Email invite"
                onClick={() => setMode("invite")}
              />
            </div>

            {mode === "create" && (
              <div className="grid grid-cols-2 gap-3 mb-4">
                <ModalField label="First name" required>
                  <IconField icon={User}>
                    <input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Amaka"
                      autoFocus
                      className={fieldCls}
                    />
                  </IconField>
                </ModalField>
                <ModalField label="Last name">
                  <input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Obi"
                    className={cn(fieldCls, "pl-3.5")}
                  />
                </ModalField>
              </div>
            )}

            <ModalField label="Email" required className="mb-4">
              <IconField icon={Mail}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teammate@email.com"
                  autoFocus={mode === "invite"}
                  className={fieldCls}
                />
              </IconField>
            </ModalField>

            {mode === "create" && (
              <ModalField label="Phone" className="mb-4">
                <IconField icon={Phone}>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234…"
                    className={fieldCls}
                  />
                </IconField>
              </ModalField>
            )}

            <p className="text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-2.5">
              Role
            </p>
            <div className="space-y-1.5 mb-4">
              {ROLES.map((r) => {
                const active = role === r.value;
                return (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setRole(r.value)}
                    className={cn(
                      "flex items-start gap-2.5 w-full rounded-xl border bg-card px-3 py-2.5 text-left transition-colors",
                      active ? "border-text-primary/30" : "border-border-subtle hover:bg-hover",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 mt-0.5 items-center justify-center rounded-full border-2 shrink-0 transition-colors",
                        active ? "border-text-primary" : "border-border-default",
                      )}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-text-primary">{r.label}</p>
                      <p className="text-[10.5px] text-text-tertiary mt-0.5 leading-snug">
                        {r.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <ModalField label="Position" optional className="mb-4">
              <input
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="e.g. Head chef, Floor lead"
                maxLength={100}
                className={cn(fieldCls, "pl-3.5")}
              />
            </ModalField>

            {mode === "create" && (
              <div className="rounded-xl border border-border-subtle bg-card p-3 mb-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={setPw}
                    onChange={(e) => setSetPw(e.target.checked)}
                    className="h-3.5 w-3.5 accent-growth"
                  />
                  <span className="text-[12px] font-medium text-text-secondary">
                    Set a password myself
                  </span>
                </label>
                {setPw ? (
                  <div className="mt-2.5">
                    <IconField icon={KeyRound}>
                      <input
                        type="text"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className={fieldCls}
                      />
                    </IconField>
                    {password.length > 0 && password.length < 8 && (
                      <p className="text-[10.5px] text-critical mt-1">
                        Must be at least 8 characters.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[10.5px] text-text-disabled mt-1.5 leading-snug">
                    We'll generate a temporary password for you to share. They can
                    change it after signing in.
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={onCancel}
                disabled={isSaving}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={(mode === "invite" ? !canInvite : !canCreate) || isSaving}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground transition-colors",
                  (mode === "invite" ? canInvite : canCreate) && !isSaving
                    ? "hover:bg-growth/90"
                    : "opacity-50 cursor-not-allowed",
                )}
              >
                {isSaving ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : mode === "invite" ? (
                  <Send size={12} strokeWidth={2.5} />
                ) : (
                  <UserPlus size={12} strokeWidth={2.5} />
                )}
                {mode === "invite" ? "Send invite" : "Create account"}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// Result panel shown after a direct account creation.
function CredentialsPanel({
  account,
  onDone,
}: {
  account: CreatedAccount;
  onDone:  () => void;
}) {
  const [copied, setCopied] = useState(false);

  function copyAll() {
    const text = account.tempPassword
      ? `Email: ${account.email}\nTemporary password: ${account.tempPassword}`
      : account.email;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-growth/10 text-growth mb-4">
        <ShieldCheck size={20} strokeWidth={2} />
      </div>
      <h3 className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        Teammate added
      </h3>

      {account.tempPassword ? (
        <>
          <p className="text-[12px] text-text-tertiary mt-1.5 max-w-sm mx-auto leading-relaxed">
            Share these credentials securely. This temporary password{" "}
            <span className="font-semibold text-text-secondary">
              won't be shown again
            </span>{" "}
            — they can change it after signing in.
          </p>

          <div className="mt-5 rounded-xl border border-border-subtle bg-card text-left divide-y divide-border-subtle">
            <CredRow label="Email" value={account.email} />
            <CredRow label="Temporary password" value={account.tempPassword} mono />
          </div>

          <button
            type="button"
            onClick={copyAll}
            className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            {copied ? (
              <>
                <Check size={13} strokeWidth={2.5} className="text-growth" /> Copied
              </>
            ) : (
              <>
                <Copy size={13} /> Copy email &amp; password
              </>
            )}
          </button>
        </>
      ) : (
        <p className="text-[12px] text-text-tertiary mt-1.5 max-w-sm mx-auto leading-relaxed">
          <span className="font-semibold text-text-secondary">{account.email}</span>{" "}
          already had an account, so we added them to your team using their
          existing login — no new password was set.
        </p>
      )}

      <button
        type="button"
        onClick={onDone}
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-5 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
      >
        Done
      </button>
    </div>
  );
}

function CredRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
      <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-disabled shrink-0">
        {label}
      </span>
      <span
        className={cn(
          "text-[13px] text-text-primary truncate",
          mono ? "font-mono font-semibold tracking-tight" : "font-medium",
        )}
      >
        {value}
      </span>
    </div>
  );
}

// Small modal-local primitives
const fieldCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card pl-9 pr-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15";

function IconField({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <Icon
        size={12}
        strokeWidth={2}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
      />
      {children}
    </div>
  );
}

function ModalField({
  label,
  required,
  optional,
  className,
  children,
}: {
  label:     string;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children:  React.ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
        {label}
        {required && <span className="text-critical"> *</span>}
        {optional && (
          <span className="text-text-disabled normal-case font-normal"> (optional)</span>
        )}
      </span>
      {children}
    </label>
  );
}

function ModeTab({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active:  boolean;
  icon:    React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label:   string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
        active
          ? "bg-card text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
          : "text-text-tertiary hover:text-text-primary",
      )}
    >
      <Icon size={13} strokeWidth={2.25} />
      {label}
    </button>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
        {label}
      </p>
      <div className="flex items-baseline gap-1.5 mt-0.5">
        <p className="font-display text-[18px] font-extrabold leading-none tracking-tight tabular-nums text-text-primary">
          {value}
        </p>
        {sub && <p className="text-[10.5px] text-text-disabled">{sub}</p>}
      </div>
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <UserCog size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        You're flying solo
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        Add your team so they can take orders, manage the kitchen, and help
        run the store.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
      >
        <UserPlus size={13} strokeWidth={2.5} />
        Add a teammate
      </button>
    </div>
  );
}

function NoMatches({ onClear }: { onClear: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-10 text-center">
      <p className="text-[13px] font-semibold text-text-primary">No matches</p>
      <p className="text-[11.5px] text-text-tertiary mt-1">
        Try clearing your filters.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-3.5 text-[11.5px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
      >
        Clear
      </button>
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border-subtle bg-card p-4 space-y-3"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-sunken" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-2/3 rounded bg-sunken" />
              <div className="h-2.5 w-1/2 rounded bg-sunken" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="h-2.5 w-3/4 rounded bg-sunken" />
          </div>
        </div>
      ))}
    </div>
  );
}

function formatRelativeFuture(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const diff = d.getTime() - Date.now();
  const days = Math.floor(diff / 86_400_000);
  if (days < 0) return "expired";
  if (days < 1) return "today";
  if (days === 1) return "tomorrow";
  if (days < 7) return `in ${days} days`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
