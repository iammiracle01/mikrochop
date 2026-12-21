import { z } from 'zod';

export const UpdateProfileSchema = z.object({
  firstName: z.string().min(1).max(50).trim().optional().describe('First name'),
  // Allow empty string so phone-first users can clear last name. Empty is stored as null.
  lastName:  z.string().max(50).trim().nullable().optional().describe('Last name'),
  phone:     z.string().regex(/^\+?[1-9]\d{7,14}$/).nullable().optional().describe('Phone number — changing this resets phone verification'),
  email:     z.email('Enter a valid email').max(254).nullable().optional().describe('Email — changing it requires re-verification'),
});

export const UpdateAvatarSchema = z.object({
  avatar: z.url('Avatar must be a valid URL').describe('Full CDN URL of the avatar image — upload via /media/upload-url first'),
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().describe('Current account password'),
  newPassword:     z.string().min(8).max(100).describe('New password — minimum 8 characters. All active sessions will be revoked.'),
});

export const CreateAddressSchema = z.object({
  label:        z.string().max(50).optional().describe('Friendly label e.g. Home, Work, Office'),
  street:       z.string().min(1).describe('Street address'),
  city:         z.string().min(1).describe('City name'),
  state:        z.string().optional().describe('State or province'),
  country:      z.string().min(2).max(3).describe('ISO 3166-1 alpha-2 country code e.g. NG, GH, US'),
  postalCode:   z.string().optional().describe('Postal or ZIP code'),
  latitude:     z.number().min(-90).max(90).optional().describe('GPS latitude'),
  longitude:    z.number().min(-180).max(180).optional().describe('GPS longitude'),
  instructions: z.string().max(280).optional().describe('Notes e.g. "Gate code 0421."'),
  isDefault:    z.boolean().optional().describe('Set as default address'),
});

export const UpdateAddressSchema = CreateAddressSchema.partial();

// ─── Favorites ────────────────────────────────────────────────────────────────

export const FavoriteTypeEnum = z.enum(['PLACE', 'DISH']);

export const AddFavoriteSchema = z.object({
  type:          FavoriteTypeEnum.describe('PLACE for tenants, DISH for products'),
  tenantId:      z.string().optional().describe('Tenant id — required when type=PLACE'),
  productId:     z.string().optional().describe('Product id — required when type=DISH'),
  snapshotName:  z.string().optional().describe('Display name captured at save time'),
  snapshotImage: z.url().optional().describe('Image URL captured at save time'),
}).refine(
  d => (d.type === 'PLACE' && !!d.tenantId) || (d.type === 'DISH' && !!d.productId),
  { message: 'tenantId is required for PLACE, productId for DISH', path: ['type'] },
);

// ─── Payment methods ──────────────────────────────────────────────────────────

export const PaymentMethodTypeEnum = z.enum(['CARD', 'BANK', 'WALLET', 'MOBILE_MONEY']);

export const AddPaymentMethodSchema = z.object({
  provider:         z.string().min(1).describe('Payment provider e.g. paystack, flutterwave'),
  providerId:       z.string().min(1).describe("Provider's authorization token / code — NEVER raw card data"),
  type:             PaymentMethodTypeEnum,
  brand:            z.string().optional().describe('visa | mastercard | verve'),
  last4:            z.string().regex(/^\d{4}$/).optional(),
  expMonth:         z.number().int().min(1).max(12).optional(),
  expYear:          z.number().int().min(2024).max(2099).optional(),
  walletLabel:      z.string().optional(),
  bankName:         z.string().optional(),
  bankAccountLast4: z.string().regex(/^\d{4}$/).optional(),
  holderName:       z.string().optional(),
  nickname:         z.string().max(50).optional(),
  isDefault:        z.boolean().optional(),
});

export const UpdatePaymentMethodSchema = z.object({
  nickname:  z.string().max(50).nullable().optional(),
  isDefault: z.boolean().optional(),
  isActive:  z.boolean().optional(),
});

// ─── Notification preferences ─────────────────────────────────────────────────

export const NotifChannelsSchema = z.object({
  push:  z.boolean(),
  email: z.boolean(),
  sms:   z.boolean(),
});

export const UpdateNotifPrefSchema = z.object({
  topics:            z.record(z.string(), NotifChannelsSchema).optional().describe('Map of topic → channel toggles'),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursStart:   z.string().regex(/^\d{2}:\d{2}$/).nullable().optional().describe('HH:MM 24-hour'),
  quietHoursEnd:     z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  quietHoursTz:      z.string().nullable().optional().describe('IANA timezone e.g. Africa/Lagos'),
});

export type UpdateProfileInput      = z.infer<typeof UpdateProfileSchema>;
export type UpdateAvatarInput       = z.infer<typeof UpdateAvatarSchema>;
export type ChangePasswordInput     = z.infer<typeof ChangePasswordSchema>;
export type CreateAddressInput      = z.infer<typeof CreateAddressSchema>;
export type UpdateAddressInput      = z.infer<typeof UpdateAddressSchema>;
export type AddFavoriteInput        = z.infer<typeof AddFavoriteSchema>;
export type AddPaymentMethodInput   = z.infer<typeof AddPaymentMethodSchema>;
export type UpdatePaymentMethodInput = z.infer<typeof UpdatePaymentMethodSchema>;
export type UpdateNotifPrefInput    = z.infer<typeof UpdateNotifPrefSchema>;