// app.constants.ts
export const APP_NAME = 'Mikrochop';

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5 MB
  ALLOWED_IMAGE_TYPES: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
  ] as const,
  MAX_IMAGES_PER_PRODUCT: 10,
  MAX_IMAGES_PER_REVIEW: 5,
} as const;


