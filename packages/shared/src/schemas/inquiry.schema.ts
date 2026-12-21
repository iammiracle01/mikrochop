// libs/shared/src/schemas/inquiry.schemas.ts

import { z } from 'zod';

export const CreateInquirySchema = z.object({
  type:     z.enum(['CONTACT','DEMO_REQUEST','SUPPORT','FEEDBACK','BUG_REPORT']),
  name:     z.string().min(1).max(100).trim(),
  email:    z.email(),
  phone:    z.string().optional(),
  company:  z.string().optional(),
  subject:  z.string().max(200).optional(),
  message:  z.string().min(1).max(5000),
  tenantId: z.string().optional(),
});

export const CreateTicketSchema = z.object({
  subject:  z.string().min(1).max(200).trim(),
  message:  z.string().min(1).max(5000),
  category: z.string().optional(),
  priority: z.enum(['LOW','NORMAL','HIGH','URGENT']).optional().default('NORMAL'),
});

export const AddTicketMessageSchema = z.object({
  message:    z.string().min(1).max(5000),
  isInternal: z.boolean().optional().default(false),
});

export const InviteAdminSchema = z.object({
  email:     z.email(),
  adminRole: z.enum(['SUPER_ADMIN','SUPPORT','FINANCE','CONTENT']),
  title:     z.string().max(100).optional(),
});

export const AcceptAdminInviteSchema = z.object({
  token:     z.string().min(1),
  password:  z.string().min(8).max(100),
  firstName: z.string().min(1).max(50).trim(),
  lastName:  z.string().min(1).max(50).trim(),
});

export const CreateAnnouncementSchema = z.object({
  title:     z.string().min(1).max(200).trim(),
  body:      z.string().min(1),
  target:    z.enum(['ALL','FREE','STARTER','PROFESSIONAL','ENTERPRISE','TRIAL']).optional().default('ALL'),
  publishAt: z.iso.datetime().optional(),
  expiresAt: z.iso.datetime().optional(),
});

export const UpdateAnnouncementSchema = CreateAnnouncementSchema.partial().extend({
  status: z.enum(['DRAFT','SCHEDULED','ACTIVE','ARCHIVED']).optional(),
});

export type CreateInquiryInput      = z.infer<typeof CreateInquirySchema>;
export type CreateTicketInput       = z.infer<typeof CreateTicketSchema>;
export type AddTicketMessageInput   = z.infer<typeof AddTicketMessageSchema>;
export type InviteAdminInput        = z.infer<typeof InviteAdminSchema>;
export type AcceptAdminInviteInput  = z.infer<typeof AcceptAdminInviteSchema>;
export type CreateAnnouncementInput = z.infer<typeof CreateAnnouncementSchema>;