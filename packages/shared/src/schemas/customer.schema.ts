import { z } from 'zod';

export const CreateCustomerSchema = z.object({
  fullName:     z.string().min(1).max(100).trim(),
  email:        z.email().optional(),
  phone:        z.string().optional(),
  isGuest:      z.boolean().optional().default(false),
  notes:        z.string().optional(),
  tags:         z.array(z.string()).optional().default([]),
  dietaryNotes: z.string().optional(),
});

export const UpdateCustomerSchema = CreateCustomerSchema.partial();

export type CreateCustomerInput = z.infer<typeof CreateCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof UpdateCustomerSchema>;