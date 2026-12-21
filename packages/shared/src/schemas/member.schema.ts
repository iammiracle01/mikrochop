import { z } from 'zod';

export const InviteMemberSchema = z.object({
  email:    z.email(),
  role:     z.enum(['OWNER','ADMIN','MANAGER','CASHIER','KITCHEN','STAFF']).default('STAFF'),
  position: z.string().max(100).optional(),
});

// Directly create a teammate with a login account (owner/admin fills this in).
// password is optional — when omitted the gateway generates a temporary one and
// returns it so the owner can hand it over. OWNER is intentionally excluded —
// ownership transfer is a separate, deliberate action.
export const CreateMemberSchema = z.object({
  firstName: z.string().min(1).max(60).trim(),
  lastName:  z.string().max(60).trim().optional(),
  email:     z.email(),
  phone:     z.string().max(30).optional(),
  role:      z.enum(['ADMIN','MANAGER','CASHIER','KITCHEN','STAFF']).default('STAFF'),
  position:  z.string().max(100).optional(),
  password:  z.string().min(8).max(72).optional(),
});

export const UpdateMemberSchema = z.object({
  role:       z.enum(['OWNER','ADMIN','MANAGER','CASHIER','KITCHEN','STAFF']).optional(),
  position:   z.string().max(100).optional(),
  status:     z.enum(['ACTIVE','INACTIVE','ON_LEAVE','TERMINATED']).optional(),
  hourlyRate: z.number().positive().optional(),
  notes:      z.string().optional(),
});

export const CreateShiftSchema = z.object({
  memberId:       z.cuid(),
  scheduledStart: z.iso.datetime(),
  scheduledEnd:   z.iso.datetime(),
  notes:          z.string().optional(),
});

export const UpdateShiftSchema = CreateShiftSchema.partial().omit({ memberId: true });

export const ClockOutSchema = z.object({
  breakMinutes: z.number().int().min(0).optional().default(0),
});

export type InviteMemberInput = z.infer<typeof InviteMemberSchema>;
export type CreateMemberInput = z.infer<typeof CreateMemberSchema>;
export type UpdateMemberInput = z.infer<typeof UpdateMemberSchema>;
export type CreateShiftInput  = z.infer<typeof CreateShiftSchema>;
export type UpdateShiftInput  = z.infer<typeof UpdateShiftSchema>;