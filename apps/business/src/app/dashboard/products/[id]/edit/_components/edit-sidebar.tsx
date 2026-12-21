// app/dashboard/products/[id]/edit/_components/edit-sidebar.tsx
'use client';

import {
  Activity, Eye, EyeOff, Star, Hash,
  Info, AlertTriangle, Trash2, Loader2,
  Check, ImageIcon, CalendarDays, Clock3,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import {
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { formatCurrency } from '@/lib/utils/format';
import { SideRow } from './edit-primitives';
import {
  type ProductStatus,
  StatusBadge,
} from '../../../_components/product-primitives';
import type { FormState, VariantFormItem, IngredientFormItem } from '../page';
import type { SavedMedia } from '@/lib/api/media';
// ─── Status options (no INACTIVE — set only by delete) ────────────────────────

const STATUS_OPTIONS: {
  value: ProductStatus;
  label: string;
  description: string;
  dotCls: string;
}[] = [
  { value: 'ACTIVE',       label: 'Active',       description: 'Product is live and can be ordered',   dotCls: 'bg-growth'   },
  { value: 'OUT_OF_STOCK', label: 'Out of stock',  description: 'Shown on menu but cannot be ordered', dotCls: 'bg-critical' },
  { value: 'SEASONAL',     label: 'Seasonal',      description: 'Available only during certain periods', dotCls: 'bg-premium'  },
];

// ─── Status card ──────────────────────────────────────────────────────────────

export function EditStatusCard({
  form,
  onSet,
}: {
  form: Pick<FormState, 'status' | 'isAvailable' | 'isFeatured'>;
  onSet: <K extends keyof FormState>(key: K, v: FormState[K]) => void;
}) {
  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated overflow-hidden p-0">
      <div className="px-5 pt-4 pb-3 border-b border-border-subtle">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sunken border border-border-subtle flex items-center justify-center">
              <Activity size={12} className="text-text-disabled" />
            </div>
            <p className="text-[11px] font-bold text-text-disabled uppercase tracking-wider">
              Status & visibility
            </p>
          </div>
          <StatusBadge status={form.status} isAvailable={form.isAvailable} />
        </div>
      </div>

      <div className="p-4 space-y-2.5">
        {/* Status radio selector */}
        <div className="rounded-xl border border-border-subtle overflow-hidden">
          {STATUS_OPTIONS.map((opt, idx) => {
            const active = form.status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSet('status', opt.value)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors',
                  idx !== STATUS_OPTIONS.length - 1 && 'border-b border-border-subtle',
                  active ? 'bg-sunken/60' : 'hover:bg-hover/40',
                )}
              >
                <div className={cn(
                  'w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all',
                  active ? 'border-action' : 'border-border-strong',
                )}>
                  {active && <div className="w-2 h-2 rounded-full bg-action" />}
                </div>
                <span className={cn('w-2 h-2 rounded-full shrink-0', opt.dotCls)} />
                <div className="min-w-0 flex-1">
                  <p className={cn('text-[12px] font-bold leading-tight',
                    active ? 'text-text-primary' : 'text-text-secondary')}>
                    {opt.label}
                  </p>
                  <p className="text-[10px] text-text-disabled mt-0.5">{opt.description}</p>
                </div>
                {active && <Check size={13} className="text-action shrink-0" />}
              </button>
            );
          })}

          {/* Show read-only INACTIVE row if product is already inactive */}
          {form.status === 'INACTIVE' && (
            <div className="flex items-center gap-3 px-4 py-3 bg-sunken/60 border-t border-border-subtle">
              <div className="w-4 h-4 rounded-full border-2 border-action flex items-center justify-center shrink-0">
                <div className="w-2 h-2 rounded-full bg-action" />
              </div>
              <span className="w-2 h-2 rounded-full shrink-0 bg-text-disabled" />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-text-primary leading-tight">Inactive</p>
                <p className="text-[10px] text-text-disabled mt-0.5">
                  Set by the delete action — pick another status to restore
                </p>
              </div>
              <Check size={13} className="text-action shrink-0" />
            </div>
          )}
        </div>

        {/* Visibility toggle */}
        <div
          onClick={() => onSet('isAvailable', !form.isAvailable)}
          className={cn(
            'flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 cursor-pointer transition-all',
            form.isAvailable
              ? 'border-growth/20 bg-growth/5'
              : 'border-border-subtle bg-sunken hover:bg-hover/50',
          )}
        >
          <div className="flex items-center gap-3">
            <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center',
              form.isAvailable ? 'bg-growth/15' : 'bg-elevated border border-border-subtle')}>
              {form.isAvailable
                ? <Eye size={15} className="text-growth" />
                : <EyeOff size={15} className="text-text-disabled" />}
            </div>
            <div>
              <p className="text-[13px] font-semibold text-text-primary">
                {form.isAvailable ? 'Visible on menu' : 'Hidden from menu'}
              </p>
              <p className="text-[10px] text-text-disabled">
                {form.isAvailable ? 'Customers can see this product' : 'Temporarily hidden from customers'}
              </p>
            </div>
          </div>
          <Switch
            checked={form.isAvailable}
            onCheckedChange={v => onSet('isAvailable', v)}
            onClick={e => e.stopPropagation()}
          />
        </div>

        {/* Featured toggle */}
        <div
          onClick={() => onSet('isFeatured', !form.isFeatured)}
          className={cn(
            'flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 cursor-pointer transition-all',
            form.isFeatured
              ? 'border-premium/20 bg-premium/5'
              : 'border-border-subtle bg-sunken hover:bg-hover/50',
          )}
        >
          <div className="flex items-center gap-3">
            <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center',
              form.isFeatured ? 'bg-premium/15' : 'bg-elevated border border-border-subtle')}>
              <Star size={15} className={cn(form.isFeatured ? 'text-premium fill-current' : 'text-text-disabled')} />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-text-primary">
                {form.isFeatured ? 'Featured' : 'Standard'}
              </p>
              <p className="text-[10px] text-text-disabled">
                {form.isFeatured ? 'Highlighted on menu' : 'Normal listing'}
              </p>
            </div>
          </div>
          <Switch
            checked={form.isFeatured}
            onCheckedChange={v => onSet('isFeatured', v)}
            onClick={e => e.stopPropagation()}
          />
        </div>

        {/* Warnings */}
        {form.status === 'ACTIVE' && !form.isAvailable && (
          <div className="flex items-start gap-2 rounded-xl bg-attention/5 border border-attention/15 px-3 py-2.5">
            <Info size={11} className="text-attention mt-0.5 shrink-0" />
            <p className="text-[11px] text-attention leading-relaxed">
              Status is <strong>Active</strong> but visibility is <strong>off</strong>.
              Customers won&apos;t see this product until you turn visibility on.
            </p>
          </div>
        )}
        {form.status === 'OUT_OF_STOCK' && (
          <div className="flex items-start gap-2 rounded-xl bg-critical/5 border border-critical/15 px-3 py-2.5">
            <Info size={11} className="text-critical mt-0.5 shrink-0" />
            <p className="text-[11px] text-critical leading-relaxed">
              Product appears on menu but customers can&apos;t order it.
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

// ─── Preview card ─────────────────────────────────────────────────────────────

export function EditPreviewCard({
  form,
  images,
  activeDiet,
}: {
  form: Pick<FormState, 'name' | 'description' | 'price' | 'compareAtPrice' | 'status' | 'isFeatured' | 'isAvailable'>;
  images: SavedMedia[];
  activeDiet: { key: string; label: string; cls: string }[];
}) {
  const active      = form.status === 'ACTIVE' && form.isAvailable;
  const hasDiscount = !!(form.compareAtPrice && form.price && parseFloat(form.compareAtPrice) > parseFloat(form.price));
  const discountPct = hasDiscount
    ? Math.round((1 - parseFloat(form.price) / parseFloat(form.compareAtPrice)) * 100)
    : 0;

  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated overflow-hidden p-0">
      <div className="px-5 pt-4 pb-3 border-b border-border-subtle flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-sunken border border-border-subtle flex items-center justify-center">
          <Eye size={12} className="text-text-disabled" />
        </div>
        <p className="text-[11px] font-bold text-text-disabled uppercase tracking-wider">
          Menu preview
        </p>
      </div>
      <div className="p-4">
        <div className="rounded-xl border border-border-subtle bg-background overflow-hidden">
          <div className="relative aspect-4/3 bg-sunken">
            {images[0]?.url ? (
              <img
                src={images[0].url}
                alt=""
                className={cn('w-full h-full object-cover', !active && 'opacity-40 grayscale')}
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ImageIcon size={24} className="text-text-disabled" />
              </div>
            )}
            <div className="absolute top-2 left-2 flex flex-col gap-1">
              {form.isFeatured && active && (
                <span className="text-[9px] font-black text-white bg-premium rounded-md px-2 py-1 flex items-center gap-1">
                  <Star size={7} className="fill-current" /> Featured
                </span>
              )}
              {!active && (
                <span className="text-[9px] font-black text-white bg-black/50 backdrop-blur-sm rounded-md px-2 py-1">
                  {!form.isAvailable ? 'Hidden'
                    : form.status === 'OUT_OF_STOCK' ? 'Out of stock'
                    : form.status === 'SEASONAL' ? 'Seasonal'
                    : 'Unavailable'}
                </span>
              )}
              {hasDiscount && (
                <span className="text-[9px] font-black text-white bg-critical rounded-md px-2 py-1">
                  -{discountPct}%
                </span>
              )}
            </div>
          </div>
          <div className="p-3 space-y-1">
            <p className="text-[13px] font-black text-text-primary truncate leading-tight">
              {form.name || <span className="text-text-disabled italic font-normal">Product name</span>}
            </p>
            {form.description && (
              <p className="text-[10px] text-text-disabled line-clamp-2 leading-relaxed">
                {form.description}
              </p>
            )}
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-[14px] font-black text-action tabular-nums">
                {form.price
                  ? formatCurrency(parseFloat(form.price))
                  : <span className="text-text-disabled">₦—</span>}
              </p>
              {hasDiscount && (
                <p className="text-[11px] text-text-disabled line-through tabular-nums">
                  {formatCurrency(parseFloat(form.compareAtPrice))}
                </p>
              )}
            </div>
            {activeDiet.length > 0 && (
              <div className="flex gap-1 pt-1 flex-wrap">
                {activeDiet.map(d => (
                  <span key={d.key}
                    className={cn('text-[9px] font-bold rounded-full px-2 py-0.5 border', d.cls)}>
                    {d.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

// ─── Summary card ─────────────────────────────────────────────────────────────

export function EditSummaryCard({
  form,
  categories,
  images,
  margin,
  variants,
  ingredients,
}: {
  form: FormState;
  categories: { id: string; name?: string | null }[];
  images: SavedMedia[];
  margin: { margin: number; profit: number } | null;
  variants: VariantFormItem[];
  ingredients: IngredientFormItem[];
}) {
  const activeVariants = variants.filter(v => !v.isDeleted);
  const activeIngs     = ingredients.filter(i => !i.isDeleted);
  const newVars        = variants.filter(v => v.isNew);
  const delVars        = variants.filter(v => v.isDeleted && !v.isNew);
  const newIngs        = ingredients.filter(i => i.isNew);
  const delIngs        = ingredients.filter(i => i.isDeleted && !i.isNew);

  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated overflow-hidden p-0">
      <div className="px-5 pt-4 pb-3 border-b border-border-subtle flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-sunken border border-border-subtle flex items-center justify-center">
          <Hash size={12} className="text-text-disabled" />
        </div>
        <p className="text-[11px] font-bold text-text-disabled uppercase tracking-wider">Summary</p>
      </div>
      <div className="px-5 py-3">
        <SideRow label="Name">
          <span className="text-[12px] font-semibold text-text-primary truncate max-w-40 block">
            {form.name || <span className="text-text-disabled italic">Not set</span>}
          </span>
        </SideRow>
        <SideRow label="Category">
          <span className="text-[12px] font-semibold text-text-primary">
            {categories.find(c => c.id === form.categoryId)?.name
              ?? <span className="text-text-disabled">None</span>}
          </span>
        </SideRow>
        <SideRow label="Price">
          <span className="text-[13px] font-black text-text-primary tabular-nums">
            {form.price ? formatCurrency(parseFloat(form.price)) : <span className="text-text-disabled">—</span>}
          </span>
        </SideRow>
        {form.compareAtPrice && (
          <SideRow label="Compare-at">
            <span className="text-[12px] font-semibold text-text-disabled line-through tabular-nums">
              {formatCurrency(parseFloat(form.compareAtPrice))}
            </span>
          </SideRow>
        )}
        {form.costPrice && (
          <SideRow label="Cost">
            <span className="text-[12px] font-semibold text-text-secondary tabular-nums">
              {formatCurrency(parseFloat(form.costPrice))}
            </span>
          </SideRow>
        )}
        {margin !== null && (
          <SideRow label="Margin">
            <span className={cn('text-[12px] font-black tabular-nums',
              margin.margin > 50 ? 'text-growth' : margin.margin > 20 ? 'text-info' : 'text-attention')}>
              {margin.margin}%
            </span>
          </SideRow>
        )}
        <SideRow label="Status">
          <StatusBadge status={form.status} isAvailable={form.isAvailable} />
        </SideRow>
        <SideRow label="Featured">
          <span className={cn('text-[12px] font-bold', form.isFeatured ? 'text-premium' : 'text-text-disabled')}>
            {form.isFeatured ? 'Yes' : 'No'}
          </span>
        </SideRow>
        {form.prepTime && (
          <SideRow label="Prep time">
            <span className="text-[12px] font-semibold text-text-secondary tabular-nums">
              {form.prepTime} min
            </span>
          </SideRow>
        )}
        {form.calories && (
          <SideRow label="Calories">
            <span className="text-[12px] font-semibold text-text-secondary tabular-nums">
              {form.calories} kcal
            </span>
          </SideRow>
        )}
        {/* Scheduling */}
        {(form.availableFrom || form.availableUntil) && (
          <SideRow label="Window">
            <span className="text-[12px] font-semibold text-text-secondary tabular-nums flex items-center gap-1">
              <Clock3 size={10} className="text-info" />
              {form.availableFrom || '—'} → {form.availableUntil || '—'}
            </span>
          </SideRow>
        )}
        {form.availableDays.length > 0 && form.availableDays.length < 7 && (
          <SideRow label="Days">
            <span className="text-[12px] font-semibold text-text-secondary flex items-center gap-1">
              <CalendarDays size={10} className="text-info" />
              {form.availableDays.join(', ')}
            </span>
          </SideRow>
        )}
        <SideRow label="Sort order">
          <span className="text-[12px] font-semibold text-text-secondary tabular-nums">
            {form.sortOrder || '0'}
          </span>
        </SideRow>
        <SideRow label="Variants">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-semibold text-text-secondary">{activeVariants.length} total</span>
            {newVars.length > 0 && (
              <Badge variant="outline" className="text-[9px] font-bold text-action bg-action/8 border-action/20 rounded-full px-1.5">
                +{newVars.length}
              </Badge>
            )}
            {delVars.length > 0 && (
              <Badge variant="outline" className="text-[9px] font-bold text-critical bg-critical/8 border-critical/20 rounded-full px-1.5">
                -{delVars.length}
              </Badge>
            )}
          </div>
        </SideRow>
        <SideRow label="Ingredients">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-semibold text-text-secondary">{activeIngs.length} total</span>
            {newIngs.length > 0 && (
              <Badge variant="outline" className="text-[9px] font-bold text-growth bg-growth/8 border-growth/20 rounded-full px-1.5">
                +{newIngs.length}
              </Badge>
            )}
            {delIngs.length > 0 && (
              <Badge variant="outline" className="text-[9px] font-bold text-critical bg-critical/8 border-critical/20 rounded-full px-1.5">
                -{delIngs.length}
              </Badge>
            )}
          </div>
        </SideRow>
        <SideRow label="Images">
          <span className="text-[12px] font-semibold text-text-secondary">
            {images.length > 0 ? `${images.length} image${images.length !== 1 ? 's' : ''}` : <span className="text-text-disabled">None</span>}
          </span>
        </SideRow>
      </div>
    </Card>
  );
}

// ─── Info card ────────────────────────────────────────────────────────────────

export function EditInfoCard({
  productId,
  createdAt,
  updatedAt,
  orderCount,
  imageCount,
}: {
  productId: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  orderCount: number;
  imageCount: number;
}) {
  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated overflow-hidden p-0">
      <div className="px-5 pt-4 pb-3 border-b border-border-subtle flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-sunken border border-border-subtle flex items-center justify-center">
          <Info size={12} className="text-text-disabled" />
        </div>
        <p className="text-[11px] font-bold text-text-disabled uppercase tracking-wider">Product info</p>
      </div>
      <div className="px-5 py-3">
        <SideRow label="Product ID">
          <span className="text-[11px] font-mono text-text-secondary bg-sunken border border-border-subtle rounded-md px-2 py-0.5">
            {productId.slice(0, 12)}…
          </span>
        </SideRow>
        {createdAt && (
          <SideRow label="Created">
            <span className="text-[12px] font-semibold text-text-secondary">
              {new Date(createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </SideRow>
        )}
        {updatedAt && (
          <SideRow label="Last updated">
            <span className="text-[12px] font-semibold text-text-secondary">
              {new Date(updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </SideRow>
        )}
        <SideRow label="Total orders">
          <span className="text-[13px] font-black text-action tabular-nums">{orderCount}</span>
        </SideRow>
        <SideRow label="Images">
          <span className="text-[12px] font-semibold text-text-secondary">
            {imageCount > 0 ? `${imageCount} image${imageCount !== 1 ? 's' : ''}` : <span className="text-text-disabled">None</span>}
          </span>
        </SideRow>
      </div>
    </Card>
  );
}

// ─── Danger zone card ─────────────────────────────────────────────────────────

export function EditDangerCard({
  productName,
  orderCount,
  onDelete,
  isDeleting,
}: {
  productName?: string | null;
  orderCount: number;
  onDelete: () => void;
  isDeleting: boolean;
}) {
  return (
    <Card className="rounded-2xl border-critical/15 bg-critical/3 overflow-hidden p-0">
      <div className="px-5 pt-4 pb-3 border-b border-critical/10 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-critical/10 flex items-center justify-center">
          <AlertTriangle size={12} className="text-critical" />
        </div>
        <p className="text-[11px] font-bold text-critical uppercase tracking-wider">Danger zone</p>
      </div>
      <div className="p-4 space-y-3">
        <p className="text-[11px] text-text-secondary leading-relaxed">
          Permanently deletes this product. This cannot be undone.
        </p>
        {orderCount > 0 && (
          <div className="flex items-start gap-2 rounded-lg bg-attention/5 border border-attention/15 px-3 py-2.5">
            <Info size={11} className="text-attention mt-0.5 shrink-0" />
            <p className="text-[11px] text-attention leading-relaxed">
              Appears in <strong>{orderCount}</strong> order{orderCount !== 1 ? 's' : ''}.
              Historical data remains intact.
            </p>
          </div>
        )}
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm"
              className="w-full rounded-xl border-critical/25 bg-elevated text-critical hover:bg-critical/8 font-semibold">
              <Trash2 size={13} /> Delete product
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl border-border-subtle bg-elevated max-w-100">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-text-primary">Delete this product?</DialogTitle>
              <DialogDescription className="text-sm text-text-secondary mt-1.5 leading-relaxed">
                <strong className="text-text-primary font-semibold">{productName}</strong>{' '}
                will be permanently deleted.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 mt-2">
              <DialogClose asChild>
                <Button variant="outline" className="flex-1 rounded-xl border-border-subtle bg-elevated text-text-secondary hover:bg-hover">
                  Cancel
                </Button>
              </DialogClose>
              <Button onClick={onDelete} disabled={isDeleting}
                className="flex-1 rounded-xl bg-critical text-white hover:bg-critical/90 disabled:opacity-50">
                {isDeleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Card>
  );
}