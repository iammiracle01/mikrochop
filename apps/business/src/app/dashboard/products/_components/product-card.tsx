'use client';

import { useState } from 'react';

import {
  Clock3,
  Flame,
  Star,
  Pencil,
  Trash2,
  Snowflake,
  MoreHorizontal,
  Eye,
  EyeOff,
  Package,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  type Product,
  type ProductStatus,
  ProductImage,
  getProductCategory,
  getProductPrice,
  getDiscount,
  isRecentlyCreated,
  isProductActive,
  getProductStatus,
  DietaryBadges,
  SPICE_LABEL,
  STATUS_MAP,
} from './product-primitives';

interface ProductCardProps {
  product: Product;
  onClick?: () => void;
  onToggleAvailability?: (productId: string, isAvailable: boolean) => void;
  onToggleFeatured?: (productId: string, isFeatured: boolean) => void;
  onChangeStatus?: (productId: string, status: ProductStatus) => void;
  onEdit?: (productId: string) => void;
  onDelete?: (productId: string) => void;
  onRestore?: (productId: string) => void;
  isLoading?: boolean;
}

// Top accent bar gradient per status
const ACCENT_CLASS: Record<string, string> = {
  ACTIVE_FEATURED:
    'bg-gradient-to-r from-primary/70 via-primary to-accent/60',
  INACTIVE:
    'bg-gradient-to-r from-muted-foreground/40 to-muted-foreground/20',
  OUT_OF_STOCK:
    'bg-gradient-to-r from-destructive/60 to-destructive/30',
  SEASONAL:
    'bg-gradient-to-r from-violet-500 via-purple-400 to-violet-500',
};

