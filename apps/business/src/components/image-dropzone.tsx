'use client';

import { useCallback, useRef, useState } from 'react';
import { Upload, ImageIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { validateImageFile, CLIENT_ALLOWED_IMAGE_TYPES } from '@/lib/api/media';

const ACCEPT_MIME = CLIENT_ALLOWED_IMAGE_TYPES as readonly string[];

export type ImageUploadDropzoneProps = {
  /** Pass `null` — we don't preview locally, the parent holds SavedMedia */
  value: null;
  onChange: (file: File) => void;
  disabled?: boolean;
  uploadProgress?: number | null;
  maxSize?: number;
};

export function ImageUploadDropzone({
  onChange,
  disabled,
  uploadProgress = null,
  maxSize = 5 * 1024 * 1024,
}: ImageUploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isUploading = uploadProgress !== null;
  const isDisabled = disabled || isUploading;

  const handleFile = useCallback(
    (file: File | undefined) => {
      setError(null);
      if (!file) return;
      try {
        validateImageFile(file);
        if (file.size > maxSize) {
          throw new Error('Image must be 5MB or less.');
        }
        onChange(file);
      } catch (err: any) {
        setError(err.message ?? 'Invalid file');
      }
    },
    [onChange, maxSize],
  );

  // ── Drag handlers ────────────────────────────────────────────────────────

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDisabled) setIsDragOver(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (isDisabled) return;
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    // reset so same file can be re-selected
    e.target.value = '';
  };

  const openPicker = () => {
    if (!isDisabled) inputRef.current?.click();
  };

  return (
    <div className="space-y-2">
      {/* Drop zone */}
      <div
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label="Upload image"
        onClick={openPicker}
        onKeyDown={(e) => e.key === 'Enter' && openPicker()}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          'relative flex min-h-40 cursor-pointer flex-col items-center justify-center',
          'rounded-2xl border-2 border-dashed transition-all select-none',
          // states
          isDragOver && !isDisabled
            ? 'scale-[1.005] border-text-primary/40 bg-hover'
            : 'border-border-subtle bg-card hover:bg-hover/40 hover:border-text-primary/20',
          isDisabled && 'pointer-events-none opacity-60',
          error && 'border-critical bg-critical/5',
        )}
      >
        {/* Hidden native input */}
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept={ACCEPT_MIME.join(',')}
          tabIndex={-1}
          disabled={isDisabled}
          onChange={onInputChange}
        />

        {/* Upload progress overlay */}
        {isUploading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-background/85 backdrop-blur-sm">
            <Loader2 size={24} className="animate-spin text-text-primary" />
            <div className="w-2/3 max-w-48">
              <Progress value={uploadProgress} className="h-1" />
            </div>
            <p className="text-[11.5px] font-semibold text-text-secondary tabular-nums">
              Uploading {uploadProgress}%
            </p>
          </div>
        )}

        {/* Idle / drag content */}
        {isDragOver ? (
          <div className="flex flex-col items-center gap-2.5 text-text-primary pointer-events-none">
            <Upload size={22} strokeWidth={1.75} />
            <p className="text-[13px] font-semibold">Drop to upload</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-text-tertiary pointer-events-none">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-border-default">
              <ImageIcon size={16} strokeWidth={1.75} />
            </div>
            <p className="text-[13px] font-semibold text-text-secondary">
              Drop an image here or <span className="text-text-primary underline underline-offset-2">browse</span>
            </p>
            <p className="text-[11px] text-text-disabled">JPG, PNG, WEBP · max 5MB</p>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <p className="text-[11.5px] text-critical font-medium">{error}</p>
      )}
    </div>
  );
}