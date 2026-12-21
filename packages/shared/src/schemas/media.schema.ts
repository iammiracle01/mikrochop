import { z } from 'zod';

export const MediaEntityTypeSchema = z.enum([
  'USER',
  'TENANT',
  'PRODUCT',
  'CATEGORY',
  'REVIEW',
  'INGREDIENT',
]);

export const ImagePurposeSchema = z.enum([
  'AVATAR',
  'LOGO',
  'COVER',
  'MAIN',
  'GALLERY',
  'ICON',
]);

export const GetUploadUrlSchema = z.object({
  folder: z.string().optional(),
  fileName: z.string().optional(),
  entityType: MediaEntityTypeSchema.optional(),
  entityId: z.cuid().optional(),
  // Folder hint for an entity that doesn't exist yet (e.g. new-product flow):
  // the client reserves the id up front so images land in the right per-entity
  // folder. Used ONLY for folder placement — never sets a DB foreign key.
  pendingEntityId: z.cuid().optional(),
  tenantId:   z.cuid().optional(),
  purpose: ImagePurposeSchema.optional().default('GALLERY'),
});

export const ConfirmUploadSchema = z.object({
  uploadIntent: z.string().min(1),

  fileId: z.string().min(1),
  url: z.url(),
  filePath: z.string().min(1),

  width: z.number().int().positive().optional().nullable(),
  height: z.number().int().positive().optional().nullable(),

  size: z.number().int().positive(),
  mimeType: z.string().min(1),

  purpose: ImagePurposeSchema.optional(),
  alt: z.string().optional(),

  entityType: MediaEntityTypeSchema.optional(),
  entityId: z.string().cuid().optional(),

  // Folder hint for a not-yet-created entity (mirrors GetUploadUrlSchema). Used
  // only to place the file; the DB foreign key stays null until the entity is
  // created and the images are attached.
  pendingEntityId: z.string().cuid().optional(),

  // Required when uploading for an entity that doesn't exist yet (e.g. new
  // product flow — `entityId` is undefined). The server uses this to verify
  // active tenant membership before saving the Image row.
  tenantId: z.string().cuid().optional(),

  sortOrder: z.number().int().min(0).optional().default(0),
});

export const ListMediaQuerySchema = z.object({
  entityType: MediaEntityTypeSchema.optional(),
  entityId: z.string().cuid().optional(),
  purpose: ImagePurposeSchema.optional(),
});

// Used to link a batch of already-uploaded images to an entity that didn't
// exist at upload time (e.g. new-product flow). Server enforces:
//   - caller must be active member of the entity's tenant
//   - each image must have been uploaded by the same user
//   - each image must not already be linked to a different entity
export const LinkMediaSchema = z.object({
  fileIds:    z.array(z.string().min(1)).min(1).max(50),
  entityType: MediaEntityTypeSchema,
  entityId:   z.string().cuid(),
});

export type MediaEntityType = z.infer<typeof MediaEntityTypeSchema>;
export type ImagePurpose = z.infer<typeof ImagePurposeSchema>;
export type GetUploadUrlInput = z.infer<typeof GetUploadUrlSchema>;
export type ConfirmUploadInput = z.infer<typeof ConfirmUploadSchema>;
export type ListMediaQueryInput = z.infer<typeof ListMediaQuerySchema>;
export type LinkMediaInput = z.infer<typeof LinkMediaSchema>;