// app/dashboard/products/[id]/_components/detail-hero.tsx
'use client';

import { useState } from 'react';
import {
  ChevronLeft, ChevronRight, ImageOff, Layers3, ExternalLink,
  Star, Info, Receipt, TrendingUp, Percent, Shield, Zap, Clock3, Flame,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/utils/format';
import type { SavedMedia } from '@/lib/api/media';
import {
  type ProductStatus, type Product,
  StatusBadge, DietaryBadges, SPICE_LABEL,
} from '../../_components/product-primitives';

// ─── Types ────────────────────────────────────────────────────────────────────

interface HeroProps {
  productName?:    string | null;
  description?:    string | null;
  category?:       { id?: string; name?: string | null } | null;
  status:          ProductStatus;
  isFeatured?:     boolean;
  prepTime?:       number | null;
  calories?:       number | null;
  spiceLevel?:     number | null;
  allergens?:      string[] | null;
  dietaryProduct:  Product;
  images:          SavedMedia[];
  imagesLoading?:  boolean;
  price:           number;
  compareAt:       number | null;
  hasDiscount:     boolean;
  discountPct:     number;
  cost:            number | null;
  profit:          number | null;
  margin:          number | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function DetailHero(props: HeroProps) {
  const [imgIdx, setImgIdx] = useState(0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[480px_1fr] gap-5 items-start">
      <ImageGallery
        images={props.images}
        imgIdx={imgIdx}
        setImgIdx={setImgIdx}
        isLoading={props.imagesLoading}
        hasDiscount={props.hasDiscount}
        discountPct={props.discountPct}
      />
      <IdentityPanel {...props} />
    </div>
  );
}

// ─── Image Gallery ────────────────────────────────────────────────────────────

function ImageGallery({
  images, imgIdx, setImgIdx, isLoading, hasDiscount, discountPct,
}: {
  images:      SavedMedia[];
  imgIdx:      number;
  setImgIdx:   (i: number) => void;
  isLoading?:  boolean;
  hasDiscount: boolean;
  discountPct: number;
}) {
  const prev = () => setImgIdx((imgIdx - 1 + images.length) % images.length);
  const next = () => setImgIdx((imgIdx + 1) % images.length);
  const cur  = images[imgIdx];

  return (
    <div className="space-y-2">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-sunken border border-border-subtle group">

        {/* Loading shimmer */}
        {isLoading && (
          <div className="absolute inset-0 bg-sunken animate-pulse" />
        )}

        {/* Image */}
        {!isLoading && cur ? (
          <img
            src={cur.url}
            alt={cur.alt ?? 'Product'}
            className="w-full h-full object-cover transition-all duration-500"
            loading="lazy"
          />
        ) : !isLoading ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-text-disabled">
            <ImageOff size={32} />
            <span className="text-xs font-medium">No image</span>
          </div>
        ) : null}

        {/* Discount badge */}
        {hasDiscount && (
          <div className="absolute top-3 left-3">
            <div className="bg-critical text-white text-[11px] font-black rounded-xl px-2.5 py-1.5 shadow-lg">
              -{discountPct}% OFF
            </div>
          </div>
        )}

        {/* Counter */}
        {images.length > 1 && (
          <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm text-white text-[11px] font-bold rounded-full px-2.5 py-1">
            {imgIdx + 1} / {images.length}
          </div>
        )}

        {/* Nav arrows */}
        {images.length > 1 && (
          <>
            <button onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 hover:bg-black/60 transition-all">
              <ChevronLeft size={16} />
            </button>
            <button onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 hover:bg-black/60 transition-all">
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden pb-0.5">
          {images.map((img, i) => (
            <button key={img.fileId} onClick={() => setImgIdx(i)}
              className={cn(
                'w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all',
                i === imgIdx
                  ? 'border-action ring-2 ring-action/20 opacity-100'
                  : 'border-transparent opacity-50 hover:opacity-75',
              )}>
              <img src={img.url} alt={img.alt ?? ''} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Identity Panel ───────────────────────────────────────────────────────────

function IdentityPanel({
  productName, description, category, status, isFeatured,
  prepTime, calories, spiceLevel, allergens, dietaryProduct,
  price, compareAt, hasDiscount, discountPct, cost, profit, margin,
}: HeroProps) {
  const router = useRouter();

  return (
    <div className="space-y-4">
      {/* Badges + name */}
      <div>
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <StatusBadge status={status} />
          {isFeatured && (
            <div className="inline-flex items-center gap-1 text-[11px] font-bold rounded-full px-2.5 py-1 bg-premium/10 border border-premium/20 text-premium">
              <Star size={9} className="fill-current" /> Featured
            </div>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-text-primary leading-tight">
          {productName ?? 'Untitled Product'}
        </h1>

        {category?.name && (
          <button
            onClick={() => category?.id && router.push(`/dashboard/categories/${category.id}`)}
            className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-action transition-colors group"
          >
            <Layers3 size={11} />
            {category.name}
            <ExternalLink size={9} className="opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        )}
      </div>

      <Separator className="bg-border-subtle" />

      {/* Pricing */}
      <div>
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="text-4xl font-black text-text-primary tabular-nums">
            {formatCurrency(price)}
          </span>
          {hasDiscount && compareAt && (
            <>
              <span className="text-xl text-text-disabled line-through tabular-nums">
                {formatCurrency(compareAt)}
              </span>
              <Badge className="bg-critical/10 text-critical border border-critical/20 text-[11px] font-black rounded-lg">
                Save {discountPct}%
              </Badge>
            </>
          )}
        </div>

        {(cost !== null || margin !== null) && (
          <div className="flex items-center gap-4 mt-2 flex-wrap">
            {cost !== null && (
              <span className="text-[12px] text-text-disabled flex items-center gap-1">
                <Receipt size={11} />
                Cost: <strong className="text-text-secondary font-semibold ml-1">{formatCurrency(cost)}</strong>
              </span>
            )}
            {profit !== null && (
              <span className="text-[12px] text-growth flex items-center gap-1">
                <TrendingUp size={11} />
                Profit: <strong className="font-bold ml-1">{formatCurrency(profit)}</strong>
              </span>
            )}
            {margin !== null && (
              <span className={cn(
                'text-[12px] flex items-center gap-1 font-semibold',
                margin > 50 ? 'text-growth' : margin > 20 ? 'text-info' : 'text-attention',
              )}>
                <Percent size={11} /> {margin}% margin
              </span>
            )}
          </div>
        )}
      </div>

      <Separator className="bg-border-subtle" />

      {/* Description */}
      {description ? (
        <div>
          <p className="text-[11px] font-bold text-text-disabled uppercase tracking-wider mb-1.5">Description</p>
          <p className="text-[13px] text-text-secondary leading-relaxed">{description}</p>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-[12px] text-text-disabled">
          <Info size={12} /> No description provided
        </div>
      )}

      <Separator className="bg-border-subtle" />

      {/* Quick attrs */}
      <QuickAttributes prepTime={prepTime} calories={calories} spiceLevel={spiceLevel} />

      {/* Dietary */}
      <DietaryBadges product={dietaryProduct} />

      {/* Allergens */}
      {(allergens?.length ?? 0) > 0 && (
        <div className="rounded-xl bg-attention/5 border border-attention/20 px-4 py-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Shield size={11} className="text-attention" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-attention">Allergen information</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {allergens!.map(a => (
              <Badge key={a} variant="outline"
                className="text-[11px] font-semibold text-attention bg-attention/8 border-attention/25 rounded-lg px-2.5 py-0.5">
                {a}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Quick Attributes ─────────────────────────────────────────────────────────

function QuickAttributes({
  prepTime, calories, spiceLevel,
}: {
  prepTime?:   number | null;
  calories?:   number | null;
  spiceLevel?: number | null;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {[
        {
          Icon: Clock3, label: 'Prep',
          value: prepTime ? `${prepTime}m` : '—',
          active: !!prepTime,
          cls: 'border-border-subtle bg-sunken',
          valueCls: 'text-text-primary',
        },
        {
          Icon: Zap, label: 'Calories',
          value: calories ? `${calories} kcal` : '—',
          active: !!calories,
          cls: 'border-border-subtle bg-sunken',
          valueCls: 'text-text-primary',
        },
        {
          Icon: Flame, label: 'Spice',
          value: spiceLevel ? (SPICE_LABEL[spiceLevel] ?? `Lvl ${spiceLevel}`) : '—',
          active: !!spiceLevel,
          cls: spiceLevel ? 'border-critical/20 bg-critical/5' : 'border-border-subtle bg-sunken',
          valueCls: spiceLevel ? 'text-critical' : 'text-text-primary',
        },
      ].map(({ Icon, label, value, active, cls, valueCls }) => (
        <div key={label}
          className={cn('rounded-xl border px-3 py-3 flex flex-col gap-1', cls, !active && 'opacity-40')}>
          <div className="flex items-center gap-1.5 text-text-disabled">
            <Icon size={11} />
            <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
          </div>
          <p className={cn('text-[15px] font-black leading-none', valueCls)}>{value}</p>
        </div>
      ))}
    </div>
  );
}