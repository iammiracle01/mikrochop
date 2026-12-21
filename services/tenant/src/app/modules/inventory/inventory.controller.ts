import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS }   from '@mikrochop/shared';
import { InventoryService }  from './inventory.service';

@Controller()
export class InventoryController {
  constructor(private readonly svc: InventoryService) {}

  // ── Suppliers ──────────────────────────────────────────────────────────────

  @MessagePattern(TENANT_PATTERNS.SUPPLIER_LIST)
  listSuppliers(@Payload() d: { tenantId: string }) {
    return this.svc.listSuppliers(d.tenantId);
  }

  @MessagePattern(TENANT_PATTERNS.SUPPLIER_GET)
  getSupplier(@Payload() d: { tenantId: string; supplierId: string }) {
    return this.svc.getSupplier(d.tenantId, d.supplierId);
  }

  @MessagePattern(TENANT_PATTERNS.SUPPLIER_CREATE)
  createSupplier(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.createSupplier(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.SUPPLIER_UPDATE)
  updateSupplier(@Payload() d: { tenantId: string; supplierId: string; data: any }) {
    return this.svc.updateSupplier(d.tenantId, d.supplierId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.SUPPLIER_DELETE)
  deleteSupplier(@Payload() d: { tenantId: string; supplierId: string }) {
    return this.svc.deleteSupplier(d.tenantId, d.supplierId);
  }

  // ── Ingredients ────────────────────────────────────────────────────────────

  @MessagePattern(TENANT_PATTERNS.INGREDIENT_LIST)
  listIngredients(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.listIngredients(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.INGREDIENT_GET)
  getIngredient(@Payload() d: { tenantId: string; ingredientId: string }) {
    return this.svc.getIngredient(d.tenantId, d.ingredientId);
  }

  @MessagePattern(TENANT_PATTERNS.INGREDIENT_CREATE)
  createIngredient(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.createIngredient(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.INGREDIENT_UPDATE)
  updateIngredient(@Payload() d: { tenantId: string; ingredientId: string; data: any }) {
    return this.svc.updateIngredient(d.tenantId, d.ingredientId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.INGREDIENT_DELETE)
  deleteIngredient(@Payload() d: { tenantId: string; ingredientId: string }) {
    return this.svc.deleteIngredient(d.tenantId, d.ingredientId);
  }

  @MessagePattern(TENANT_PATTERNS.INGREDIENT_LOW_STOCK)
  getLowStock(@Payload() d: { tenantId: string }) {
    return this.svc.getLowStock(d.tenantId);
  }

  // ── Recipes ────────────────────────────────────────────────────────────────

  @MessagePattern(TENANT_PATTERNS.RECIPE_GET)
  getRecipe(@Payload() d: { tenantId: string; ingredientId: string }) {
    return this.svc.getRecipe(d.tenantId, d.ingredientId);
  }

  @MessagePattern(TENANT_PATTERNS.RECIPE_UPDATE)
  updateRecipe(@Payload() d: { tenantId: string; ingredientId: string; data: any }) {
    return this.svc.updateRecipe(d.tenantId, d.ingredientId, d.data);
  }

  // ── Stock movements ────────────────────────────────────────────────────────

  @MessagePattern(TENANT_PATTERNS.STOCK_MOVEMENT_LIST)
  listMovements(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.listMovements(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.STOCK_MOVEMENT_CREATE)
  createMovement(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.createMovement(d.tenantId, d.data);
  }
}