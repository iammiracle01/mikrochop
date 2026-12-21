'use client';

import { Package, Layers3 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Section, Field } from './edit-primitives';

interface Props {
  name: string;
  description: string;
  categoryId: string;
  categories: { id: string; name?: string | null; slug?: string | null }[];
  categorySlug?: string | null;
  onChange: (key: string, value: string) => void;
}

export function EditBasic({ name, description, categoryId, categories, categorySlug, onChange }: Props) {
  return (
    <Section
      icon={Package}
      title="Basic information"
      description="Name, description and category — how the product appears to customers."
    >
      <div className="space-y-4">
        <Field label="Product name" required>
          <Input
            value={name}
            onChange={e => onChange('name', e.target.value)}
            placeholder="e.g. Grilled Chicken Plate"
            className="rounded-xl bg-sunken border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10"
          />
        </Field>

        <Field label="Description" hint={`${description.length}/500`}>
          <Textarea
            value={description}
            onChange={e => onChange('description', e.target.value)}
            placeholder="Describe the dish…"
            rows={4}
            className="rounded-xl bg-sunken border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 resize-none"
          />
        </Field>

        <Field label="Category">
          <Select value={categoryId} onValueChange={v => onChange('categoryId', v)}>
            <SelectTrigger className="rounded-xl bg-sunken border-border-subtle text-text-primary">
              <SelectValue placeholder="Choose a category…" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-border-subtle bg-elevated shadow-xl">
              {categories.map(cat => (
                <SelectItem key={cat.id} value={cat.id} className="text-sm rounded-lg">
                  <span className="flex items-center gap-2">
                    <Layers3 size={12} className="text-text-disabled" />
                    {cat.name ?? 'Unnamed'}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {categorySlug && (
            <p className="text-[10px] text-text-disabled mt-1.5 font-mono">slug: {categorySlug}</p>
          )}
        </Field>
      </div>
    </Section>
  );
}