// app/auth/sign-up/page.tsx
'use client';

import { Suspense, useState } from 'react';
import Link               from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { Button }         from '@/components/ui/button';
import { Input }          from '@/components/ui/input';
import { cn }             from '@/lib/utils';
import { api }            from '@/lib/api/client';
import { useAuthStore }   from '@/lib/stores/auth-store';
import { toast }          from 'sonner';

function SignUpPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const redirect     = searchParams.get('redirect') ?? '/stores';

  const [form, setForm] = useState({
    firstName: '',
    lastName:  '',
    email:     '',
    password:  '',
  });
  const [showPw,  setShowPw]  = useState(false);
  const [loading, setLoading] = useState(false);

  const { setAuth } = useAuthStore();

  function update(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(f => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName || !form.email || !form.password) return;
    setLoading(true);

    try {
      await api.post('/auth/register', {
        firstName: form.firstName.trim(),
        lastName:  form.lastName.trim(),
        email:     form.email.trim().toLowerCase(),
        password:  form.password,
      });

      toast.success('Account created! Welcome to Mikrochop 🎉');

      // Auto sign-in after registration
      const loginRes = await api.post('/auth/login', {
        identifier: form.email.trim().toLowerCase(),
        password:   form.password,
      });
      setAuth(loginRes.data.accessToken, loginRes.data.user);
      router.push(redirect);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Could not create account. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const canSubmit = form.firstName.trim() && form.lastName.trim() && form.email.trim() && form.password.length >= 8;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-8 h-8 rounded-xl bg-action flex items-center justify-center">
            <span className="text-[12px] font-black text-action-foreground">M</span>
          </div>
          <span className="font-black text-[18px] text-foreground tracking-tight">
            mikro<span className="text-action">chop</span>
          </span>
        </Link>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <h1 className="font-black text-[20px] text-foreground mb-1">Create account</h1>
          <p className="text-[13px] text-muted-foreground mb-6">
            Join Mikrochop and order from local restaurants.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-bold text-foreground mb-1.5">
                  First name
                </label>
                <Input
                  value={form.firstName}
                  onChange={update('firstName')}
                  placeholder="Ada"
                  autoComplete="given-name"
                  className="h-10 rounded-xl text-[13px] bg-muted border-border focus-visible:ring-action/30"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-foreground mb-1.5">
                  Last name <span className="text-critical">*</span>
                </label>
                <Input
                  value={form.lastName}
                  onChange={update('lastName')}
                  placeholder="Okafor"
                  autoComplete="family-name"
                  className="h-10 rounded-xl text-[13px] bg-muted border-border focus-visible:ring-action/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-bold text-foreground mb-1.5">
                Email address
              </label>
              <Input
                type="email"
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                autoComplete="email"
                className="h-10 rounded-xl text-[13px] bg-muted border-border focus-visible:ring-action/30"
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold text-foreground mb-1.5">
                Password
              </label>
              <div className="relative">
                <Input
                  type={showPw ? 'text' : 'password'}
                  value={form.password}
                  onChange={update('password')}
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
                  className="h-10 rounded-xl text-[13px] bg-muted border-border focus-visible:ring-action/30 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {form.password.length > 0 && form.password.length < 8 && (
                <p className="text-[11px] text-critical mt-1">Password must be at least 8 characters</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading || !canSubmit}
              className="w-full h-11 rounded-xl font-bold text-[14px] bg-action text-action-foreground hover:bg-action/90"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-card px-2 text-[11px] text-muted-foreground">or</span>
            </div>
          </div>

          <a
            href="/api/auth/google"
            className={cn(
              'w-full h-10 rounded-xl border border-border bg-muted text-[13px] font-semibold text-foreground',
              'flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors',
            )}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </a>

          <p className="text-center text-[12px] text-muted-foreground mt-5">
            Already have an account?{' '}
            <Link href={`/auth/sign-in?redirect=${encodeURIComponent(redirect)}`} className="text-action font-bold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense>
      <SignUpPageInner />
    </Suspense>
  );
}
