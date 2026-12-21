'use client';

import { useRouter } from 'next/navigation';
import {
  Star, EyeOff, Eye, Pencil, MoreHorizontal,
  Clock3, Flame, Package, Snowflake,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  type Product,
  type ProductStatus,
  ProductThumb,
  DietaryBadges,
  isRecentlyCreated,
  getProductStatus,
  getProductPrice,
  getDiscount,
  SPICE_LABEL,
  STATUS_MAP,
} from '../../products/_components/product-primitives';

interface MenuListRowProps {
  item: Product;
  onToggleAvailability: (id: string, v: boolean) => void;
  onToggleFeatured: (id: string, v: boolean) => void;
  onChangeStatus: (id: string, s: ProductStatus) => void;
  onEdit: (id: string) => void;
}

const ACCENT: Record<string, string> = {
  featured:     'bg-gradient-to-r from-primary/70 via-primary to-accent/60',
  seasonal:     'bg-gradient-to-r from-violet-500 via-purple-400 to-violet-500',
  out_of_stock: 'bg-gradient-to-r from-destructive/60 to-destructive/30',
};

export function MenuListRow({
  item,
  onToggleAvailability,
  onToggleFeatured,
  onChangeStatus,
  onEdit,
}: MenuListRowProps) {
  const router       = useRouter();
  const status       = getProductStatus(item);
  const isAvailable  = item.isAvailable !== false;
  const isFeatured   = item.isFeatured === true;
  const isNew        = isRecentlyCreated(item);
  const price        = getProductPrice(item);
  const discount     = getDiscount(item);
  const isOutOfStock = status === 'OUT_OF_STOCK';
  const isSeasonal   = status === 'SEASONAL';

  const accentKey = isFeatured ? 'featured' : isSeasonal ? 'seasonal' : isOutOfStock ? 'out_of_stock' : null;
  const categoryLabel = item.category?.name ?? (item as any).categoryName ?? null;

  return (
    <div
      onClick={() => item.id && router.push(`/dashboard/products/${item.id}`)}
      className={cn(
        'group relative flex flex-col rounded-2xl border bg-card overflow-hidden cursor-pointer',
        'transition-all duration-200 hover:shadow-md hover:-translate-y-px',
        isFeatured
          ? 'border-primary/35 bg-primary/[0.03] hover:border-primary/50'
          : 'border-border hover:border-border',
        isSeasonal && !isFeatured && 'border-violet-500/30',
        isOutOfStock && 'opacity-75 saturate-75',
      )}
    >
      {/* ── Top accent bar */}
      {accentKey && (
        <div className={cn('h-0.5 w-full shrink-0', ACCENT[accentKey])} />
      )}

      {/* ── Main row */}
      <div className="flex items-center gap-3 px-3 py-2.5">

        {/* Thumbnail */}
        <div className="relative shrink-0">
          <ProductThumb
            product={item}
            className={cn('size-11 rounded-xl', isOutOfStock && 'grayscale')}
          />
          {isOutOfStock && (
            <div className="absolute inset-0 rounded-xl bg-black/25 flex items-center justify-center">
              <Package className="size-3 text-white" />
            </div>
          )}
        </div>

        {/* ── Content */}
        <div className="flex-1 min-w-0">

          {/* Row 1: name + status badges */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className="text-[13px] font-semibold text-foreground truncate group-hover:text-primary transition-colors duration-150">
              {item.name ?? 'Untitled'}
            </p>
            {isFeatured && (
              <Badge className="h-4 gap-0.5 px-1.5 text-[9px] font-bold bg-primary/90 text-primary-foreground border-0 uppercase tracking-wide shrink-0">
                <Star className="size-2.5 fill-current" /> Featured
              </Badge>
            )}
            {isNew && (
              <Badge className="h-4 px-1.5 text-[9px] font-bold bg-emerald-500 text-white border-0 uppercase tracking-wide shrink-0">
                New
              </Badge>
            )}
            {isSeasonal && (
              <Badge className="h-4 gap-0.5 px-1.5 text-[9px] font-bold bg-violet-500/90 text-white border-0 uppercase tracking-wide shrink-0">
                <Snowflake className="size-2.5" /> Seasonal
              </Badge>
            )}
            {isOutOfStock && (
              <Badge
                variant="outline"
                className="h-4 gap-0.5 px-1.5 text-[9px] font-bold text-destructive border-destructive/25 bg-destructive/5 shrink-0"
              >
                <Package className="size-2.5" /> OOS
              </Badge>
            )}
          </div>

          {/* Row 2: category · prep · spice + dietary */}
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            {categoryLabel && (
              <span className="text-[10px] text-muted-foreground font-medium">{categoryLabel}</span>
            )}
            {item.prepTime != null && item.prepTime > 0 && (
              <>
                {categoryLabel && <span className="text-muted-foreground/40 text-[10px]">·</span>}
                <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                  <Clock3 className="size-2.5" />{item.prepTime}m
                </span>
              </>
            )}
            {item.spiceLevel != null && item.spiceLevel > 0 && (
              <>
                <span className="text-muted-foreground/40 text-[10px]">·</span>
                <span className="inline-flex items-center gap-0.5 text-[10px] text-critical">
                  <Flame className="size-2.5" />{SPICE_LABEL[item.spiceLevel] ?? `L${item.spiceLevel}`}
                </span>
              </>
            )}
            <DietaryBadges product={item} max={2} compact className="ml-0.5" />
          </div>
        </div>

        {/* ── Right: price + actions */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">

          {/* Price */}
          <div className="text-right">
            {isOutOfStock ? (
              <span className="text-[12px] font-bold tabular-nums text-muted-foreground line-through">
                {formatCurrency(price)}
              </span>
            ) : discount ? (
              <div className="flex items-baseline gap-1">
                <span className="text-[12px] font-bold tabular-nums text-destructive">
                  {formatCurrency(price)}
                </span>
                <span className="text-[10px] tabular-nums text-muted-foreground line-through">
                  {formatCurrency(discount.compareAt)}
                </span>
              </div>
            ) : (
              <span className="text-[13px] font-bold tabular-nums text-foreground">
                {formatCurrency(price)}
              </span>
            )}
          </div>

          {/* Quick actions */}
          <div
            className="flex items-center gap-0.5"
            onClick={e => e.stopPropagation()}
          >
            {/* Hide/Show */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onToggleAvailability(item.id!, !isAvailable)}
                  className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  {isAvailable ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                </button>
              </TooltipTrigger>
              <TooltipContent className="text-xs">
                {isAvailable ? 'Hide' : 'Show'}
              </TooltipContent>
            </Tooltip>

            {/* Featured */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onToggleFeatured(item.id!, !isFeatured)}
                  className={cn(
                    'size-6 rounded-md flex items-center justify-center transition-colors',
                    isFeatured
                      ? 'text-primary hover:text-primary/80 hover:bg-primary/10'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                  )}
                >
                  <Star className={cn('size-3', isFeatured && 'fill-current')} />
                </button>
              </TooltipTrigger>
              <TooltipContent className="text-xs">
                {isFeatured ? 'Unfeature' : 'Feature'}
              </TooltipContent>
            </Tooltip>

            {/* Edit */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onEdit(item.id!)}
                  className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <Pencil className="size-3" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="text-xs">Edit</TooltipContent>
            </Tooltip>

            {/* More */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                <button className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                  <MoreHorizontal className="size-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 rounded-xl">
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2 text-xs">
                    <div className={cn('size-2 rounded-full', STATUS_MAP[status]?.dotCls)} />
                    Change status
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="rounded-xl">
                    {([
                      { value: 'ACTIVE',       label: 'Active',       dot: 'bg-emerald-500' },
                      { value: 'OUT_OF_STOCK', label: 'Out of stock', dot: 'bg-destructive' },
                      { value: 'SEASONAL',     label: 'Seasonal',     dot: 'bg-violet-500' },
                    ] as const).map(({ value, label, dot }) => (
                      <DropdownMenuItem
                        key={value}
                        onClick={() => onChangeStatus(item.id!, value)}
                        className={cn('gap-2 text-xs', status === value && 'bg-muted font-medium')}
                      >
                        <div className={cn('size-2 rounded-full', dot)} />
                        {label}
                        {status === value && (
                          <span className="ml-auto text-[10px] text-muted-foreground">✓</span>
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  );
}
