import { z } from 'zod';

export const CreateReviewSchema = z.object({
  orderId:        z.cuid(),
  rating:         z.number().int().min(1).max(5),
  foodRating:     z.number().int().min(1).max(5).optional(),
  serviceRating:  z.number().int().min(1).max(5).optional(),
  ambienceRating: z.number().int().min(1).max(5).optional(),
  comment:        z.string().max(2000).optional(),
});

export const ReplyReviewSchema = z.object({
  reply: z.string().min(1).max(2000),
});

export const ToggleVisibilitySchema = z.object({
  isVisible: z.boolean(),
});

export const ReportReviewSchema = z.object({
  reason: z.string().optional(),
});

export type CreateReviewInput = z.infer<typeof CreateReviewSchema>;