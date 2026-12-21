// app/dashboard/menu/_components/menu-stat-card.tsx
import { type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const VARIANTS = {
  default: 'text-text-primary bg-elevated ring-1 ring-border-subtle',
  success: 'text-emerald-600 bg-emerald-500/10',
  warning: 'text-amber-600 bg-amber-500/10',
  info: 'text-info bg-info-muted',
} as const;

interface MenuStatCardProps {
  label: string;
  value: number;
  sub: string;
  icon: LucideIcon;
  variant: keyof typeof VARIANTS;
  loading: boolean;
  alert?: string;
}

export function MenuStatCard({
  label,
  value,
  sub,
  icon: Icon,
  variant,
  loading,
  alert,
}: MenuStatCardProps) {
  return (
    <Card className="py-4">
      <CardContent className="p-0 px-4">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
            {label}
          </p>
          <div className={cn('size-8 rounded-lg flex items-center justify-center', VARIANTS[variant])}>
            <Icon className="size-4" />
          </div>
        </div>

        {loading ? (
          <div className="space-y-2 mt-3">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-2xl font-bold tabular-nums leading-none">{value}</p>
            <p className="text-xs text-muted-foreground mt-1.5">{sub}</p>
            {alert && (
              <p className="text-[10px] font-medium text-destructive mt-1 leading-none">
                {alert}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}