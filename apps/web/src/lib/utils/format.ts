// lib/utils/format.ts

export function formatCurrency(amount: number, currency = 'NGN'): string {
  return new Intl.NumberFormat('en-NG', {
    style:    'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

export function formatOrderType(type: string): string {
  const MAP: Record<string, string> = {
    DINE_IN:  'Dine-in',
    TAKEAWAY: 'Takeaway',
  };
  return MAP[type] ?? type;
}

export function formatOrderStatus(status: string): string {
  const MAP: Record<string, string> = {
    PENDING:    'Pending',
    CONFIRMED:  'Confirmed',
    PREPARING:  'Preparing',
    READY:      'Ready',
    COMPLETED:  'Completed',
    CANCELLED:  'Cancelled',
  };
  return MAP[status] ?? status;
}

export function getStatusColor(status: string): string {
  const MAP: Record<string, string> = {
    PENDING:   'text-attention bg-attention-muted',
    CONFIRMED: 'text-info bg-info-muted',
    PREPARING: 'text-premium bg-premium-muted',
    READY:     'text-growth bg-growth-muted',
    COMPLETED: 'text-growth bg-growth-muted',
    CANCELLED: 'text-critical bg-critical-muted',
  };
  return MAP[status] ?? 'text-muted-foreground bg-muted';
}

export function getDiscount(price: number, comparePrice: number | null): number | null {
  if (!comparePrice || comparePrice <= price) return null;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
}

export function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);

  if (mins < 1)   return 'just now';
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7)   return `${days}d ago`;

  return new Intl.DateTimeFormat('en-NG', {
    day:   'numeric',
    month: 'short',
    year:  'numeric',
  }).format(new Date(dateStr));
}