// lib/hooks/use-product-images.ts
import { useMediaList } from './use-media';
import type { SavedMedia } from '@/lib/api/media';

/**
 * Fetches SavedMedia[] for a product from the media service.
 * Falls back to a legacy imageUrl string if no media records exist.
 */
export function useProductImages(
  productId: string | undefined,
  fallbackUrl?: string | null,
): {
  images:    SavedMedia[];
  urls:      string[];
  isLoading: boolean;
} {
  const { data, isLoading } = useMediaList({
    entityType: 'PRODUCT',
    entityId:   productId,
  });

  // If media service returned records, use them sorted by sortOrder
  if (data && data.length > 0) {
    const sorted = [...data].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return {
      images:    sorted,
      urls:      sorted.map(img => img.url),
      isLoading: false,
    };
  }

  // Fallback to legacy imageUrl on the product record
  if (!isLoading && fallbackUrl) {
    const fallback: SavedMedia = {
      id:        'fallback',
      fileId:    'fallback',
      url:       fallbackUrl,
      filePath:  '',
      size:      0,
      mimeType:  'image/jpeg',
      purpose:   'MAIN',
      sortOrder: 0,
      createdAt: '',
    };
    return { images: [fallback], urls: [fallbackUrl], isLoading: false };
  }

  return { images: [], urls: [], isLoading };
}