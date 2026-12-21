import axios from 'axios';
import { api } from '@/lib/api/client';

export type MediaEntityType =
  | 'USER'
  | 'TENANT'
  | 'PRODUCT'
  | 'CATEGORY'
  | 'REVIEW'
  | 'INGREDIENT';

export type ImagePurpose =
  | 'AVATAR'
  | 'LOGO'
  | 'COVER'
  | 'MAIN'
  | 'GALLERY'
  | 'ICON';

export type GetUploadAuthInput = {
  fileName?: string;
  entityType?: MediaEntityType;
  entityId?: string;
  pendingEntityId?: string;
  tenantId?: string;
  purpose?: ImagePurpose;
};

export type ImageKitUploadAuth = {
  uploadUrl: string;
  publicKey: string;
  urlEndpoint?: string;
  token: string;
  expire: number;
  signature: string;
  folder: string;
  fileName?: string;
  uploadIntent: string;
  maxSize: number;
  allowedMimeTypes: string[];
};

export type ImageKitDirectUploadResponse = {
  fileId: string;
  name: string;
  url: string;
  filePath: string;
  size: number;
  width?: number;
  height?: number;
  thumbnailUrl?: string;
  fileType?: string;
};

export type ConfirmUploadInput = {
  uploadIntent: string;
  fileId: string;
  url: string;
  filePath: string;
  width?: number | null;
  height?: number | null;
  size: number;
  mimeType: string;
  purpose?: ImagePurpose;
  alt?: string;
  entityType?: MediaEntityType;
  entityId?: string;
  // Required when uploading before the entity exists (e.g. new-product flow).
  tenantId?: string;
  sortOrder?: number;
};

export type SavedMedia = {
  id: string;
  fileId: string;
  url: string;
  filePath: string;
  width?: number | null;
  height?: number | null;
  size: number;
  mimeType: string;
  purpose: ImagePurpose;
  sortOrder: number;
  alt?: string | null;
  createdAt: string;
};

export const CLIENT_IMAGE_MAX_SIZE = 5 * 1024 * 1024;

export const CLIENT_ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const IMAGE_ACCEPT = CLIENT_ALLOWED_IMAGE_TYPES.join(',');

export function validateImageFile(file: File) {
  if (!CLIENT_ALLOWED_IMAGE_TYPES.includes(file.type as any)) {
    throw new Error('Only JPG, PNG, WEBP, and GIF images are allowed.');
  }
  if (file.size > CLIENT_IMAGE_MAX_SIZE) {
    throw new Error('Image must be 5MB or less.');
  }
}

// Decode an image to something we can draw onto a canvas. Tries the fast
// createImageBitmap path, then falls back to an <img> element — some JPEGs
// (CMYK, odd metadata) fail createImageBitmap but decode fine as an <img>.
async function decodeImage(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup?: () => void;
} | null> {
  try {
    const bmp = await createImageBitmap(file);
    return {
      width: bmp.width,
      height: bmp.height,
      draw: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h),
      cleanup: () => bmp.close?.(),
    };
  } catch {
    /* fall through to <img> */
  }
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch {
    return null;
  }
}

