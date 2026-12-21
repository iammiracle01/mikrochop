'use client';

import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { LucideIcon } from 'lucide-react';

export function Section({ icon: Icon, iconCls = 'bg-action/8 text-action', title, description, children, aside }: {
  icon: LucideIcon;
  iconCls?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated overflow-hidden p-0">
      <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-border-subtle">
        <div className="flex items-start gap-3">
          <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center shrink-0', iconCls)}>
            <Icon size={15} />
          </div>
          <div>
            <h2 className="text-[13px] font-bold text-text-primary leading-tight">{title}</h2>
            {description && (
              <p className="text-[11px] text-text-disabled mt-0.5 leading-relaxed max-w-md">{description}</p>
            )}
          </div>
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

export function Field({ label, hint, required, children }: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-[12px] font-semibold text-text-primary flex items-center gap-1">
          {label}
          {required && <span className="text-critical">*</span>}
        </Label>
        {hint && <span className="text-[10px] text-text-disabled">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function PriceInput({ value, onChange, placeholder = '0.00' }: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-text-disabled font-semibold pointer-events-none select-none">
        ₦
      </span>
      <Input
        type="number" step="0.01" min="0"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-8 rounded-xl bg-sunken border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums"
      />
    </div>
  );
}

export function SideRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-border-subtle last:border-0">
      <span className="text-[11px] text-text-secondary shrink-0">{label}</span>
      <div className="text-right min-w-0">{children}</div>
    </div>
  );
}