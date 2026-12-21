'use client';

import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ForgotPasswordEmailSchema,
  ForgotPasswordPhoneSchema,
} from '@mikrochop/shared';
import { useForgotPassword } from '@/lib/hooks/use-auth';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useState,
  useMemo,
} from "react";
import {
  Loader2,
  Mail,
  Phone,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { NigerianPhoneInput } from './nigerian-phone-input';

type ResetMethod = 'email' | 'phone';
type FormValues = { identifier: string };

export function ForgotPasswordForm() {
  const [method, setMethod] = useState<ResetMethod>('email');
  const forgotPassword = useForgotPassword();

  const schema = useMemo(() =>
    method === 'email' ? ForgotPasswordEmailSchema : ForgotPasswordPhoneSchema,
    [method]
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '' },
  });

  const onSubmit = (data: FormValues) => {
    forgotPassword.mutate(
      method === 'email' ? { email: data.identifier } : { phone: data.identifier },
    );
  };

  const handleMethodChange = (m: ResetMethod) => {
    setMethod(m);
    form.reset({ identifier: '' });
    form.clearErrors();
  };

  const inputClass = [
    'w-full h-11 rounded-xl border bg-elevated px-4 text-sm text-text-primary',
    'placeholder:text-text-disabled transition-all outline-none',
    'border-border-subtle focus:border-growth focus:ring-2 focus:ring-growth/10',
  ].join(' ');

  return (
    <div className="space-y-6">
      {/* Method toggle */}
      <div className="flex gap-1 p-1 bg-sunken rounded-xl border border-border-subtle">
        {([
          { key: 'email' as const, label: 'Email', icon: Mail },
          { key: 'phone' as const, label: 'Phone', icon: Phone },
        ]).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => handleMethodChange(key)}
            className={[
              'flex flex-1 items-center justify-center gap-1.5 h-8 rounded-lg',
              'text-[12px] font-semibold transition-all duration-200',
              method === key
                ? 'bg-elevated text-text-primary shadow-sm border border-border-subtle'
                : 'text-text-disabled hover:text-text-secondary',
            ].join(' ')}
          >
            <Icon size={11} strokeWidth={2.5} />
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={method}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-1.5"
          >
            <label className="text-[13px] font-medium text-text-secondary">
              {method === 'email' ? 'Email address' : 'Phone number'}
            </label>
            {method === 'phone' ? (
              <Controller
                control={form.control}
                name="identifier"
                render={({ field }) => (
                  <NigerianPhoneInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    hasError={!!form.formState.errors.identifier}
                    autoFocus
                  />
                )}
              />
            ) : (
              <input
                type="email"
                placeholder="kemi@spiceandgrill.com"
                autoComplete="email"
                className={inputClass}
                {...form.register('identifier')}
              />
            )}
            {form.formState.errors.identifier && (
              <p className="text-[12px] text-critical flex items-center gap-1">
                <AlertCircle size={11} />
                {form.formState.errors.identifier.message}
              </p>
            )}
          </motion.div>
        </AnimatePresence>

        <button
          type="submit"
          disabled={forgotPassword.isPending}
          className={[
            'group w-full h-11 rounded-xl text-sm font-semibold',
            'flex items-center justify-center gap-2',
            'bg-growth text-growth-foreground',
            'hover:bg-growth/90 active:scale-[0.98]',
            'transition-all duration-200',
            'disabled:opacity-55 disabled:cursor-not-allowed',
            'shadow-md shadow-growth/20',
          ].join(' ')}
        >
          {forgotPassword.isPending ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <>
              Send reset code
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>

      <Link
        href="/auth/sign-in"
        className="flex items-center justify-center gap-1.5 text-[13px] text-text-tertiary hover:text-text-secondary transition-colors"
      >
        ← Back to sign in
      </Link>
    </div>
  );
}