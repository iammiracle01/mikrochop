'use client';

import { useState } from 'react';
import {
  Hash, Activity, Star, Layers3,
  Clock3, Zap, Flame, Leaf, Shield,
  ShoppingBag, CalendarDays, RefreshCw,
  Package, ChefHat, Images, Copy, Check,
  ExternalLink, Info,
  EyeOff,
  Eye,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Tooltip, TooltipContent, TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  type ProductStatus,
  StatusBadge,
  getActiveDietary,
  SPICE_LABEL,
  SPICE_CLS,
} from '../../_components/product-primitives';
import type { Product } from '../../_components/product-primitives';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function fmtRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  if (m < 1)   return 'Just now';
  if (h < 1)   return `${m}m ago`;
  if (d < 1)   return `${h}h ago`;
  if (d === 1) return 'Yesterday';
  if (d < 30)  return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

function InfoRow({ icon: Icon, iconCls = 'text-text-disabled', label, children }: {
  icon: React.ElementType;
  iconCls?: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-border-subtle last:border-0">
      <div className="flex items-center gap-2.5 shrink-0">
        <Icon size={13} className={iconCls} />
        <span className="text-[12px] text-text-secondary">{label}</span>
      </div>
      <div className="flex-1 flex justify-end">{children}</div>
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Props {
  productId: string;
  status: ProductStatus;
  isAvailable: boolean;  
  isFeatured?: boolean;
  category?: { id?: string; name?: string | null } | null;
  prepTime?: number | null;
  calories?: number | null;
  spiceLevel?: number | null;
  allergens?: string[] | null;
  variantsCount: number;
  ingredientsCount: number;
  imageCount: number;
  orders: number;
  createdAt?: string | null;
  updatedAt?: string | null;
  /** For dietary badges calculation */
  dietaryProduct: Product;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function DetailMetadata({
  productId, status, isAvailable, isFeatured, category,
  prepTime, calories, spiceLevel, allergens,
  variantsCount, ingredientsCount, imageCount, orders,
  createdAt, updatedAt, dietaryProduct,
}: Props) {
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const diet = getActiveDietary(dietaryProduct);

  const copyId = () => {
    navigator.clipboard.writeText(productId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-7 h-7 rounded-lg bg-sunken border border-border-subtle flex items-center justify-center">
          <Info size={13} className="text-text-disabled" />
        </div>
        <h2 className="text-[13px] font-bold text-text-primary">Product details</h2>
      </div>

      <div>
        {/* ID */}
        <InfoRow icon={Hash} label="Product ID">
          <button
            onClick={copyId}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-text-secondary hover:text-text-primary transition-colors group"
          >
            <span className="bg-sunken border border-border-subtle rounded-md px-2 py-0.5 group-hover:border-action/30 transition-colors">
              {productId.slice(0, 12)}…
            </span>
            {copied
              ? <Check size={11} className="text-growth shrink-0" />
              : <Copy size={11} className="text-text-disabled shrink-0" />}
          </button>
        </InfoRow>

        {/* Status */}
        <InfoRow icon={Activity} iconCls="text-text-disabled" label="Status">
          <StatusBadge status={status} />
        </InfoRow>

        <InfoRow
          icon={isAvailable ? Eye : EyeOff}
          iconCls={isAvailable ? 'text-growth' : 'text-text-disabled'}
          label="Visibility"
        >
          <Badge
            variant="outline"
            className={cn(
              'text-[10px] font-bold rounded-full gap-1.5 px-2.5',
              isAvailable
                ? 'text-growth bg-growth/8 border-growth/20'
                : 'text-text-disabled bg-sunken border-border-subtle',
            )}
          >
            <span className={cn(
              'w-1.5 h-1.5 rounded-full',
              isAvailable ? 'bg-growth' : 'bg-text-disabled',
            )} />
            {isAvailable ? 'Visible' : 'Hidden'}
          </Badge>
        </InfoRow>


        {/* Featured */}
        <InfoRow icon={Star} iconCls={isFeatured ? 'text-premium' : 'text-text-disabled'} label="Featured">
          <Badge
            variant="outline"
            className={cn(
              'text-[10px] font-bold rounded-full px-2.5',
              isFeatured
                ? 'text-premium bg-premium/8 border-premium/20'
                : 'text-text-disabled bg-sunken border-border-subtle',
            )}
          >
            {isFeatured ? 'Yes' : 'No'}
          </Badge>
        </InfoRow>

        {/* Category */}
        <InfoRow icon={Layers3} iconCls="text-info" label="Category">
          {category?.name ? (
            <button
              onClick={() => category?.id && router.push(`/dashboard/categories/${category.id}`)}
              className="text-[12px] font-semibold text-action hover:underline inline-flex items-center gap-1"
            >
              {category.name}
              <ExternalLink size={9} />
            </button>
          ) : (
            <span className="text-[12px] text-text-disabled">Uncategorised</span>
          )}
        </InfoRow>

        {/* Prep time */}
        <InfoRow icon={Clock3} iconCls="text-text-disabled" label="Prep time">
          <span className="text-[12px] font-semibold text-text-secondary">
            {prepTime != null ? `${prepTime} min` : 'Not set'}
          </span>
        </InfoRow>

        {/* Calories */}
        <InfoRow icon={Zap} iconCls="text-text-disabled" label="Calories">
          <span className="text-[12px] font-semibold text-text-secondary">
            {calories != null ? `${calories} kcal` : 'Not set'}
          </span>
        </InfoRow>

        {/* Spice level */}
        <InfoRow icon={Flame} iconCls={spiceLevel ? 'text-critical' : 'text-text-disabled'} label="Spice level">
          {spiceLevel ? (
            <Badge
              variant="outline"
              className={cn('text-[10px] font-bold rounded-full px-2.5', SPICE_CLS[spiceLevel])}
            >
              {SPICE_LABEL[spiceLevel] ?? `Level ${spiceLevel}`}
            </Badge>
          ) : (
            <span className="text-[12px] text-text-disabled">None</span>
          )}
        </InfoRow>

        {/* Dietary */}
        <InfoRow icon={Leaf} iconCls="text-growth" label="Dietary">
          {diet.length > 0 ? (
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {diet.map(({ label, Icon, cls }) => (
                <Badge key={label} variant="outline" className={cn('text-[10px] font-bold rounded-full gap-1 px-2', cls)}>
                  <Icon size={9} /> {label}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-[12px] text-text-disabled">None</span>
          )}
        </InfoRow>

        {/* Allergens */}
        <InfoRow icon={Shield} iconCls="text-attention" label="Allergens">
          {(allergens?.length ?? 0) > 0 ? (
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {allergens!.map(a => (
                <Badge key={a} variant="outline" className="text-[10px] font-semibold text-attention bg-attention/8 border-attention/20 rounded-full px-2">
                  {a}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-[12px] text-text-disabled">None listed</span>
          )}
        </InfoRow>

        {/* Counts */}
        <InfoRow icon={Package} iconCls="text-action" label="Variants">
          <span className="text-[12px] font-semibold text-text-secondary">
            {variantsCount > 0 ? `${variantsCount} variant${variantsCount !== 1 ? 's' : ''}` : 'None'}
          </span>
        </InfoRow>

        <InfoRow icon={ChefHat} iconCls="text-growth" label="Ingredients">
          <span className="text-[12px] font-semibold text-text-secondary">
            {ingredientsCount > 0 ? `${ingredientsCount} ingredient${ingredientsCount !== 1 ? 's' : ''}` : 'None'}
          </span>
        </InfoRow>

        <InfoRow icon={Images} iconCls="text-text-disabled" label="Images">
          <span className="text-[12px] font-semibold text-text-secondary">
            {imageCount > 0 ? `${imageCount} image${imageCount !== 1 ? 's' : ''}` : 'None'}
          </span>
        </InfoRow>

        <InfoRow icon={ShoppingBag} iconCls="text-action" label="Total orders">
          <span className="text-[13px] font-black text-action tabular-nums">{orders}</span>
        </InfoRow>

        {/* Created */}
        {createdAt && (
          <InfoRow icon={CalendarDays} iconCls="text-text-disabled" label="Created">
            <Tooltip>
              <TooltipTrigger>
                <div className="text-right">
                  <p className="text-[12px] font-semibold text-text-primary">{fmtRelative(createdAt)}</p>
                  <p className="text-[10px] text-text-disabled">{fmtDate(createdAt)}</p>
                </div>
              </TooltipTrigger>
              <TooltipContent>{new Date(createdAt).toLocaleString()}</TooltipContent>
            </Tooltip>
          </InfoRow>
        )}

        {/* Updated */}
        {updatedAt && (
          <InfoRow icon={RefreshCw} iconCls="text-text-disabled" label="Last updated">
            <Tooltip>
              <TooltipTrigger>
                <div className="text-right">
                  <p className="text-[12px] font-semibold text-text-primary">{fmtRelative(updatedAt)}</p>
                  <p className="text-[10px] text-text-disabled">{fmtDate(updatedAt)}</p>
                </div>
              </TooltipTrigger>
              <TooltipContent>{new Date(updatedAt).toLocaleString()}</TooltipContent>
            </Tooltip>
          </InfoRow>
        )}
      </div>
    </Card>
  );
}