// Downscale + re-encode an image in the browser before upload. This is the
// difference between a multi-MB photo and a few hundred KB on the wire — vital
// on slow uplinks where a large upload would otherwise time out or have its
// connection reset. Encodes to WebP (small, keeps transparency for logos) and
// escalates (smaller dimensions + lower quality) until under a target size, so
// even a huge source ends up small. GIFs are skipped (keep animation); any
// failure falls back to the original file.
export async function compressImage(
  file: File,
  opts?: { maxDim?: number; quality?: number; targetBytes?: number },
): Promise<File> {
  if (typeof document === 'undefined') return file;        // SSR guard
  if (file.type === 'image/gif') return file;              // keep animation
  if (!file.type.startsWith('image/')) return file;

  const targetBytes = opts?.targetBytes ?? 700 * 1024;
  let maxDim = opts?.maxDim ?? 1600;
  let quality = opts?.quality ?? 0.82;

  const source = await decodeImage(file);
  if (!source) return file;

  try {
    let best: Blob | null = null;

    for (let attempt = 0; attempt < 4; attempt++) {
      const scale = Math.min(1, maxDim / Math.max(source.width, source.height));
      const w = Math.max(1, Math.round(source.width * scale));
      const h = Math.max(1, Math.round(source.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      source.draw(ctx, w, h);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', quality),
      );
      if (!blob) break;
      best = blob;
      if (blob.size <= targetBytes) break;

      // Still too big — shrink dimensions and quality and try again.
      maxDim = Math.round(maxDim * 0.75);
      quality = Math.max(0.5, quality - 0.12);
    }

    source.cleanup?.();
    if (!best || best.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, '') + '.webp';
    return new File([best], name, { type: 'image/webp' });
  } catch {
    source.cleanup?.();
    return file;
  }
}

export async function getMediaUploadAuth(
  input: GetUploadAuthInput,
): Promise<ImageKitUploadAuth> {
  // Gateway now returns the auth object directly (no nested `data`)
  const { data } = await api.post<ImageKitUploadAuth>('/media/upload-url', input);
  return data;
}

export async function uploadToImageKit(params: {
  file: File;
  auth: ImageKitUploadAuth;
  onProgress?: (progress: number) => void;
}): Promise<ImageKitDirectUploadResponse> {
  const { file, auth, onProgress } = params;

  // Fresh FormData per attempt — axios consumes it on send.
  const buildForm = () => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('fileName', auth.fileName || file.name);
    fd.append('publicKey', auth.publicKey);
    fd.append('signature', auth.signature);
    fd.append('expire', String(auth.expire));
    fd.append('token', auth.token);
    fd.append('folder', auth.folder);
    fd.append('useUniqueFileName', 'true');
    return fd;
  };

  const MAX_ATTEMPTS = 3;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const { data } = await axios.post<ImageKitDirectUploadResponse>(
        auth.uploadUrl,
        buildForm(),
        {
          timeout: 45_000, // per attempt; we retry, so fail faster on a hang
          // Must stay false: ImageKit replies with `Access-Control-Allow-Origin: *`
          // and no allow-credentials, so a credentialed request would be blocked
          // by the browser and surface as a generic "Network Error".
          withCredentials: false,
          onUploadProgress: (event) => {
            if (!event.total || !onProgress) return;
            onProgress(Math.round((event.loaded * 100) / event.total));
          },
        },
      );
      return data;
    } catch (err) {
      // A real ImageKit rejection (has a response) is not retryable — surface it.
      if (axios.isAxiosError(err) && err.response) {
        const ikMsg =
          (err.response.data as any)?.message ?? (err.response.data as any)?.error;
        throw new Error(ikMsg ? `Image host: ${ikMsg}` : 'Image upload was rejected.');
      }

      // No response = connection reset/timeout/CORS. These are often transient
      // on flaky links, so retry a couple of times before giving up.
      if (attempt < MAX_ATTEMPTS) {
        if (onProgress) onProgress(0);
        await new Promise((r) => setTimeout(r, 700 * attempt));
        continue;
      }

      // Exhausted retries — flag as a reachability failure so the caller can
      // fall back to the gateway proxy.
      const e = new Error(
        "Couldn't reach the image host directly.",
      ) as Error & { reachability?: boolean };
      e.reachability = true;
      throw e;
    }
  }

  // Unreachable, but satisfies the type checker.
  throw new Error('Upload failed');
}

export async function confirmMediaUpload(
  input: ConfirmUploadInput,
): Promise<{ message: string; media: SavedMedia }> {
  const { data } = await api.post<{ message: string; media: SavedMedia }>(
    '/media/confirm',
    input,
  );
  return data;
}

// Link a batch of already-uploaded images to an entity that didn't exist
// when the upload happened. Used by the new-product flow: the page uploads
// images while the user fills the form (productId is still undefined at that
// point), then calls this after `createProduct` returns the new product id.
export async function linkMediaToEntity(input: {
  fileIds:    string[];
  entityType: MediaEntityType;
  entityId:   string;
}): Promise<{ success: boolean; linked: number }> {
  const { data } = await api.post<{ success: boolean; linked: number }>(
    '/media/link',
    input,
  );
  return data;
}

