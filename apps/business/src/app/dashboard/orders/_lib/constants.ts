// _lib/constants.ts
import {
  Clock, CheckCircle2, ChefHat, PackageCheck,
  XCircle, ShoppingCart, UtensilsCrossed,
  Store, Globe, Smartphone, Monitor,
} from 'lucide-react';
import type { OrderStatus, OrderType } from './types';

// ── Status config ────────────────────────────────────────────────────────────

// Editorial palette — neutral graphite progression, with growth for the
// "good/done" states and critical for cancelled. No rainbow.
//   tone drives badge text colour; dot is the status indicator colour.
export const STATUS_CONFIG: Record<OrderStatus, {
  label: string;
  icon: typeof Clock;
  tone: 'neutral' | 'growth' | 'critical';
  dot: string;
}> = {
  PENDING:    { label: 'Pending',    icon: Clock,        tone: 'neutral', dot: 'bg-text-disabled'  },
  CONFIRMED:  { label: 'Confirmed',  icon: CheckCircle2, tone: 'neutral', dot: 'bg-text-tertiary'  },
  PREPARING:  { label: 'Preparing',  icon: ChefHat,      tone: 'neutral', dot: 'bg-text-secondary' },
  READY:      { label: 'Ready',      icon: PackageCheck, tone: 'growth',  dot: 'bg-growth'         },
  COMPLETED:  { label: 'Completed',  icon: CheckCircle2, tone: 'growth',  dot: 'bg-growth'         },
  CANCELLED:  { label: 'Cancelled',  icon: XCircle,      tone: 'critical',dot: 'bg-critical'       },
};

// ── Status flow ──────────────────────────────────────────────────────────────

export const NEXT_STATUS: Record<OrderStatus, OrderStatus | undefined> = {
  PENDING:   'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY',
  READY:     'COMPLETED',
  COMPLETED:  undefined,
  CANCELLED:  undefined,
};

// PENDING and CONFIRMED are auto-advanced by the Kitchen Board — no manual action needed.
export const NEXT_LABEL: Record<OrderStatus, string> = {
  PENDING:   '',
  CONFIRMED: '',
  PREPARING: 'Mark ready',
  READY:     'Complete',
  COMPLETED: '',
  CANCELLED: '',
};

export const TERMINAL_STATUSES: OrderStatus[] = ['COMPLETED', 'CANCELLED'];

// ── Status tabs ──────────────────────────────────────────────────────────────

export const STATUS_TABS: {
  value: 'all' | OrderStatus;
  label: string;
  dot?: string;
}[] = [
  { value: 'all',       label: 'All orders' },
  { value: 'PENDING',   label: 'Pending',   dot: 'bg-text-disabled' },
  { value: 'CONFIRMED', label: 'Confirmed', dot: 'bg-text-tertiary' },
  { value: 'PREPARING', label: 'Preparing', dot: 'bg-text-secondary' },
  { value: 'READY',     label: 'Ready',     dot: 'bg-growth' },
  { value: 'COMPLETED', label: 'Completed', dot: 'bg-growth' },
  { value: 'CANCELLED', label: 'Cancelled', dot: 'bg-critical' },
];

// ── Type config ──────────────────────────────────────────────────────────────

export const TYPE_CONFIG: Record<OrderType, {
  label: string;
  icon: typeof ShoppingCart;
}> = {
  DINE_IN:    { label: 'Dine-in',    icon: UtensilsCrossed },
  TAKEAWAY:   { label: 'Takeaway',   icon: ShoppingCart },
};

// ── Filter options (with icons for dropdowns) ────────────────────────────────

export const TYPE_OPTIONS: {
  value: string;
  label: string;
  icon?: typeof ShoppingCart;
}[] = [
  { value: 'all',      label: 'All types' },
  { value: 'DINE_IN',  label: 'Dine-in',  icon: UtensilsCrossed },
  { value: 'TAKEAWAY', label: 'Takeaway',  icon: ShoppingCart },
];

export const SOURCE_OPTIONS: {
  value: string;
  label: string;
  icon?: typeof Globe;
}[] = [
  { value: 'all',     label: 'All sources' },
  { value: 'POS',     label: 'POS',       icon: Monitor },
  { value: 'WEB',     label: 'Website',   icon: Globe },
  { value: 'APP',     label: 'Mobile app', icon: Smartphone },
  { value: 'MANUAL',  label: 'Manual',    icon: Store },
];