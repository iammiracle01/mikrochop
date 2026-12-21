export function formatCurrency(
  amount: number | string,
  currency = 'NGN',
  locale   = 'en-NG',
): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(num)) return '₦0';

  return new Intl.NumberFormat(locale, {
    style:    'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(
  date:   string | Date,
  locale = 'en-NG',
): string {
  return new Intl.DateTimeFormat(locale, {
    day:   'numeric',
    month: 'short',
    year:  'numeric',
  }).format(new Date(date));
}

export function formatTime(
  date:   string | Date,
  locale = 'en-NG',
): string {
  return new Intl.DateTimeFormat(locale, {
    hour:   '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export function formatRelative(date: string | Date): string {
  const now  = new Date();
  const then = new Date(date);
  const diff = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;

  return formatDate(date);
}