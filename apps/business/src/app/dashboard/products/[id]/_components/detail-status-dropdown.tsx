'use client';

import { useState } from 'react';
import { ChevronDown, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command, CommandGroup, CommandItem,
  CommandList, CommandSeparator,
} from '@/components/ui/command';
import {
  type ProductStatus,
  STATUS_MAP,
} from '../../_components/product-primitives';

// ─── Only user-facing statuses ─────────────────────────────────────────────
// INACTIVE is intentionally excluded — it is set only by the delete action
// as a soft-delete marker. Users hide products temporarily via the
// isAvailable visibility toggle instead.

const STATUS_OPTIONS: {
  value: ProductStatus;
  description: string;
}[] = [
  {
    value:       'ACTIVE',
    description: 'Live on menu and can be ordered',
  },
  {
    value:       'OUT_OF_STOCK',
    description: 'Shown on menu but cannot be ordered',
  },
  {
    value:       'SEASONAL',
    description: 'Available only during certain periods',
  },
];

interface Props {
  currentStatus: ProductStatus;
  onChangeStatus: (status: ProductStatus) => void;
  isPending: boolean;
}

export function DetailStatusDropdown({
  currentStatus,
  onChangeStatus,
  isPending,
}: Props) {
  const [open, setOpen]  = useState(false);
  const current          = STATUS_MAP[currentStatus];

  // If the product is INACTIVE (soft-deleted), show a read-only badge
  // — the user shouldn't be able to change status on a deleted product
  // (they should restore it via a dedicated restore flow instead)
  const isInactive = currentStatus === 'INACTIVE';

  if (isInactive) {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 rounded-xl h-9 px-3 text-[12px] font-semibold border',
          current.badgeCls,
          'opacity-70 cursor-not-allowed',
        )}
      >
        <span className={cn('w-2 h-2 rounded-full', current.dotCls)} />
        {current.label}
        <span className="text-[10px] font-normal opacity-60">(deleted)</span>
      </div>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          className={cn(
            'rounded-xl h-9 gap-2 text-[12px] font-semibold border transition-all disabled:opacity-50',
            current.badgeCls,
          )}
        >
          {isPending ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <span className={cn('w-2 h-2 rounded-full', current.dotCls)} />
          )}
          {current.label}
          <ChevronDown
            size={12}
            className={cn(
              'opacity-60 transition-transform',
              open && 'rotate-180',
            )}
          />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-72 p-0 rounded-xl border-border-subtle bg-elevated shadow-xl overflow-hidden"
      >
        <Command className="bg-transparent">
          <div className="px-3 pt-3 pb-1.5">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.15em]">
              Product status
            </p>
            <p className="text-[10px] text-text-disabled mt-0.5">
              To temporarily hide this product, use the visibility toggle instead.
            </p>
          </div>

          <CommandList>
            <CommandGroup>
              {STATUS_OPTIONS.map(opt => {
                const isActive = currentStatus === opt.value;
                const cfg      = STATUS_MAP[opt.value];

                return (
                  <CommandItem
                    key={opt.value}
                    value={cfg.label}
                    onSelect={() => {
                      if (opt.value !== currentStatus) {
                        onChangeStatus(opt.value);
                      }
                      setOpen(false);
                    }}
                    className={cn(
                      'gap-3 rounded-lg mx-1.5 my-0.5 cursor-pointer py-2.5',
                      isActive
                        ? 'bg-action/10 font-bold'
                        : 'text-text-secondary hover:bg-hover hover:text-text-primary',
                    )}
                  >
                    {/* Colored dot */}
                    <span className={cn(
                      'w-2.5 h-2.5 rounded-full shrink-0',
                      cfg.dotCls,
                    )} />

                    {/* Label + description */}
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        'text-[12px] font-semibold leading-tight',
                        isActive ? 'text-text-primary' : 'text-text-secondary',
                      )}>
                        {cfg.label}
                      </p>
                      <p className="text-[10px] text-text-disabled mt-0.5 leading-tight">
                        {opt.description}
                      </p>
                    </div>

                    {/* Active check */}
                    {isActive && (
                      <Check
                        size={13}
                        className="text-action shrink-0"
                        strokeWidth={2.5}
                      />
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>

            <CommandSeparator className="bg-border-subtle" />

            {/* Hint about visibility */}
            <div className="px-3 py-2.5">
              <p className="text-[10px] text-text-disabled leading-relaxed">
                <span className="font-semibold text-text-secondary">Want to hide this product?</span>{' '}
                Use the <span className="font-semibold">Hide / Show</span> button — it temporarily
                removes the product from your menu without changing its status.
              </p>
            </div>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}