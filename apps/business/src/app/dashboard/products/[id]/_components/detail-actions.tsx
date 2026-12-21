'use client';

import { useRouter } from 'next/navigation';
import {
  Loader2, Eye, EyeOff, Star, Pencil,
  Trash2, ShoppingBag,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { ProductStatus } from '../../_components/product-primitives';
import { DetailStatusDropdown } from './detail-status-dropdown';
import { usePermission } from '@/lib/stores/auth-store';

interface Props {
  productId: string;
  productName?: string | null;
  category?: { id?: string; name?: string | null } | null;
  currentStatus: ProductStatus;
  isAvailable: boolean;
  isFeatured?: boolean;
  orders: number;
  deleteOpen: boolean;
  onDeleteOpenChange: (v: boolean) => void;
  onChangeStatus: (status: ProductStatus) => void;
  onToggleAvailability: () => void;
  onToggleFeatured: () => void;
  onDelete: () => void;
  isChangingStatus: boolean;
  isTogglingAvailability: boolean;
  isTogglingFeatured: boolean;
  isDeleting: boolean;
}

export function DetailActions({
  productId, productName, category,
  currentStatus, isAvailable, isFeatured,
  orders, deleteOpen, onDeleteOpenChange,
  onChangeStatus, onToggleAvailability, onToggleFeatured,
  onDelete, isChangingStatus, isTogglingAvailability,
  isTogglingFeatured, isDeleting,
}: Props) {
  const router = useRouter();
  const canEdit   = usePermission('products.edit');
  const canDelete = usePermission('products.delete');
  const canToggle = usePermission('products.toggle_status');

  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      {/* Left: product name context */}
      <div className="min-w-0">
        <h1 className="text-lg font-black text-text-primary truncate max-w-75">
          {productName ?? 'Untitled'}
        </h1>
        {category?.name && (
          <p className="text-[12px] text-text-disabled mt-0.5">
            {category.name}
          </p>
        )}
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2 shrink-0">
        {canToggle && (
          <DetailStatusDropdown
            currentStatus={currentStatus}
            onChangeStatus={onChangeStatus}
            isPending={isChangingStatus}
          />
        )}

        {canToggle && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline" size="sm"
              onClick={onToggleAvailability}
              disabled={isTogglingAvailability}
              className={cn(
                'rounded-xl h-9 gap-2 text-[12px] font-semibold border transition-all disabled:opacity-50',
                isAvailable
                  ? 'border-border-subtle bg-elevated text-text-secondary hover:bg-hover'
                  : 'border-growth/25 bg-growth/8 text-growth hover:bg-growth/12',
              )}
            >
              {isTogglingAvailability
                ? <Loader2 size={13} className="animate-spin" />
                : isAvailable ? <EyeOff size={13} /> : <Eye size={13} />}
              {isAvailable ? 'Hide' : 'Show'}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {isAvailable ? 'Hide from menu' : 'Show on menu'}
          </TooltipContent>
        </Tooltip>
        )}

        {canToggle && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline" size="sm"
              onClick={onToggleFeatured}
              disabled={isTogglingFeatured}
              className={cn(
                'rounded-xl h-9 gap-2 text-[12px] font-semibold border transition-all disabled:opacity-50',
                isFeatured
                  ? 'border-premium/25 bg-premium/8 text-premium hover:bg-premium/12'
                  : 'border-border-subtle bg-elevated text-text-secondary hover:bg-hover',
              )}
            >
              {isTogglingFeatured
                ? <Loader2 size={13} className="animate-spin" />
                : <Star size={13} className={cn(isFeatured && 'fill-current')} />}
              {isFeatured ? 'Featured' : 'Feature'}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {isFeatured ? 'Remove from featured' : 'Add to featured'}
          </TooltipContent>
        </Tooltip>
        )}

        {canEdit && (
          <Button variant="outline" size="sm"
            onClick={() => router.push(`/dashboard/products/${productId}/edit`)}
            className="rounded-xl h-9 gap-2 text-[12px] font-semibold border-border-subtle bg-elevated text-text-secondary hover:bg-hover">
            <Pencil size={13} /> Edit
          </Button>
        )}

        {canDelete && (
        <Dialog open={deleteOpen} onOpenChange={onDeleteOpenChange}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm"
              className="rounded-xl h-9 gap-2 text-[12px] font-semibold border-critical/20 bg-critical/5 text-critical hover:bg-critical/10">
              <Trash2 size={13} /> Delete
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl border-border-subtle bg-elevated max-w-100">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-text-primary">Delete this product?</DialogTitle>
              <DialogDescription className="text-sm text-text-secondary mt-1.5 leading-relaxed">
                <strong className="text-text-primary font-semibold">{productName}</strong>{' '}
                will be permanently deleted. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            {orders > 0 && (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-attention/5 border border-attention/20">
                <ShoppingBag size={15} className="text-attention mt-0.5 shrink-0" />
                <p className="text-sm text-attention leading-relaxed">
                  This product appears in <strong>{orders} order{orders !== 1 ? 's' : ''}</strong>.
                  Historical data will not be affected.
                </p>
              </div>
            )}
            <DialogFooter className="gap-2 mt-1">
              <DialogClose asChild>
                <Button variant="outline" className="flex-1 rounded-xl border-border-subtle bg-elevated text-text-secondary hover:bg-hover">
                  Cancel
                </Button>
              </DialogClose>
              <Button disabled={isDeleting} onClick={onDelete}
                className="flex-1 rounded-xl bg-critical text-white hover:bg-critical/90 disabled:opacity-50">
                {isDeleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        )}
      </div>
    </div>
  );
}