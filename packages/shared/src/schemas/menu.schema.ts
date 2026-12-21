import { z } from 'zod';

export const CreateCategorySchema = z.object({
  name:        z.string().min(1).max(100).trim(),
  description: z.string().optional(),
  icon:        z.string().optional(),
  parentId:    z.cuid().optional(),
  sortOrder:   z.number().int().min(0).optional().default(0),
  isActive:    z.boolean().optional().default(true),
});

export const UpdateCategorySchema = CreateCategorySchema.partial();

export const ReorderSchema = z.object({
  items: z.array(z.object({
    id:        z.cuid(),
    sortOrder: z.number().int().min(0),
  })).min(1),
});

export const CreateProductSchema = z.object({
  // Optional client-reserved id. Lets the new-product flow upload images into
  // /products/{id} before the product exists, then create it with that same id.
  id:             z.cuid().optional(),
  name:           z.string().min(1).max(200).trim(),
  categoryId:     z.cuid().optional(),
  description:    z.string().optional(),
  price:          z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  costPrice:      z.number().positive().optional(),
  status:         z.enum(['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK', 'SEASONAL']).optional().default('ACTIVE'),
  prepTime:       z.number().int().positive().optional(),
  calories:       z.number().int().positive().optional(),
  spiceLevel:     z.number().int().min(0).max(5).optional(),
  isVegetarian:   z.boolean().optional().default(false),
  isVegan:        z.boolean().optional().default(false),
  isGlutenFree:   z.boolean().optional().default(false),
  isHalal:        z.boolean().optional().default(false),
  isKosher:       z.boolean().optional().default(false),
  allergens:      z.array(z.string()).optional().default([]),
  availableFrom:  z.string().regex(/^\d{2}:\d{2}$/).optional(),
  availableUntil: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  availableDays:  z.array(z.enum(['MON','TUE','WED','THU','FRI','SAT','SUN'])).optional(),
  isAvailable: z.boolean().optional().default(true),
  isFeatured:     z.boolean().optional().default(false),
  sortOrder:      z.number().int().min(0).optional().default(0),
  variants: z.array(z.object({
    id:        z.string().cuid().optional(), // present for existing, absent for new
    name:      z.string().min(1).max(100).trim(),
    price:     z.number().positive(),
    sortOrder: z.number().int().min(0).optional().default(0),
    isActive:  z.boolean().optional(),
    sku:       z.string().optional(),
    calories:  z.number().int().positive().optional(),
    prepTime:  z.number().int().positive().optional(),
  })).optional(),
  deletedVariantIds: z.array(z.string().cuid()).optional(),

  // Ingredient management
  ingredients: z.array(z.object({
    ingredientId: z.string().cuid(),
    quantity:     z.number().positive(),
  })).optional(),
  deletedIngredientIds: z.array(z.string().cuid()).optional(),

  images: z.array(z.object({
    fileId:    z.string(),
    purpose:   z.enum(['MAIN', 'GALLERY']).optional(),
    sortOrder: z.number().int().min(0).optional(),
  })).optional(),
});


export const UpdateProductSchema = CreateProductSchema.partial();

// Helper to update only status
export const UpdateProductStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK', 'SEASONAL']),
});

export type UpdateProductStatusInput = z.infer<typeof UpdateProductStatusSchema>;

export const CreateVariantSchema = z.object({
  name:      z.string().min(1).max(100).trim(),
  price:     z.number().positive(),
  sku:       z.string().optional(),
  calories:  z.number().int().positive().optional(),
  prepTime:  z.number().int().positive().optional(),
  sortOrder: z.number().int().min(0).optional().default(0),
});

export const UpdateVariantSchema = CreateVariantSchema.partial();

export type CreateCategoryInput = z.infer<typeof CreateCategorySchema>;
export type CreateProductInput  = z.infer<typeof CreateProductSchema>;
export type CreateVariantInput  = z.infer<typeof CreateVariantSchema>;
export type UpdateCategoryInput = z.infer<typeof UpdateCategorySchema>;
export type UpdateProductInput  = z.infer<typeof UpdateProductSchema>;
export type UpdateVariantInput  = z.infer<typeof UpdateVariantSchema>;
