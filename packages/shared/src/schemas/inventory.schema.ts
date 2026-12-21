import { z } from 'zod';

export const CreateSupplierSchema = z.object({
  name:          z.string().min(1).max(100).trim(),
  contactPerson: z.string().optional(),
  email:         z.string().email().optional(),
  phone:         z.string().optional(),
  address:       z.string().optional(),
  paymentTerms:  z.string().optional(),
  notes:         z.string().optional(),
});

export const UpdateSupplierSchema = CreateSupplierSchema.partial();

export const CreateIngredientSchema = z.object({
  name:         z.string().min(1).max(100).trim(),
  unit:         z.enum(['KG','G','L','ML','UNIT','DOZEN','BUNCH','SLICE','PORTION']).optional().default('UNIT'),
  currentStock: z.number().min(0).optional().default(0),
  minStock:     z.number().min(0).optional().default(0),
  costPerUnit:  z.number().min(0).optional().default(0),
  supplierId:   z.string().cuid().optional(),
});

export const UpdateIngredientSchema = CreateIngredientSchema.partial();

export const CreateStockMovementSchema = z.object({
  ingredientId: z.string().cuid(),
  type:         z.enum(['RESTOCK','ORDER_CONSUMPTION','MANUAL_ADJUSTMENT','WASTE','RETURN']),
  quantity:     z.number(),
  reason:       z.string().optional(),
  reference:    z.string().optional(),
});

export const UpdateRecipeSchema = z.object({
  ingredients: z.array(z.object({
    ingredientId: z.string().cuid(),
    quantity:     z.number().positive(),
  })),
});

export type CreateSupplierInput      = z.infer<typeof CreateSupplierSchema>;
export type UpdateSupplierInput      = z.infer<typeof UpdateSupplierSchema>;
export type CreateIngredientInput    = z.infer<typeof CreateIngredientSchema>;
export type UpdateIngredientInput    = z.infer<typeof UpdateIngredientSchema>;
export type CreateStockMovementInput = z.infer<typeof CreateStockMovementSchema>;