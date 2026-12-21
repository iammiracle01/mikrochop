'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RegisterSchema, type RegisterInput } from '@mikrochop/shared';
import { z } from 'zod';
import { useIsAuthenticated, useAuthStatus, useAuthStore } from '@/lib/stores/auth-store';
import { tenantApi } from '@/lib/api/tenant-api';
import { authApi } from '@/lib/api/auth-api';
import {
  Loader2, Mail, Lock, User, CheckCircle2,
  Building2, ShieldCheck, Eye, EyeOff, AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

interface InvitePreview {
  id:        string;
  email:     string;
  role:      string;
  position:  string | null;
  status:    string;
  expiresAt: string;
  tenant: {
    id:           string;
    name:         string;
    businessType: string;
    logo:         string | null;
  };
}

const ROLE_LABEL: Record<string, string> = {
  OWNER:   'Owner',
  ADMIN:   'Admin',
  MANAGER: 'Manager',
  CASHIER: 'Cashier',
  KITCHEN: 'Kitchen Staff',
  STAFF:   'Staff',
};

// ─── Login schema (email only, no username on this flow) ──────────────────────

const LoginSchema = z.object({
  identifier: z.string().email('Enter a valid email'),
  password:   z.string().min(1, 'Password is required'),
});
type LoginValues = z.infer<typeof LoginSchema>;

// ─── Page ────────────────────────────────────────────────────────────────────

function InvitePageInner() {
  const router         = useRouter();
  const searchParams   = useSearchParams();
  const token          = searchParams.get('token') ?? '';

  const isAuthenticated = useIsAuthenticated();
  const authStatus      = useAuthStatus();

  const [invite,    setInvite]    = useState<InvitePreview | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState<string | null>(null);
  const [tab,       setTab]       = useState<'login' | 'register'>('login');
  const [accepting, setAccepting] = useState(false);
  const [accepted,  setAccepted]  = useState(false);

  // Load invite preview (public — no auth required)
  useEffect(() => {
    if (!token) {
      setError('No invite token found in this link.');
      setLoading(false);
      return;
    }
    tenantApi.previewInvite(token)
      .then((data: InvitePreview) => {
        if (data.status !== 'PENDING') {
          setError(
            data.status === 'ACCEPTED' ? 'This invite has already been accepted.' :
            data.status === 'REVOKED'  ? 'This invite has been revoked.' :
            data.status === 'EXPIRED'  ? 'This invite has expired. Ask the owner to send a new one.' :
            'This invite is no longer valid.',
          );
        } else if (new Date(data.expiresAt) < new Date()) {
          setError('This invite has expired. Ask the owner to send a new one.');
        } else {
          setInvite(data);
        }
      })
      .catch(() => setError('Invite not found or already used.'))
      .finally(() => setLoading(false));
  }, [token]);

  // If already logged in, accept automatically
  const acceptInvite = async () => {
    setAccepting(true);
    try {
      await tenantApi.acceptInvite(token);
      // Reload /me so the new tenant membership appears in the store
      const me = await authApi.getMe().catch(() => null);
      if (me) useAuthStore.getState().setMe(me);
      setAccepted(true);
      setTimeout(() => router.replace('/dashboard'), 1800);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Failed to accept invite.');
    } finally {
      setAccepting(false);
    }
  };

  // ── Loading ──────────────────────────────────────────────────────────
  if (loading || authStatus === 'loading' || authStatus === 'idle') {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-3 py-16">
          <Loader2 size={22} className="animate-spin text-growth" />
          <p className="text-[13px] text-text-secondary">Loading invite…</p>
        </div>
      </Shell>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-critical/10">
            <AlertCircle size={26} className="text-critical" />
          </div>
          <div>
            <p className="text-[15px] font-bold text-text-primary">Invite unavailable</p>
            <p className="mt-1 text-[13px] text-text-secondary max-w-xs">{error}</p>
          </div>
          <a href="/auth/sign-in" className="text-[12.5px] font-semibold text-growth hover:underline">
            Go to sign in
          </a>
        </div>
      </Shell>
    );
  }

  if (!invite) return null;

  // ── Success ───────────────────────────────────────────────────────────
  if (accepted) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-growth/10">
            <CheckCircle2 size={28} className="text-growth" />
          </div>
          <div>
            <p className="text-[15px] font-bold text-text-primary">You're in!</p>
            <p className="mt-1 text-[13px] text-text-secondary">
              Welcome to <strong>{invite.tenant.name}</strong>. Taking you to the dashboard…
            </p>
          </div>
          <Loader2 size={16} className="animate-spin text-text-disabled" />
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      {/* ── Invite card ─────────────────────────────────────────────── */}
      <InviteCard invite={invite} />

      {/* ── Already logged in ───────────────────────────────────────── */}
      {isAuthenticated ? (
        <div className="mt-6">
          <button
            type="button"
            onClick={acceptInvite}
            disabled={accepting}
            className="flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-growth text-[13px] font-bold text-growth-foreground shadow-sm hover:bg-growth/90 transition-colors disabled:opacity-60"
          >
            {accepting
              ? <><Loader2 size={14} className="animate-spin" /> Accepting…</>
              : <><CheckCircle2 size={14} strokeWidth={2.5} /> Accept invitation</>}
          </button>
          <p className="mt-3 text-center text-[12px] text-text-disabled">
            You'll join as <strong className="text-text-secondary">{ROLE_LABEL[invite.role] ?? invite.role}</strong>
          </p>
        </div>
      ) : (
        /* ── Auth tabs ──────────────────────────────────────────────── */
        <div className="mt-6">
          <div className="flex rounded-xl border border-border-subtle bg-sunken p-1 mb-5">
            {(['login', 'register'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  'flex-1 rounded-lg py-2 text-[12.5px] font-semibold transition-all',
                  tab === t
                    ? 'bg-card text-text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary',
                )}
              >
                {t === 'login' ? 'I have an account' : 'I\'m new here'}
              </button>
            ))}
          </div>

          {tab === 'login'
            ? <InviteLoginForm token={token} invite={invite} onSuccess={() => setAccepted(true)} />
            : <InviteRegisterForm token={token} invite={invite} onSuccess={() => setAccepted(true)} />
          }
        </div>
      )}
    </Shell>
  );
}

