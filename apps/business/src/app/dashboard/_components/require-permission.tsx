'use client';

import { usePermission } from '@/lib/stores/auth-store';
import { ShieldOff } from 'lucide-react';

interface Props {
  permission: string;
  children: React.ReactNode;
  /** If true, render nothing instead of the 403 screen. */
  silent?: boolean;
}

export function RequirePermission({ permission, children, silent = false }: Props) {
  const allowed = usePermission(permission);
  if (allowed) return <>{children}</>;
  if (silent)  return null;

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-critical/10 text-critical">
        <ShieldOff size={26} strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-[15px] font-semibold text-text-primary">Access restricted</p>
        <p className="mt-1 text-[13px] text-text-secondary max-w-xs">
          Your role doesn't have permission to view this section. Ask your business owner or admin to grant you access.
        </p>
      </div>
    </div>
  );
}
