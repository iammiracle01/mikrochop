'use client';

import { useForm }                      from 'react-hook-form';
import { zodResolver }                  from '@hookform/resolvers/zod';
import { z }                            from 'zod';
import { useAtom }                      from 'jotai';
import { showPasswordAtom }             from '@/lib/stores/auth-atoms';
import {
  ResetPasswordEmailSchema,
  ResetPasswordPhoneSchema,
}                                       from '@mikrochop/shared';
import {
  useResetPassword,
  useForgotPassword,
}                                       from '@/lib/hooks/use-auth';
import Link                             from 'next/link';
import { motion, AnimatePresence }      from 'framer-motion';
import {
  useState,
  useEffect,
  useMemo,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const RESEND_COOLDOWN = 60;

type ResetMethod = 'email' | 'phone';
type ResetPasswordFormValues = z.infer<typeof ResetPasswordEmailSchema>;

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const email        = searchParams.get('email') || '';
  const phone        = searchParams.get('phone') || '';

  const method: ResetMethod = email ? 'email' : 'phone';
  const identifier = email || phone;

  const [showPassword, setShowPassword] = useAtom(showPasswordAtom);
  const [code, setCode]                 = useState('');
  const [cooldown, setCooldown]         = useState(RESEND_COOLDOWN);

  const resetPassword  = useResetPassword();
  const forgotPassword = useForgotPassword();

  const schema = useMemo(() => {
    switch (method) {
      case 'email': return ResetPasswordEmailSchema;
      case 'phone': return ResetPasswordPhoneSchema;
    }
  }, [method]);

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      identifier,
      code: '',
      newPassword: '',
    },
  });

  useEffect(() => {
    form.setValue('code', code);
  }, [code, form]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleResend = () => {
    if (cooldown > 0 || forgotPassword.isPending) return;
    forgotPassword.mutate(
      email ? { email } : { phone },
      { onSuccess: () => setCooldown(RESEND_COOLDOWN) },
    );
  };

  const onSubmit = (data: ResetPasswordFormValues) => {
    const payload = method === 'email'
      ? { email: data.identifier, code: data.code, newPassword: data.newPassword }
      : { phone: data.identifier, code: data.code, newPassword: data.newPassword };
    resetPassword.mutate(payload);
  };

  if (!email && !phone) {
    return (
      <div className="space-y-4 text-center">
        <div className="py-8">
          <div className="w-12 h-12 rounded-2xl bg-critical/10 border border-critical/20
                          flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={22} className="text-critical" />
          </div>
          <p className="text-[13px] text-text-secondary leading-relaxed">
            No email or phone provided.
            <br />
            Please start from the forgot password page.
          </p>
        </div>
        <Link
          href="/auth/forgot-password"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold
                     text-growth hover:text-growth/80 transition-colors"
        >
          <ArrowLeft size={14} />
          Go to forgot password
        </Link>
      </div>
    );
  }

  const inputClass = [
    'w-full h-11 rounded-xl border bg-elevated px-4 text-sm text-text-primary',
    'placeholder:text-text-disabled transition-all outline-none',
    'border-border-subtle focus:border-growth focus:ring-2 focus:ring-growth/10',
  ].join(' ');

  const passwordError = form.formState.errors.newPassword;
  const codeError     = form.formState.errors.code;
  const isComplete    = code.length === 6;

  return (
    <div className="space-y-6">

      {/* Destination badge */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5
                      bg-sunken rounded-xl border border-border-subtle">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-growth/10 flex items-center justify-center shrink-0">
            <span className="text-growth text-[12px] font-bold">
              {email ? '@' : '#'}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-text-disabled font-medium uppercase tracking-wider">
              Code sent to
            </p>
            <p className="text-[13px] text-text-primary font-medium truncate">
              {identifier}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || forgotPassword.isPending}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px]
                     font-semibold transition-colors shrink-0
                     disabled:text-text-disabled disabled:cursor-not-allowed
                     text-growth hover:text-growth/80 hover:bg-growth/5"
        >
          {forgotPassword.isPending ? (
            <Loader2 size={11} className="animate-spin" />
          ) : (
            <RotateCcw size={11} />
          )}
          {cooldown > 0 ? `${cooldown}s` : 'Resend'}
        </button>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">

        {/* OTP */}
        <div className="space-y-3">
          <label className="text-[13px] font-medium text-text-secondary">
            Reset code
          </label>

          <div className="flex justify-center">
            <InputOTP maxLength={6} value={code} onChange={setCode}>
              <InputOTPGroup className="gap-2.5">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot
                    key={i}
                    index={i}
                    className={[
                      'size-12 text-lg font-bold rounded-xl border-2 transition-all duration-200',
                      'bg-elevated text-text-primary',
                      'data-[active=true]:border-growth data-[active=true]:ring-2 data-[active=true]:ring-growth/15',
                      code[i] ? 'border-border bg-sunken' : 'border-border-subtle',
                      codeError
                        ? 'border-critical/50 data-[active=true]:border-critical data-[active=true]:ring-critical/15'
                        : '',
                    ].join(' ')}
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>

          <AnimatePresence mode="wait">
            {codeError ? (
              <motion.p
                key="error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-[11px] text-critical text-center flex items-center justify-center gap-1"
              >
                <AlertCircle size={11} />
                {codeError.message}
              </motion.p>
            ) : isComplete ? (
              <motion.p
                key="complete"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-[11px] text-growth text-center flex items-center justify-center gap-1"
              >
                <ShieldCheck size={11} />
                Code entered — now set your new password
              </motion.p>
            ) : (
              <motion.p
                key="hint"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-[11px] text-text-disabled text-center"
              >
                Enter the 6-digit code from your {method}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* New password */}
        <div className="space-y-1.5">
          <label className="text-[13px] font-medium text-text-secondary">
            New password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Min. 8 characters"
              autoComplete="new-password"
              className={[
                inputClass,
                'pr-11',
                passwordError
                  ? 'border-critical focus:border-critical focus:ring-critical/10'
                  : '',
              ].join(' ')}
              {...form.register('newPassword')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2
                         text-text-disabled hover:text-text-secondary transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>

          <AnimatePresence>
            {passwordError && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-[12px] text-critical flex items-center gap-1"
              >
                <AlertCircle size={11} />
                {passwordError.message}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={resetPassword.isPending || !isComplete}
          className={[
            'group w-full h-11 rounded-xl text-sm font-semibold',
            'flex items-center justify-center gap-2',
            'bg-growth text-growth-foreground cursor-pointer',
            'hover:bg-growth/90 active:scale-[0.98]',
            'transition-all duration-200',
            'disabled:opacity-55 disabled:cursor-not-allowed',
            'shadow-md shadow-growth/20',
          ].join(' ')}
        >
          {resetPassword.isPending ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <>
              Reset password
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>

      </form>

      {/* Progress bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-0.5 rounded-full bg-border-subtle overflow-hidden">
          <motion.div
            className="h-full bg-growth rounded-full"
            initial={{ width: '0%' }}
            animate={{ width: `${(code.length / 6) * 100}%` }}
            transition={{ duration: 0.2 }}
          />
        </div>
        <span className="text-[10px] text-text-disabled tabular-nums w-7 text-right">
          {code.length}/6
        </span>
      </div>

      {/* Back link */}
      <Link
        href="/auth/sign-in"
        className="flex items-center justify-center gap-1.5 text-[12px]
                   text-text-disabled hover:text-text-secondary transition-colors"
      >
        <ArrowLeft size={12} />
        Back to sign in
      </Link>

    </div>
  );
}