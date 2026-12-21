'use client';

import { useState } from 'react';
import { Image as ImageLucide, Star, X, Loader2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Section } from './edit-primitives';
import { ImageUploadDropzone } from '@/components/image-dropzone';
import { api } from '@/lib/api/client';
import { useUploadMedia } from '@/lib/hooks/use-media';
import { useTenantId } from '@/lib/hooks/use-dashboard';
import type { SavedMedia } from '@/lib/api/media';

interface Props {
  productId: string;
  images:    SavedMedia[];
  onChange:  (images: SavedMedia[]) => void;
}

export function EditMedia({ productId, images, onChange }: Props) {
  const tenantId    = useTenantId();
  const uploadMedia = useUploadMedia();

  const [activeIdx, setActiveIdx]           = useState(0);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [deletingId, setDeletingId]         = useState<string | null>(null);

  // ── Upload ──────────────────────────────────────────────────────────────

  const handleUpload = async (file: File) => {
    try {
      setUploadProgress(0);
      const result = await uploadMedia.mutateAsync({
        file,
        entityType: 'PRODUCT',
        entityId:   productId,              // product exists — attach immediately
        tenantId:   tenantId ?? undefined,
        purpose:    images.length === 0 ? 'MAIN' : 'GALLERY',
        sortOrder:  images.length,
        onProgress: (p) => setUploadProgress(p),
      });
      const next = [...images, result.media];
      onChange(next);
      setActiveIdx(next.length - 1);       // jump to newly uploaded image
      setUploadProgress(null);
    } catch (err) {
      console.error('Upload failed', err);
      setUploadProgress(null);
    }
  };

  // ── Remove ──────────────────────────────────────────────────────────────

  const handleRemove = async (fileId: string) => {
    const next = images.filter(x => x.fileId !== fileId);
    onChange(next);
    // Clamp activeIdx if we removed the last item
    if (activeIdx >= next.length) setActiveIdx(Math.max(0, next.length - 1));

    try {
      setDeletingId(fileId);
      await api.delete(`/media/${fileId}`);
    } catch (err) {
      console.error('Delete failed', err);
    } finally {
      setDeletingId(null);
    }
  };

  // ── Set main ────────────────────────────────────────────────────────────

  const handleSetMain = (fileId: string) => {
    onChange(images.map(img => ({
      ...img,
      purpose: img.fileId === fileId
        ? 'MAIN'
        : img.purpose === 'MAIN' ? 'GALLERY' : img.purpose,
    })));
  };

  const active = images[activeIdx];

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <Section
      icon={ImageLucide}
      iconCls="bg-info/8 text-info"
      title="Media"
      description="Product photos. The first image is used as the thumbnail."
    >
      <div className="space-y-3">

        {/* Main preview */}
        {active && (
          <div className="relative aspect-video rounded-xl overflow-hidden bg-sunken border border-border-subtle">
            <img src={active.url} alt={active.alt ?? ''} className="w-full h-full object-cover" loading="lazy" />
            {active.purpose === 'MAIN' && (
              <span className="absolute top-2 left-2 text-[9px] font-black text-white bg-action rounded-md px-2 py-1 uppercase tracking-wider flex items-center gap-1">
                <Star size={8} className="fill-current" /> Main
              </span>
            )}
            <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm text-white text-[10px] font-bold rounded-full px-2 py-0.5">
              {activeIdx + 1} / {images.length}
            </div>
          </div>
        )}

        {/* Thumbnails strip */}
        {images.length > 0 && (
          <div className="flex gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden pb-0.5">
            {images.map((img, i) => {
              const isDeleting = deletingId === img.fileId;
              return (
                <div key={img.fileId} className="relative shrink-0 group">
                  <button
                    onClick={() => setActiveIdx(i)}
                    className={cn(
                      'w-16 h-14 rounded-xl overflow-hidden border-2 transition-all block',
                      i === activeIdx
                        ? 'border-action ring-2 ring-action/20'
                        : 'border-transparent opacity-50 hover:opacity-80',
                    )}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>

                  {/* Set main — only shown on active non-main image */}
                  {i === activeIdx && img.purpose !== 'MAIN' && (
                    <button
                      onClick={() => handleSetMain(img.fileId)}
                      className="absolute bottom-0.5 left-0.5 right-0.5 text-[8px] font-bold bg-black/70 text-white rounded-md py-0.5 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-center"
                    >
                      Set main
                    </button>
                  )}

                  {/* Delete */}
                  <button
                    onClick={() => handleRemove(img.fileId)}
                    disabled={isDeleting}
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-critical text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50 z-10"
                  >
                    {isDeleting
                      ? <Loader2 size={8} className="animate-spin" />
                      : <X size={8} />}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Dropzone — always visible so you can always add more */}
        <ImageUploadDropzone
          value={null}
          disabled={uploadMedia.isPending}
          uploadProgress={uploadProgress}
          onChange={handleUpload}
        />

        <p className="text-[10px] text-text-disabled flex items-center gap-1">
          <Info size={10} /> PNG, JPG or WEBP · Max 5 MB each.
        </p>
      </div>
    </Section>
  );
}