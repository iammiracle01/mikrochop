// _components/status-badge.tsx
// Editorial status badge — a dot + label pill. Neutral by default, with the
// growth accent for done/ready and critical for cancelled. No rainbow.
'use client';

import { cn } from '@/lib/utils';
import { STATUS_CONFIG } from '../_lib/constants';
import type { OrderStatus } from '../_lib/types';

const TONE_TEXT: Record<'neutral' | 'growth' | 'critical', string> = {
  neutral:  'text-text-secondary',
  growth:   'text-growth',
  critical: 'text-critical',
};

export function StatusBadge({ status, size = 'sm' }: {
  status: OrderStatus;
  size?:  'sm' | 'md';
}) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-bold rounded-full border border-border-subtle bg-card uppercase tracking-wider',
        TONE_TEXT[config.tone],
        size === 'sm'
          ? 'text-[9.5px] px-2 py-0.5'
          : 'text-[10px] px-2.5 py-1',
      )}
    >
      <span className={cn(size === 'sm' ? 'w-1 h-1' : 'w-1.5 h-1.5', 'rounded-full', config.dot)} />
      {config.label}
    </span>
  );
}