export default function InvitePage() {
  return (
    <Suspense>
      <InvitePageInner />
    </Suspense>
  );
}

// ─── Invite card ─────────────────────────────────────────────────────────────

function InviteCard({ invite }: { invite: InvitePreview }) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-card p-5 flex items-start gap-4">
      {/* Tenant avatar */}
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sunken border border-border-subtle overflow-hidden">
        {invite.tenant.logo
          ? <img src={invite.tenant.logo} alt="" className="h-12 w-12 object-cover" />
          : <Building2 size={20} className="text-text-disabled" />}
      </div>
      <div className="min-w-0">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.15em] text-text-disabled mb-0.5">
          You've been invited to
        </p>
        <p className="text-[15px] font-bold text-text-primary leading-snug">
          {invite.tenant.name}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5">
          <ShieldCheck size={11} strokeWidth={2} className="text-growth" />
          <span className="text-[11.5px] text-text-secondary">
            Role: <strong className="text-text-primary">{ROLE_LABEL[invite.role] ?? invite.role}</strong>
            {invite.position && <> · {invite.position}</>}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Login form (sign in then auto-accept) ────────────────────────────────────

function InviteLoginForm({
  token, invite, onSuccess,
}: { token: string; invite: InvitePreview; onSuccess: () => void }) {
  const { setToken, setMe } = useAuthStore.getState();
  const [showPw, setShowPw]   = useState(false);
  const [busy,   setBusy]     = useState(false);
  const [error,  setError]    = useState<string | null>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { identifier: invite.email, password: '' },
  });

  const onSubmit = async (data: LoginValues) => {
    setError(null);
    setBusy(true);
    try {
      const loginRes = await authApi.login({ email: data.identifier, password: data.password } as any);
      setToken(loginRes.accessToken);
      const me = await authApi.getMe();
      setMe(me);
      await tenantApi.acceptInvite(token);
      onSuccess();
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Sign-in or invite acceptance failed.');
    } finally {
      setBusy(false);
    }
  };

  const inp = (err: boolean) => cn(
    'w-full h-11 rounded-xl border bg-card pl-10 pr-4 text-sm text-text-primary placeholder:text-text-disabled outline-none transition-all',
    err
      ? 'border-critical/50 focus:border-critical focus:ring-2 focus:ring-critical/20'
      : 'border-border-subtle focus:border-growth/50 focus:ring-2 focus:ring-growth/15',
  );

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-critical/20 bg-critical/5 px-3 py-2.5 text-[12.5px] text-critical">
          <AlertCircle size={14} className="shrink-0" />
          {error}
        </div>
      )}

      <div className="relative">
        <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
        <input
          type="email"
          placeholder="Email"
          autoComplete="email"
          className={inp(!!form.formState.errors.identifier)}
          {...form.register('identifier')}
        />
      </div>

      <div className="relative">
        <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
        <input
          type={showPw ? 'text' : 'password'}
          placeholder="Password"
          autoComplete="current-password"
          className={cn(inp(!!form.formState.errors.password), 'pr-10')}
          {...form.register('password')}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShowPw((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-secondary"
        >
          {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-growth text-[13px] font-bold text-growth-foreground hover:bg-growth/90 transition-colors disabled:opacity-60"
      >
        {busy
          ? <><Loader2 size={14} className="animate-spin" /> Working…</>
          : 'Sign in & accept invitation'}
      </button>
    </form>
  );
}

// ─── Register form (create account then auto-accept) ──────────────────────────

function InviteRegisterForm({
  token, invite, onSuccess,
}: { token: string; invite: InvitePreview; onSuccess: () => void }) {
  const { setToken, setMe } = useAuthStore.getState();
  const [showPw, setShowPw] = useState(false);
  const [busy,   setBusy]   = useState(false);
  const [error,  setError]  = useState<string | null>(null);

  const form = useForm<RegisterInput>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      email:     invite.email,
      password:  '',
      firstName: '',
      lastName:  '',
      phone:     '',
    },
  });

  const onSubmit = async (data: RegisterInput) => {
    setError(null);
    setBusy(true);
    try {
      const payload = { ...data, phone: data.phone?.trim() || undefined };
      await authApi.register(payload);
      // Register doesn't return a token — log in immediately after
      const loginRes = await authApi.login({ email: data.email, password: data.password } as any);
      setToken(loginRes.accessToken);
      const me = await authApi.getMe();
      setMe(me);
      await tenantApi.acceptInvite(token);
      onSuccess();
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Registration or invite acceptance failed.');
    } finally {
      setBusy(false);
    }
  };

  const inp = (err: boolean) => cn(
    'w-full h-11 rounded-xl border bg-card pl-10 pr-4 text-sm text-text-primary placeholder:text-text-disabled outline-none transition-all',
    err
      ? 'border-critical/50 focus:border-critical focus:ring-2 focus:ring-critical/20'
      : 'border-border-subtle focus:border-growth/50 focus:ring-2 focus:ring-growth/15',
  );

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-critical/20 bg-critical/5 px-3 py-2.5 text-[12.5px] text-critical">
          <AlertCircle size={14} className="shrink-0" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div className="relative">
          <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
          <input
            placeholder="First name"
            className={inp(!!form.formState.errors.firstName)}
            {...form.register('firstName')}
          />
        </div>
        <div className="relative">
          <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
          <input
            placeholder="Last name"
            className={inp(!!form.formState.errors.lastName)}
            {...form.register('lastName')}
          />
        </div>
      </div>

      <div className="relative">
        <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
        <input
          type="email"
          placeholder="Email"
          autoComplete="email"
          className={inp(!!form.formState.errors.email)}
          {...form.register('email')}
        />
      </div>

      <div className="relative">
        <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
        <input
          type={showPw ? 'text' : 'password'}
          placeholder="Create a password"
          autoComplete="new-password"
          className={cn(inp(!!form.formState.errors.password), 'pr-10')}
          {...form.register('password')}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShowPw((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-secondary"
        >
          {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-growth text-[13px] font-bold text-growth-foreground hover:bg-growth/90 transition-colors disabled:opacity-60"
      >
        {busy
          ? <><Loader2 size={14} className="animate-spin" /> Working…</>
          : 'Create account & accept invitation'}
      </button>

      <p className="text-center text-[11px] text-text-disabled">
        By joining you agree to Mikrochop's{' '}
        <a href="/terms" className="hover:text-text-secondary underline">Terms</a>
      </p>
    </form>
  );
}

// ─── Shell ───────────────────────────────────────────────────────────────────

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-growth">
            <span className="font-display text-[11px] font-black text-growth-foreground">M</span>
          </div>
          <span className="font-display text-[14px] font-bold tracking-tight text-text-primary">
            Mikro<span className="text-growth">Chop</span>
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
