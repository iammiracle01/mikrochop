'use client';

import { useState } from 'react';
import { Leaf, Shield, Check, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Section } from './edit-primitives';
import { DIETARY_FLAGS } from '../../../_components/product-primitives';
import { FormState } from '../page';


const COMMON_ALLERGENS = [
  'Milk', 'Eggs', 'Fish', 'Shellfish',
  'Tree nuts', 'Peanuts', 'Wheat', 'Soy', 'Sesame',
];

interface Props {
  form: Pick<FormState, 'isVegetarian' | 'isVegan' | 'isGlutenFree' | 'isHalal' | 'isKosher' | 'allergens'>;
  activeDiet: typeof DIETARY_FLAGS;
  onToggle: (key: keyof Pick<FormState, 'isVegetarian' | 'isVegan' | 'isGlutenFree' | 'isHalal' | 'isKosher'>, v: boolean) => void;
  onAddAllergen: (a: string) => void;
  onRemoveAllergen: (a: string) => void;
}

export function EditDietary({ form, activeDiet, onToggle, onAddAllergen, onRemoveAllergen }: Props) {
  const [newAllergen, setNewAllergen] = useState('');

  const add = (a: string) => {
    if (a.trim()) { onAddAllergen(a.trim()); setNewAllergen(''); }
  };

  return (
    <Section
      icon={Leaf}
      iconCls="bg-growth/8 text-growth"
      title="Dietary & allergens"
      description="Certifications and allergen info displayed on your menu."
      aside={activeDiet.length > 0 ? (
        <div className="flex items-center gap-1 flex-wrap justify-end max-w-50">
          {activeDiet.map(d => (
            <Badge key={d.key} variant="outline" className={cn('text-[10px] font-bold rounded-full px-2 py-0.5 gap-1', d.cls)}>
              <d.Icon size={8} /> {d.label}
            </Badge>
          ))}
        </div>
      ) : undefined}
    >
      <div className="space-y-5">
        {/* Toggles */}
        <div className="rounded-xl border border-border-subtle overflow-hidden">
          {DIETARY_FLAGS.map(({ key, label, Icon, cls }, idx) => {
            const on = form[key as keyof typeof form] as boolean;
            return (
              <div key={key} className={cn(
                'flex items-center justify-between gap-4 px-4 py-3.5 transition-colors',
                idx !== DIETARY_FLAGS.length - 1 && 'border-b border-border-subtle',
                on ? 'bg-sunken/60' : 'hover:bg-hover/40',
              )}>
                <div className="flex items-center gap-3">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center border transition-all',
                    on ? cls : 'border-border-subtle bg-sunken text-text-disabled')}>
                    <Icon size={13} />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-text-primary">{label}</p>
                  </div>
                </div>
                <Switch checked={on} onCheckedChange={v => onToggle(key, v)} />
              </div>
            );
          })}
        </div>

        {/* Allergens */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Shield size={13} className="text-attention" />
            <span className="text-[12px] font-bold text-text-primary">Allergen information</span>
            {form.allergens.length > 0 && (
              <Badge variant="outline" className="ml-auto text-[10px] font-bold text-attention bg-attention/8 border-attention/20 rounded-full px-2">
                {form.allergens.length}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {COMMON_ALLERGENS.map(a => {
              const active = form.allergens.includes(a);
              return (
                <button key={a} onClick={() => active ? onRemoveAllergen(a) : onAddAllergen(a)}
                  className={cn(
                    'inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-full px-3 py-1.5 border transition-all',
                    active ? 'text-attention bg-attention/10 border-attention/30'
                      : 'text-text-disabled bg-sunken border-border-subtle hover:border-attention/20 hover:text-attention/80 hover:bg-attention/5',
                  )}>
                  {active && <Check size={9} />} {a}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <Input value={newAllergen} onChange={e => setNewAllergen(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(newAllergen); } }}
              placeholder="Add custom allergen…"
              className="rounded-xl bg-sunken border-border-subtle text-text-primary placeholder:text-text-disabled text-[13px] focus:border-action/40 focus:ring-2 focus:ring-action/10" />
            <Button variant="outline" size="sm" onClick={() => add(newAllergen)} disabled={!newAllergen.trim()}
              className="rounded-xl border-border-subtle bg-elevated text-text-secondary hover:bg-hover shrink-0 disabled:opacity-40">
              <Plus size={13} /> Add
            </Button>
          </div>

          {form.allergens.filter(a => !COMMON_ALLERGENS.includes(a)).map(a => (
            <Badge key={a} variant="outline" className="gap-1.5 text-[11px] font-semibold text-attention bg-attention/8 border-attention/20 rounded-full pl-2.5 pr-1.5 mr-1.5">
              {a}
              <button onClick={() => onRemoveAllergen(a)} className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-attention/20 transition-colors">
                <X size={8} />
              </button>
            </Badge>
          ))}

          {form.allergens.length > 0 && (
            <div className="rounded-xl bg-attention/5 border border-attention/15 px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-attention mb-1.5">Will display on menu</p>
              <p className="text-[12px] text-text-secondary">
                Contains: <strong className="text-attention">{form.allergens.join(', ')}</strong>
              </p>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}