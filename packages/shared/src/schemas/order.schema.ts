import { z } from 'zod';

export const OrderItemInputSchema = z.object({
  productId:  z.cuid(),
  variantId:  z.cuid().optional(),
  quantity:   z.number().int().positive(),
  notes:      z.string().optional(),
  modifiers:  z.array(z.object({
    name:  z.string(),
    price: z.number(),
  })).optional(),
});

export const CreateOrderSchema = z.object({
  source:            z.enum(['ONLINE','POS']).optional().default('ONLINE'),
  type:              z.enum(['DINE_IN','TAKEAWAY']),
  customerId:        z.cuid().optional(),
  createdByMemberId: z.cuid().optional(),
  tableId:           z.cuid().optional(),
  guestCount:        z.number().int().positive().optional(),
  scheduledAt:       z.iso.datetime().optional(),
  customerNotes:     z.string().optional(),
  customerName:      z.string().optional(),
  customerEmail:     z.email().optional(),
  customerPhone:     z.string().optional(),
  tax:               z.number().min(0).optional().default(0),
  discount:          z.number().min(0).optional().default(0),
  tip:               z.number().min(0).optional().default(0),
  items:             z.array(OrderItemInputSchema).min(1),
});

export const UpdateOrderStatusSchema = z.object({
  status: z.enum(['CONFIRMED','PREPARING','READY','COMPLETED']),
});

export const CancelOrderSchema = z.object({
  reason: z.string().optional(),
});

export const AddOrderItemSchema = OrderItemInputSchema;

export const UpdateOrderItemSchema = z.object({
  quantity:  z.number().int().positive().optional(),
  notes:     z.string().optional(),
  modifiers: z.array(z.object({ name: z.string(), price: z.number() })).optional(),
});

export const AssignTableSchema = z.object({
  tableId: z.cuid(),
});

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;
export type AddOrderItemInput = z.infer<typeof AddOrderItemSchema>;