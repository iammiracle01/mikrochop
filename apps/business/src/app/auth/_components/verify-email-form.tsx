'use client';

import { useVerifyEmail, useSendVerificationEmail } from '@/lib/hooks/use-auth';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useState,
  useEffect,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

export function VerifyEmailForm() {
  const searchParams = useSearchParams();
  const email        = searchParams.get('email') || '';
  const [code, setCode]           = useState('');
  const [countdown, setCountdown] = useState(0);

  const verifyEmail = useVerifyEmail();
  const resend      = useSendVerificationEmail();

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleComplete = (value: string) => {
    setCode(value);
    if (value.length === 6) verifyEmail.mutate({ email, code: value });
  };

  const handleResend = () => {
    resend.mutate({ email });
    setCountdown(60);
  };

  // Mask email: kemi@spiceandgrill.com → ke***@spiceandgrill.com
  const maskedEmail = email.replace(/^(.{2})(.*)(@.*)$/, (_, start, middle, end) =>
    `${start}${'•'.repeat(Math.min(middle.length, 5))}${end}`
  );

  return (
    <div className="space-y-7">

      {/* Email destination card */}
      <div className="flex items-center gap-3 px-4 py-3 bg-surface rounded-xl border border-border-subtle">
        <div className="w-8 h-8 rounded-xl bg-growth/10 border border-growth/15 flex items-center justify-center shrink-0">
          <Mail size={14} className="text-growth" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-text-secondary leading-tight">We sent a code to</p>
          <p className="text-[13px] text-text-primary font-semibold truncate">{maskedEmail}</p>
        </div>
      </div>

      {/* OTP */}
      <div className="flex flex-col items-center gap-5 py-2">
        <p className="text-[13px] text-text-secondary">Enter the 6-digit code</p>

        <InputOTP
          maxLength={6}
          value={code}
          onChange={setCode}
          onComplete={handleComplete}
          disabled={verifyEmail.isPending}
        >
          <InputOTPGroup className="gap-2.5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot
                key={i}
                index={i}
                className={[
                  'size-12 text-lg font-bold rounded-xl border-2 transition-all duration-200',
                  'bg-elevated text-text-primary',
                  'border-border-subtle',
                  'data-[active=true]:border-growth data-[active=true]:ring-2 data-[active=true]:ring-growth/15',
                  code[i] ? 'border-border bg-sunken' : '',
      
                  verifyEmail.isError ? 'border-critical/50 data-[active=true]:border-critical data-[active=true]:ring-critical/15' : '',
                
                  verifyEmail.isSuccess ? 'border-growth/50 bg-growth/5' : '',
                ].join(' ')}
              />
            ))}
          </InputOTPGroup>
        </InputOTP>

        {/* Status messages */}
        <AnimatePresence mode="wait">
          {verifyEmail.isPending && (
            <motion.div
              key="pending"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="flex items-center gap-2 text-[13px] text-text-secondary"
            >
              <Loader2 size={14} className="animate-spin text-growth" />
              Verifying your code...
            </motion.div>
          )}

          {verifyEmail.isError && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="flex items-center gap-2 text-[13px] text-critical bg-critical/8 border border-critical/15 rounded-lg px-3 py-2"
            >
              <AlertCircle size={13} className="shrink-0" />
              Invalid or expired code. Please try again.
            </motion.div>
          )}

          {verifyEmail.isSuccess && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 text-[13px] text-growth bg-growth/8 border border-growth/15 rounded-lg px-3 py-2"
            >
              <CheckCircle2 size={13} className="shrink-0" />
              Email verified! Redirecting...
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Divider */}
      <div className="h-px bg-border-subtle" />

      {/* Resend + back */}
      <div className="space-y-3 text-center">
        <p className="text-[13px] text-text-tertiary">
          Didn&apos;t get the code?{' '}
          {countdown > 0 ? (
            <span className="text-text-disabled font-medium tabular-nums">
              Resend in {countdown}s
            </span>
          ) : (
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={handleResend}
              disabled={resend.isPending}
              className="text-growth font-semibold hover:text-growth/80 p-0 h-auto"
            >
              {resend.isPending ? 'Sending...' : 'Resend code'}
            </Button>
          )}
        </p>

        <p className="text-[12px] text-text-disabled">
          Check your spam folder if you don&apos;t see it
        </p>

        <Link
          href="/auth/sign-in"
          className="inline-block text-[12px] text-text-disabled hover:text-text-secondary transition-colors mt-1"
        >
          ← Back to sign in
        </Link>
      </div>
    </div>
  );
}