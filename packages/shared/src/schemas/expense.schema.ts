import { z } from 'zod';

export const CreateTenantExpenseSchema = z.object({
  category:    z.enum(['INGREDIENTS','UTILITIES','RENT','SALARIES','EQUIPMENT','MARKETING','MAINTENANCE','TRANSPORT','LICENSES','OTHER']),
  amount:      z.number().positive(),
  currency:    z.string().length(3).optional().default('NGN'),
  description: z.string().optional(),
  vendor:      z.string().optional(),
  reference:   z.string().optional(),
  date:        z.iso.date(),
});

export const UpdateTenantExpenseSchema = CreateTenantExpenseSchema.partial();

export type CreateTenantExpenseInput   = z.infer<typeof CreateTenantExpenseSchema>;
export type UpdateTenantExpenseInput   = z.infer<typeof UpdateTenantExpenseSchema>;