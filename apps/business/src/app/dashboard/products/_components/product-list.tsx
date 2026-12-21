// app/dashboard/products/_components/product-list.tsx
"use client";

import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Product } from "./product-primitives";
import { DesktopProductRow, MobileProductRow } from "./product-row";

const HEADERS: { label: string; align?: string }[] = [
  { label: "Product" },
  { label: "Category" },
  { label: "Price", align: "text-right" },
  { label: "Status", align: "text-center" },
  { label: "Added" },
  { label: "" },
];

export function ProductList({
  products,
  onNavigate,
}: {
  products: Product[];
  onNavigate: (id: string) => void;
}) {
  if (products.length === 0) return null;

  return (
    <>
      {/* Desktop */}
      <div className="hidden lg:block rounded-2xl border border-border-subtle bg-elevated overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-sunken/50 hover:bg-sunken/50 border-b border-border-subtle">
              {HEADERS.map((h, i) => (
                <TableHead
                  key={i}
                  className={cn(
                    "text-[10px] font-bold text-text-disabled uppercase tracking-[0.15em] h-9",
                    h.align,
                    h.label === "" && "w-9",
                  )}
                >
                  {h.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p, i) => (
              <DesktopProductRow
                key={p.id ?? i}
                product={p}
                onNavigate={onNavigate}
              />
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile */}
      <div className="lg:hidden rounded-2xl border border-border-subtle bg-elevated overflow-hidden divide-y divide-border-subtle">
        {products.map((p, i) => (
          <MobileProductRow
            key={p.id ?? i}
            product={p}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </>
  );
}
