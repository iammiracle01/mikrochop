import { z } from 'zod';

export const CreateTableSchema = z.object({
  name:      z.string().min(1).max(50).trim(),
  section:   z.string().optional(),
  capacity:  z.number().int().positive(),
  sortOrder: z.number().int().min(0).optional().default(0),
});

export const UpdateTableSchema = CreateTableSchema.partial();

export const SetTableStatusSchema = z.object({
  status: z.enum(['AVAILABLE','OCCUPIED','RESERVED','OUT_OF_SERVICE']),
});

export const CreateReservationSchema = z.object({
  tableId:    z.cuid().optional(),
  customerId: z.cuid().optional(),
  guestName:  z.string().min(1).max(100).trim(),
  guestEmail: z.email().optional(),
  guestPhone: z.string().optional(),
  guestCount: z.number().int().positive(),
  startsAt:   z.iso.datetime(),
  endsAt:     z.iso.datetime(),
  notes:      z.string().optional(),
});

export const UpdateReservationSchema = CreateReservationSchema.partial();

export const CancelReservationSchema = z.object({
  reason: z.string().optional(),
});

export type CreateTableInput       = z.infer<typeof CreateTableSchema>;
export type UpdateTableInput       = z.infer<typeof UpdateTableSchema>;
export type CreateReservationInput = z.infer<typeof CreateReservationSchema>;
export type UpdateReservationInput = z.infer<typeof UpdateReservationSchema>;