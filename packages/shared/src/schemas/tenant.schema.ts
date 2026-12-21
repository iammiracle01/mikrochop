
import { z } from 'zod';

export const CreateTenantSchema = z.object({
  name:         z.string().min(1).max(100).trim().describe('Business display name'),
  slug:         z.string().min(2).max(60).regex(/^[a-z0-9-]+$/).describe('URL-friendly identifier — used as slug.mikrochop.com. Lowercase, numbers and hyphens only. Cannot be changed after creation.'),
  businessType: z.enum(['RESTAURANT','CAFE','BAKERY','BAR','FOOD_TRUCK','CLOUD_KITCHEN','CATERING','OTHER']).optional().describe('Type of food business'),
  description:  z.string().max(500).optional().describe('Short business description shown on storefront'),
  email:        z.email().optional().describe('Business contact email'),
  phone:        z.string().optional().describe('Business phone number'),
  website:      z.url().optional().describe('Business website URL'),
  country:      z.string().default('NG').describe('ISO country code — determines default currency and locale'),
  timezone:     z.string().default('Africa/Lagos').describe('IANA timezone identifier e.g. Africa/Lagos, America/New_York'),
  currency:     z.string().default('NGN').describe('ISO 4217 currency code e.g. NGN, GHS, USD'),
});

export const CheckSlugSchema = z.object({
  slug: z.string().min(2).max(60).regex(/^[a-z0-9-]+$/).describe('Slug to check availability for'),
});

export const UpdateTenantProfileSchema = z.object({
  name:        z.string().min(1).max(100).trim().optional().describe('Business display name'),
  description: z.string().max(500).optional().describe('Short business description'),
  email:       z.email().optional().describe('Business contact email'),
  phone:       z.string().optional().describe('Business phone number'),
  website:     z.url().optional().describe('Business website URL'),
  whatsapp:    z.string().optional().describe('WhatsApp number for orders/enquiries'),
  instagram:   z.string().optional().describe('Instagram handle or URL'),
  street:      z.string().optional().describe('Street address'),
  landmark:    z.string().optional().describe('Nearby landmark to help customers find you'),
  city:        z.string().optional().describe('City'),
  state:       z.string().optional().describe('State or province'),
  country:     z.string().optional().describe('ISO country code'),
  timezone:    z.string().optional().describe('IANA timezone identifier'),
  latitude:    z.number().min(-90).max(90).optional().describe('Latitude for the storefront map pin'),
  longitude:   z.number().min(-180).max(180).optional().describe('Longitude for the storefront map pin'),
  businessRegNumber: z.string().optional().describe('Business registration number (e.g. CAC)'),
  taxId:             z.string().optional().describe('Tax Identification Number (TIN)'),
});

export const UpdateTenantBrandingSchema = z.object({
  logo:       z.url().optional().describe('Brand logo URL — upload via /media/upload-url first. Shown in navbar, receipts and emails.'),
  coverImage: z.url().optional().describe('Storefront hero banner URL — what customers see first on the public storefront.'),
});

// A single opening period within a day, e.g. { open: "09:00", close: "22:00" }.
const OpeningPeriodSchema = z.object({
  open:  z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM 24-hour time'),
  close: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM 24-hour time'),
});

// Per-day opening hours. An empty array means closed that day. Multiple
// periods support split shifts (e.g. lunch then dinner).
export const OpeningHoursSchema = z.object({
  mon: z.array(OpeningPeriodSchema).optional(),
  tue: z.array(OpeningPeriodSchema).optional(),
  wed: z.array(OpeningPeriodSchema).optional(),
  thu: z.array(OpeningPeriodSchema).optional(),
  fri: z.array(OpeningPeriodSchema).optional(),
  sat: z.array(OpeningPeriodSchema).optional(),
  sun: z.array(OpeningPeriodSchema).optional(),
});

export const UpdateTenantSettingsSchema = z.object({
  currency:       z.string().length(3).optional().describe('ISO 4217 currency code e.g. NGN'),

  // Order types
  enableDineIn:   z.boolean().optional().describe('Allow dine-in orders'),
  enableTakeaway: z.boolean().optional().describe('Allow takeaway orders'),
  // Availability
  openingHours:      OpeningHoursSchema.optional().describe('Per-day opening hours'),
  isAcceptingOrders: z.boolean().optional().describe('Master switch to pause new orders without changing hours'),

  // Ordering limits
  minOrderAmount: z.number().min(0).optional().describe('Minimum order subtotal required to checkout'),

  // Fulfillment
  avgPrepMinutes: z.number().int().min(0).optional().describe('Typical kitchen prep time in minutes'),

  // Tax & charges
  taxRate:           z.number().min(0).max(100).optional().describe('Tax percentage applied at checkout, e.g. 7.5'),
  serviceChargeRate: z.number().min(0).max(100).optional().describe('Service charge percentage'),
  packagingFee:      z.number().min(0).optional().describe('Flat packaging fee per order'),

  // Storefront
  announcement: z.string().max(280).optional().describe('Short notice banner shown on the storefront'),

  // Marketplace visibility — owner can take the store live or hide it. Cannot
  // set SUSPENDED here (platform-only).
  status: z.enum(['ACTIVE', 'INACTIVE']).optional().describe('Whether the store is visible in the marketplace'),
});

export type CreateTenantInput         = z.infer<typeof CreateTenantSchema>;
export type UpdateTenantProfileInput  = z.infer<typeof UpdateTenantProfileSchema>;
export type UpdateTenantBrandingInput = z.infer<typeof UpdateTenantBrandingSchema>;
export type UpdateTenantSettingsInput = z.infer<typeof UpdateTenantSettingsSchema>;
export type OpeningHours              = z.infer<typeof OpeningHoursSchema>;