export function ProductCard({
  product,
  onClick,
  onToggleAvailability,
  onToggleFeatured,
  onChangeStatus,
  onEdit,
  onDelete,
  onRestore,
  isLoading,
}: ProductCardProps) {
  const active   = isProductActive(product);
  const status   = getProductStatus(product);
  const category = getProductCategory(product);
  const price    = getProductPrice(product);
  const discount = getDiscount(product);
  const isNew    = isRecentlyCreated(product);
  const featured = product.isFeatured === true;
  const isAvailable = product.isAvailable !== false;

  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirmingDelete) {
      onDelete?.(product.id!);
      setConfirmingDelete(false);
    } else {
      setConfirmingDelete(true);
      // Auto-dismiss confirm state after 3s if user does nothing
      setTimeout(() => setConfirmingDelete(false), 3000);
    }
  };

  const accentKey =
    featured && active ? 'ACTIVE_FEATURED' : status !== 'ACTIVE' ? status : null;

  return (
    <article
      onClick={onClick}
      className={cn(
        // Base
        'group relative flex flex-col h-full rounded-[20px] bg-card cursor-pointer',
        'border border-border-subtle overflow-hidden',
        // Transition
        'transition-all duration-350 ease-[cubic-bezier(.22,.68,0,1.2)]',
        'hover:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.12)] hover:-translate-y-1',
        'hover:border-border-default',
        // Featured ring
        featured && active &&
          'border-primary/50 shadow-[0_0_0_1px] shadow-primary/15',
        // Status dimming
        status === 'INACTIVE'    && 'opacity-60',
        status === 'OUT_OF_STOCK' && 'opacity-80',
        // Seasonal ring
        status === 'SEASONAL' && 'ring-1 ring-violet-500/30',
      )}
    >
      {/* ── Top Accent Bar ─────────────────────────────────── */}
      {accentKey && (
        <div className={cn('h-0.75 w-full shrink-0', ACCENT_CLASS[accentKey])} />
      )}

      {/* ── Image Section ──────────────────────────────────── */}
      <div className="relative p-3 pb-0">
      <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-muted">
        {/* Image with zoom-on-hover */}
        <div
          className={cn(
            'absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.07]',
            status === 'INACTIVE'    && 'grayscale',
            status === 'OUT_OF_STOCK' && 'grayscale saturate-50',
          )}
        >
          <ProductImage product={product} />
        </div>

        {/* Vignette overlay — improves text legibility on image */}
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/45 pointer-events-none z-1" />

        {/* ── Quick Actions (hover) ───────────────────────── */}
        <div
          className={cn(
            'absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5',
            'opacity-0 -translate-y-1 transition-all duration-300',
            'group-hover:opacity-100 group-hover:translate-y-0',
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Star / unstar */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => onToggleFeatured?.(product.id!, !featured)}
                className={cn(
                  'size-7.5 rounded-full flex items-center justify-center',
                  'backdrop-blur-md shadow-md transition-transform duration-150',
                  'hover:scale-110 active:scale-95',
                  featured
                    ? 'bg-primary border border-primary/60 text-primary-foreground'
                    : 'bg-white/90 dark:bg-black/70 border border-white/20 text-foreground',
                )}
                aria-label={featured ? 'Remove from featured' : 'Mark as featured'}
              >
                <Star className={cn('size-3.5', featured && 'fill-current')} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {featured ? 'Remove from featured' : 'Mark as featured'}
            </TooltipContent>
          </Tooltip>

          {/* Edit */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => onEdit?.(product.id!)}
                className={cn(
                  'size-7.5 rounded-full flex items-center justify-center',
                  'bg-white/90 dark:bg-black/70 backdrop-blur-md shadow-md',
                  'hover:scale-110 active:scale-95 transition-transform duration-150',
                  'border border-white/20',
                )}
                aria-label="Edit product"
              >
                <Pencil className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Edit product</TooltipContent>
          </Tooltip>

          {/* More */}
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <button
                    className={cn(
                      'size-7.5 rounded-full flex items-center justify-center',
                      'bg-white/90 dark:bg-black/70 backdrop-blur-md shadow-md',
                      'hover:scale-110 active:scale-95 transition-transform duration-150',
                      'border border-white/20',
                    )}
                    aria-label="More options"
                  >
                    <MoreHorizontal className="size-3.5" />
                  </button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom">More options</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-48 rounded-xl">
              <DropdownMenuItem
                onClick={() => onToggleAvailability?.(product.id!, !isAvailable)}
              >
                {isAvailable
                  ? <EyeOff className="size-4 mr-2" />
                  : <Eye    className="size-4 mr-2" />}
                {isAvailable ? 'Hide Product' : 'Show Product'}
              </DropdownMenuItem>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <div className={cn('size-2 rounded-full mr-2', STATUS_MAP[status]?.dotCls)} />
                  Change Status
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="rounded-xl">
                  {(
                    [
                      { value: 'ACTIVE',       label: 'Active',       dot: 'bg-growth',     active: 'bg-growth/10',   check: 'text-growth' },
                      { value: 'OUT_OF_STOCK', label: 'Out of Stock', dot: 'bg-critical',   active: 'bg-critical/10', check: 'text-critical' },
                      { value: 'SEASONAL',     label: 'Seasonal',     dot: 'bg-violet-500', active: 'bg-violet-500/10', check: 'text-violet-500' },
                    ] as const
                  ).map(({ value, label, dot, active: activeBg, check }) => (
                    <DropdownMenuItem
                      key={value}
                      onClick={() => onChangeStatus?.(product.id!, value)}
                      className={status === value ? activeBg : ''}
                    >
                      <div className={cn('size-2 rounded-full mr-2', dot)} />
                      {label}
                      {status === value && <span className={cn('ml-auto text-xs', check)}>✓</span>}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                className={cn(
                  'transition-colors',
                  confirmingDelete
                    ? 'text-critical bg-critical/10 focus:text-critical focus:bg-critical/15 font-semibold'
                    : 'text-critical focus:text-critical focus:bg-critical/10',
                )}
                onClick={handleDeleteClick}
              >
                <Trash2 className="size-4 mr-2" />
                {confirmingDelete ? 'Tap again to confirm' : 'Delete Product'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* ── Discount Ribbon — top-left corner ──────────── */}
        {discount && status === 'ACTIVE' && (
          <div className="absolute top-0 left-0 z-5">
            <div className="bg-destructive text-destructive-foreground text-[9px] font-black px-3 py-1.25 rounded-br-2xl uppercase tracking-widest shadow-md border-r border-b border-white/10">
              {discount.pct}% OFF
            </div>
          </div>
        )}

        {/* ── Image Badges — bottom-left ──────────────────── */}
        <div className="absolute bottom-2.5 left-2.5 flex flex-wrap gap-1.5 z-5">
          {featured && active && (
            <Badge className="gap-1 text-[9px] font-bold px-2 py-0.75 shadow-md bg-primary/90 text-primary-foreground border-0 uppercase tracking-wide hover:bg-primary">
              <Star className="size-2.5 fill-current" /> Featured
            </Badge>
          )}
          {isNew && active && (
            <Badge className="text-[9px] font-bold px-2 py-0.75 shadow-md bg-emerald-500/90 text-white border-0 uppercase tracking-wide hover:bg-emerald-500">
              New
            </Badge>
          )}
          {status === 'SEASONAL' && (
            <Badge className="gap-1 text-[9px] font-bold px-2 py-0.75 shadow-md bg-violet-500/90 text-white border-0 uppercase tracking-wide hover:bg-violet-500">
              <Snowflake className="size-2.5" /> Seasonal
            </Badge>
          )}
        </div>

        {/* ── Price Tag — bottom-right ────────────────────── */}
        {status !== 'OUT_OF_STOCK' && status !== 'INACTIVE' && (
          <div className="absolute bottom-2.5 right-2.5 z-5">
            <div
              className={cn(
                'inline-flex items-baseline gap-1.5 rounded-[10px] px-2.5 py-1.25',
                'shadow-md border border-white/20',
                discount
                  ? 'bg-destructive/95 text-destructive-foreground'
                  : 'bg-white/95 dark:bg-black/80 text-foreground',
              )}
            >
              <span className="text-[13px] font-bold tabular-nums tracking-tight">
                {formatCurrency(price)}
              </span>
              {discount && (
                <span className="text-[10px] font-medium line-through opacity-60 tabular-nums">
                  {formatCurrency(discount.compareAt)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── Status Overlays ─────────────────────────────── */}
        {status === 'OUT_OF_STOCK' && (
          <div className="absolute inset-0 bg-black/48 z-8 flex items-center justify-center">
            <div className="flex items-center gap-2 px-3.5 py-1.5 bg-white dark:bg-black rounded-[10px] shadow-lg">
              <Package className="size-3.5 text-destructive" />
              <span className="text-[12px] font-bold">Out of Stock</span>
            </div>
          </div>
        )}

        {status === 'INACTIVE' && (
          <div className="absolute inset-0 bg-black/60 z-8 flex flex-col items-center justify-center gap-3 p-4">
            <div className="flex flex-col items-center gap-1.5 text-center">
              <Trash2 className="size-5 text-white/70" />
              <span className="text-[12px] font-bold text-white">Pending deletion</span>
              <span className="text-[10px] text-white/60 leading-snug">
                This product will be permanently<br />deleted within 24 hours
              </span>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onRestore?.(product.id!); }}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg',
                'bg-white text-[11px] font-bold text-foreground',
                'hover:bg-white/90 active:scale-95 transition-all duration-150 shadow-md',
              )}
            >
              <RotateCcw className="size-3" />
              Restore product
            </button>
          </div>
        )}
      </div>
      </div>{/* end image padding wrapper */}

      {/* ── Card Body ──────────────────────────────────────── */}
      <div className="flex flex-col flex-1 px-3.5 pt-3 pb-3.5">
        {/* Category */}
        <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
          {category}
        </span>

        {/* Title */}
        <h3 className="text-[14px] font-bold leading-snug text-foreground line-clamp-2 mb-1.5 group-hover:text-primary transition-colors duration-200">
          {product.name ?? 'Untitled Product'}
        </h3>

        {/* Description */}
        {product.description && (
          <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed mb-2.5">
            {product.description}
          </p>
        )}

        {/* Divider */}
        <div className="h-px bg-border-subtle mb-2.5" />

        {/* Meta Row — own line, left-aligned */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
          {product.prepTime != null && product.prepTime > 0 && (
            <span className="inline-flex items-center gap-1">
              <Clock3 className="size-3.5" />
              {product.prepTime} min
            </span>
          )}
          {product.spiceLevel != null && product.spiceLevel > 0 && (
            <span className="inline-flex items-center gap-1 text-critical">
              <Flame className="size-3.5" />
              {SPICE_LABEL[product.spiceLevel] || `Level ${product.spiceLevel}`}
            </span>
          )}
          {product.calories != null && product.calories > 0 && (
            <span>{product.calories} cal</span>
          )}
        </div>

        {/* Dietary Badges — always their own row, wraps freely */}
        <DietaryBadges product={product} max={6} compact className="mt-auto flex-wrap" />
      </div>
    </article>
  );
}