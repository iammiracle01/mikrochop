// app/dashboard/products/[id]/edit/_components/edit-prep.tsx
'use client';

import { ChefHat, Flame, Clock3, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Section, Field } from './edit-primitives';
import { AvailableDay } from '../../../_components/product-primitives';

// ─── Constants ────────────────────────────────────────────────────────────────

const SPICE_OPTIONS = [
  { value: 0, label: 'None',     colorCls: null             },
  { value: 1, label: 'Mild',     colorCls: 'text-growth'    },
  { value: 2, label: 'Medium',   colorCls: 'text-attention' },
  { value: 3, label: 'Hot',      colorCls: 'text-critical'  },
  { value: 4, label: 'Very Hot', colorCls: 'text-critical'  },
  { value: 5, label: 'Extreme',  colorCls: 'text-critical'  },
];

const DAYS = [
  { value: 'MON', label: 'Mon' },
  { value: 'TUE', label: 'Tue' },
  { value: 'WED', label: 'Wed' },
  { value: 'THU', label: 'Thu' },
  { value: 'FRI', label: 'Fri' },
  { value: 'SAT', label: 'Sat' },
  { value: 'SUN', label: 'Sun' },
] as const;

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  prepTime: string;
  calories: string;
  spiceLevel: number;
  availableFrom: string;
  availableUntil: string;
  availableDays: AvailableDay[]; 
  sortOrder: string;
  onChangePrepTime: (v: string) => void;
  onChangeCalories: (v: string) => void;
  onChangeSpice: (v: number) => void;
  onChangeAvailableFrom: (v: string) => void;
  onChangeAvailableUntil: (v: string) => void;
  onChangeAvailableDays: (v: AvailableDay[]) => void; 
  onChangeSortOrder: (v: string) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function EditPrep({
  prepTime, calories, spiceLevel,
  availableFrom, availableUntil, availableDays,
  sortOrder,
  onChangePrepTime, onChangeCalories, onChangeSpice,
  onChangeAvailableFrom, onChangeAvailableUntil,
  onChangeAvailableDays, onChangeSortOrder,
}: Props) {
  const toggleDay = (day: AvailableDay) => {
    onChangeAvailableDays(
      availableDays.includes(day)
        ? availableDays.filter(d => d !== day)
        : [...availableDays, day],
    );
  };

  return (
    <Section
      icon={ChefHat}
      iconCls="bg-premium/8 text-premium"
      title="Preparation & scheduling"
      description="Prep time, calories, spice level, when this product is available, and its menu position."
    >
      <div className="space-y-6">

        {/* ── Prep details ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Prep time">
            <div className="relative">
              <Input
                type="number" min="0"
                value={prepTime}
                onChange={e => onChangePrepTime(e.target.value)}
                placeholder="15"
                className="pr-11 rounded-xl bg-sunken border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled font-medium pointer-events-none">
                min
              </span>
            </div>
          </Field>

          <Field label="Calories">
            <div className="relative">
              <Input
                type="number" min="0"
                value={calories}
                onChange={e => onChangeCalories(e.target.value)}
                placeholder="450"
                className="pr-14 rounded-xl bg-sunken border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled font-medium pointer-events-none">
                kcal
              </span>
            </div>
          </Field>

          <Field label="Spice level">
            <Select
              value={String(spiceLevel)}
              onValueChange={v => onChangeSpice(parseInt(v, 10))}
            >
              <SelectTrigger className="rounded-xl bg-sunken border-border-subtle text-text-primary">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border-subtle bg-elevated shadow-xl">
                {SPICE_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={String(opt.value)} className="text-sm rounded-lg">
                    <span className="flex items-center gap-2">
                      {opt.value > 0
                        ? <Flame size={12} className={opt.colorCls ?? ''} />
                        : <span className="w-3 h-3 rounded-full border border-border-subtle inline-block" />}
                      {opt.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {spiceLevel > 0 && (
              <div className={cn(
                'mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border',
                spiceLevel <= 1 ? 'text-growth bg-growth/8 border-growth/20'
                  : spiceLevel === 2 ? 'text-attention bg-attention/8 border-attention/20'
                  : 'text-critical bg-critical/8 border-critical/20',
              )}>
                <Flame size={9} /> {SPICE_OPTIONS[spiceLevel]?.label}
              </div>
            )}
          </Field>
        </div>

        {/* ── Availability window ── */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock3 size={13} className="text-info" />
            <p className="text-[12px] font-bold text-text-primary">Availability window</p>
            <span className="text-[10px] text-text-disabled ml-1">(optional — leave empty for always available)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Available from" hint="e.g. 07:00">
              <Input
                type="time"
                value={availableFrom}
                onChange={e => onChangeAvailableFrom(e.target.value)}
                className="rounded-xl bg-sunken border-border-subtle text-text-primary focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums"
              />
            </Field>
            <Field label="Available until" hint="e.g. 15:00">
              <Input
                type="time"
                value={availableUntil}
                onChange={e => onChangeAvailableUntil(e.target.value)}
                className="rounded-xl bg-sunken border-border-subtle text-text-primary focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums"
              />
            </Field>
          </div>

          <Field label="Available days" hint="Leave all unchecked = available every day">
            <div className="flex flex-wrap gap-2 mt-1">
              {DAYS.map(day => {
                const active = availableDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={cn(
                      'h-9 px-3.5 rounded-xl text-[12px] font-bold border transition-all',
                      active
                        ? 'bg-action/10 border-action/30 text-action'
                        : 'bg-sunken border-border-subtle text-text-disabled hover:border-action/20 hover:text-text-secondary',
                    )}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
            {availableDays.length > 0 && availableDays.length < 7 && (
              <p className="text-[10px] text-info mt-2 flex items-center gap-1.5">
                <CalendarDays size={10} />
                Only available on: {availableDays.map(d => DAYS.find(x => x.value === d)?.label).join(', ')}
              </p>
            )}
            {availableDays.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeAvailableDays([])}
                className="text-[10px] text-text-disabled hover:text-critical transition-colors mt-1 underline"
              >
                Clear day selection
              </button>
            )}
          </Field>
        </div>

        {/* ── Sort order ── */}
        <div className="pt-1 border-t border-border-subtle">
          <Field label="Sort order" hint="Lower = appears first on menu">
            <Input
              type="number" min="0"
              value={sortOrder}
              onChange={e => onChangeSortOrder(e.target.value)}
              placeholder="0"
              className="rounded-xl bg-sunken border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums max-w-35"
            />
          </Field>
        </div>
      </div>
    </Section>
  );
}