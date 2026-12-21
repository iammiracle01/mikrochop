import { z } from 'zod';

export const CreatePaymentSchema = z.object({
  orderId:       z.string().cuid(),
  amount:        z.number().positive(),
  method:        z.enum(['CASH','CARD','BANK_TRANSFER','ONLINE']),
  provider:      z.string().optional(),
  transactionId: z.string().optional(),
  providerData: z.record(z.string(), z.unknown()).optional(),
});

export const InitPaymentSchema = z.object({
  orderId:     z.string().cuid(),
  email:       z.string().email().optional(),
  callbackUrl: z.string().url().optional(),
  provider:    z.enum(['paystack', 'flutterwave']).optional(),
});

export const SettleByReferenceSchema = z.object({
  reference: z.string().min(1),
});

export const RefundPaymentSchema = z.object({
  amount: z.number().positive().optional(),
  reason: z.string().optional(),
});

export type CreatePaymentInput       = z.infer<typeof CreatePaymentSchema>;
export type InitPaymentInput         = z.infer<typeof InitPaymentSchema>;
export type SettleByReferenceInput   = z.infer<typeof SettleByReferenceSchema>;
export type RefundPaymentInput       = z.infer<typeof RefundPaymentSchema>;