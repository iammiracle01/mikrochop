'use client';

import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

export function VerifiedBanner() {
  const searchParams = useSearchParams();
  const verified     = searchParams.get('verified') === 'true';

  if (!verified) return null;

  return (
    <div className="flex items-center gap-2.5 text-[13px] text-growth bg-growth/8 border border-growth/15 rounded-xl px-4 py-3 mb-1">
      <CheckCircle2 size={15} className="shrink-0" />
      <span>Email verified successfully! Sign in to continue.</span>
    </div>
  );
}