export async function uploadMediaDirect(params: {
  file: File;
  entityType: MediaEntityType;
  entityId?: string; // optional — new products don't have an ID yet
  pendingEntityId?: string; // client-reserved id for the folder, before the entity exists
  tenantId?: string;
  purpose: ImagePurpose;
  alt?: string;
  sortOrder?: number;
  onProgress?: (progress: number) => void;
}): Promise<{ uploaded: ImageKitDirectUploadResponse; media: SavedMedia }> {
  validateImageFile(params.file);

  // Shrink before upload so big photos don't crawl (or time out) on slow links.
  // Brand assets and avatars don't need full resolution, so cap them smaller.
  const maxDim =
    params.purpose === 'LOGO' ||
    params.purpose === 'AVATAR' ||
    params.purpose === 'ICON'
      ? 600
      : params.purpose === 'COVER'
        ? 1280
        : 1600;
  const file = await compressImage(params.file, { maxDim });

  const auth = await getMediaUploadAuth({
    fileName: file.name,
    entityType: params.entityType,
    entityId: params.entityId,
    pendingEntityId: params.pendingEntityId,
    tenantId:   params.tenantId,
    purpose: params.purpose,
  });

  if (auth.allowedMimeTypes?.length) {
    if (!auth.allowedMimeTypes.includes(file.type)) {
      throw new Error('Unsupported image type.');
    }
  }

  if (auth.maxSize && file.size > auth.maxSize) {
    throw new Error('Image is too large.');
  }

  let uploaded: ImageKitDirectUploadResponse;
  try {
    uploaded = await uploadToImageKit({
      file,
      auth,
      onProgress: params.onProgress,
    });
  } catch (err) {
    // If the browser simply couldn't reach ImageKit (CORS/connection reset/
    // timeout — common on flaky links), upload through our gateway instead,
    // which uploads to ImageKit server-side. Real rejections are rethrown.
    if ((err as { reachability?: boolean })?.reachability) {
      return uploadViaGateway({ ...params, file });
    }
    throw err;
  }

  const confirmed = await confirmMediaUpload({
    uploadIntent: auth.uploadIntent,
    fileId: uploaded.fileId,
    url: uploaded.url,
    filePath: uploaded.filePath,
    width: uploaded.width ?? null,
    height: uploaded.height ?? null,
    size: uploaded.size ?? file.size,
    mimeType: file.type,
    entityType: params.entityType,
    entityId: params.entityId,   // undefined is fine — gateway schema has it optional
    tenantId: params.tenantId,   // required when entityId is undefined (e.g. new-product flow)
    purpose: params.purpose,
    alt: params.alt,
    sortOrder: params.sortOrder ?? 0,
  });

  return {
    uploaded,
    media: confirmed.media,
  };
}

// Read a File into a base64 string (no data: prefix). Chunked to avoid blowing
// the call stack on large arrays.
async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

// Server-side upload fallback: send the (already compressed) file to our gateway
// as base64 JSON, and it uploads to ImageKit server-side and saves the record.
// The browser only talks to our own server, so this sidesteps browser→ImageKit
// network issues (CORS, connection resets, etc.). Sent as JSON rather than
// multipart because the gateway runs on Fastify (no multipart parser).
export async function uploadViaGateway(params: {
  file: File;
  entityType: MediaEntityType;
  entityId?: string;
  pendingEntityId?: string;
  tenantId?: string;
  purpose: ImagePurpose;
  alt?: string;
  sortOrder?: number;
}): Promise<{ uploaded: ImageKitDirectUploadResponse; media: SavedMedia }> {
  const fileBase64 = await fileToBase64(params.file);

  const { data } = await api.post<{ message: string; media: SavedMedia }>(
    '/media/upload',
    {
      fileBase64,
      fileName:   params.file.name,
      mimeType:   params.file.type,
      size:       params.file.size,
      entityType: params.entityType,
      entityId:   params.entityId,
      pendingEntityId: params.pendingEntityId,
      tenantId:   params.tenantId,
      purpose:    params.purpose,
      alt:        params.alt,
      sortOrder:  params.sortOrder ?? 0,
    },
    { timeout: 120_000 },
  );

  return { uploaded: {} as ImageKitDirectUploadResponse, media: data.media };
}

export function uploadProductImage(params: {
  file: File;
  productId?: string; // optional for new products
  purpose?: 'MAIN' | 'GALLERY';
  alt?: string;
  sortOrder?: number;
  onProgress?: (progress: number) => void;
}) {
  return uploadMediaDirect({
    file: params.file,
    entityType: 'PRODUCT',
    entityId: params.productId, // may be undefined
    purpose: params.purpose ?? 'MAIN',
    alt: params.alt,
    sortOrder: params.sortOrder,
    onProgress: params.onProgress,
  });
}