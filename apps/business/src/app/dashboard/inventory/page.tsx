'use client';

import { useIngredients, useLowStock, useSuppliers } from '@/lib/hooks/use-dashboard';
import {
  asArray,
  ResourcePage,
  StatusPill,
  titleCase,
  type Column,
} from '../_components/resource-page';
import {
  AlertTriangle,
  Boxes,
  Package,
  Scale,
  Truck,
} from "lucide-react";

interface Ingredient {
  id?: string;
  name?: string | null;
  unit?: string | null;
  currentStock?: number | string | null;
  stock?: number | string | null;
  minStock?: number | string | null;
  reorderLevel?: number | string | null;
  supplier?: { name?: string | null } | null;
  category?: string | null;
  status?: string | null;
}

export default function InventoryPage() {
  const ingredientsQuery = useIngredients({ limit: 100 });
  const lowStockQuery = useLowStock();
  const suppliersQuery = useSuppliers();
  const ingredients = asArray<Ingredient>(ingredientsQuery.data);
  const lowStock = asArray<Ingredient>(lowStockQuery.data);
  const suppliers = asArray(suppliersQuery.data);
  const totalUnits = ingredients.reduce((sum, item) => sum + stockValue(item), 0);

  return (
    <ResourcePage
      title="Inventory"
      description="Monitor ingredients, low-stock alerts, and supplier coverage."
      icon={Package}
      actionLabel="Add ingredient"
      metrics={[
        { label: 'Ingredients', value: ingredients.length, sub: 'Tracked items', icon: Package, tone: 'action' },
        { label: 'Low stock', value: lowStock.length, sub: 'Need restock', icon: AlertTriangle, tone: lowStock.length ? 'warning' : 'growth' },
        { label: 'Suppliers', value: suppliers.length, sub: 'Vendor records', icon: Truck, tone: 'info' },
        { label: 'Units', value: totalUnits, sub: 'On hand', icon: Boxes, tone: 'premium' },
      ]}
      data={ingredients}
      isLoading={ingredientsQuery.isLoading}
      isFetching={ingredientsQuery.isFetching || lowStockQuery.isFetching}
      error={ingredientsQuery.error}
      searchPlaceholder="Search inventory..."
      searchText={(item) => `${item.name ?? ''} ${item.supplier?.name ?? ''} ${item.category ?? ''}`}
      columns={columns}
      getKey={(item, index) => item.id ?? String(index)}
      emptyTitle="No ingredients yet"
      emptyDescription="Add ingredients to track stock and restock alerts."
    />
  );
}

const columns: Column<Ingredient>[] = [
  {
    header: 'Ingredient',
    cell: (item) => (
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-category-sales/10 flex items-center justify-center shrink-0">
          <Scale size={15} className="text-category-sales" />
        </div>
        <div>
          <p className="text-[13px] font-bold text-text-primary">{item.name ?? 'Unnamed ingredient'}</p>
          <p className="text-[11px] text-text-disabled">{item.supplier?.name ?? 'No supplier'}</p>
        </div>
      </div>
    ),
  },
  {
    header: 'Stock',
    className: 'text-right',
    cell: (item) => (
      <p className="text-[13px] font-black text-text-primary tabular-nums">
        {stockValue(item)} <span className="text-[11px] font-semibold text-text-disabled">{item.unit ?? ''}</span>
      </p>
    ),
  },
  {
    header: 'Reorder at',
    className: 'text-right',
    cell: (item) => <p className="text-[12px] font-bold text-text-secondary">{reorderValue(item)}</p>,
  },
  {
    header: 'Status',
    cell: (item) => {
      const low = stockValue(item) <= reorderValue(item);
      return <StatusPill label={low ? 'Low stock' : titleCase(item.status ?? 'stocked')} tone={low ? 'warning' : 'growth'} />;
    },
  },
];

function stockValue(item: Ingredient) {
  return Number(item.currentStock ?? item.stock ?? 0) || 0;
}

function reorderValue(item: Ingredient) {
  return Number(item.minStock ?? item.reorderLevel ?? 0) || 0;
}
