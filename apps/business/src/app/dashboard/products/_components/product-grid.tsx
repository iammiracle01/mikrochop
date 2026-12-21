// app/dashboard/products/_components/product-grid.tsx
'use client';

import type { Product } from './product-primitives';
import { ProductCard } from './product-card';

export function ProductGrid({
  products,
  onNavigate,
}: {
  products: Product[];
  onNavigate: (id: string) => void;
}) {
  if (products.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {products.map((product, i) => (
        <ProductCard
          key={product.id ?? i}
          product={product}
          onClick={() => product.id && onNavigate(product.id)}
        />
      ))}
    </div>
  );
}