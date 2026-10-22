import { useRef, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { ApiError } from '../services/api';
import { Card, CardHeader, cn } from './ui';

export interface MediaEntry {
  /** Client-side key (entries without `id` are new uploads/URLs). */
  key: string;
  /** Existing ProductImage id (edit mode). Absent for new media. */
  id?: string;
  /** IMAGE or VIDEO - determines how the entry is stored and displayed. */
  kind: 'IMAGE' | 'VIDEO';
  url: string;
  alt: string;
  colorName: string;
  uploading: boolean;
  progress: number;
  error: string | null;
  /** Cloudinary asset metadata (persisted with the product). */
  publicId: string | null;
  format: string | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
}

let keyCounter = 0;
const nextKey = () => 'media-' + ++keyCounter;

export const mediaEntry = (fields: Partial<MediaEntry> = {}): MediaEntry => ({
  key: nextKey(),
  kind: 'IMAGE',
  url: '',
  alt: '',
  colorName: '',
  uploading: false,
  progress: 0,
  error: null,
  publicId: null,
  format: null,
  width: null,
  height: null,
  durationSeconds: null,
  ...fields,
});

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

const inputCls = 'mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900';

const storageNotConfiguredMessage =
  'Media storage is not configured on the server yet. Ask the site administrator to set the Cloudinary environment variables on the backend service and restart/redeploy it.';

const uploadErrorMessage = (err: unknown): string =>
  err instanceof ApiError
    ? err.code === 'STORAGE_NOT_CONFIGURED'
      ? storageNotConfiguredMessage
      : err.message
    : 'Upload failed. Please try again.';

/**
 * Admin product media manager: upload images AND videos from the computer
 * (multi-select + drag-and-drop in one operation), live progress, image
 * thumbnails and muted video previews, a clear media-type label, reorder,
 * primary-image designation (first image), per-item removal, and an optional
 * add-by-URL fallback for existing hosted images.
 *
 * Images: JPEG/PNG/WebP up to 5 MB. Videos: MP4/WebM/MOV up to 100 MB.
 * Validation happens client-side here and again server-side (magic bytes,
 * per-type size limits, ADMIN role).
 */
export function MediaManager({
  entries,
  setEntries,
}: {
  entries: MediaEntry[];
  setEntries: (updater: (prev: MediaEntry[]) => MediaEntry[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [topError, setTopError] = useState<string | null>(null);

  const uploadFile = (file: File) => {
    const isVideo = file.type.startsWith('video/');
    if (isVideo) {
      if (!VIDEO_TYPES.includes(file.type)) {
        setTopError(`“${file.name}” is not an MP4, WebM or MOV video.`);
        return;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        setTopError(`“${file.name}” is larger than the 100 MB video limit.`);
        return;
      }
    } else {
      if (!IMAGE_TYPES.includes(file.type)) {
        setTopError(`“${file.name}” is not a JPEG, PNG or WebP image (nor a supported video file).`);
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setTopError(`“${file.name}” is larger than the 5 MB image limit.`);
        return;
      }
    }
    setTopError(null);
    const key = nextKey();
    const kind: 'IMAGE' | 'VIDEO' = isVideo ? 'VIDEO' : 'IMAGE';
    setEntries((prev) => [...prev, mediaEntry({ key, kind, uploading: true })]);
    const onProgress = (loaded: number, total: number) => {
      const progress = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
      setEntries((prev) => prev.map((e) => (e.key === key ? { ...e, progress } : e)));
    };
    const upload = isVideo ? adminApi.products.uploadVideo(file, onProgress) : adminApi.products.uploadImage(file, onProgress);
    upload
      .then((res) => {
        setEntries((prev) =>
          prev.map((e) =>
            e.key === key
              ? {
                  ...e,
                  url: res.url,
                  uploading: false,
                  progress: 100,
                  publicId: res.publicId ?? null,
                  format: res.format ?? null,
                  width: res.width ?? null,
                  height: res.height ?? null,
                  durationSeconds: res.durationSeconds ?? null,
                }
              : e,
          ),
        );
      })
      .catch((err) => {
        setEntries((prev) => prev.map((e) => (e.key === key ? { ...e, uploading: false, error: uploadErrorMessage(err) } : e)));
      });
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach(uploadFile);
  };

  const move = (idx: number, dir: -1 | 1) =>
    setEntries((prev) => {
      const j = idx + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });

  const remove = (key: string) => setEntries((prev) => prev.filter((e) => e.key !== key));

  const addUrl = () => {
    const u = urlDraft.trim();
    if (!/^https:\/\//.test(u)) {
      setTopError('Image URLs must be valid https URLs.');
      return;
    }
    setTopError(null);
    setEntries((prev) => [...prev, mediaEntry({ url: u, kind: 'IMAGE' })]);
    setUrlDraft('');
  };

  // The primary product image is the FIRST image (videos never become primary).
  const firstImageKey = entries.find((e) => e.kind === 'IMAGE')?.key;

  return (
    <Card className="p-5">
      <CardHeader
        title="Media (Images & Videos)"
        action={
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
          >
            ⬆ Upload Media
          </button>
        }
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <p className="mt-3 text-xs text-neutral-500">
        Select or drop images and videos together in one operation. The first <strong>image</strong> is the primary
        image used on product cards. Images: JPEG, PNG or WebP, max 5 MB each. Videos: MP4, WebM or MOV, max 100 MB each.
      </p>

      <div
        role="button"
        tabIndex={0}
        onClick={() => fileRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          'mt-3 cursor-pointer rounded-md border border-dashed px-4 py-6 text-center text-sm',
          dragOver ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-300 text-neutral-500',
        )}
      >
        Drop images or videos here, or click to browse your computer.
      </div>

      {topError && <div className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{topError}</div>}

      {entries.length > 0 && (
        <div className="mt-4 space-y-4">
          {entries.map((entry, idx) => {
            const isVideo = entry.kind === 'VIDEO';
            return (
              <div key={entry.key} className="flex gap-3 rounded-md border border-neutral-200 p-3">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-md bg-neutral-100">
                  {entry.uploading ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1">
                      <div className="text-xs text-neutral-500">{entry.progress}%</div>
                      <div className="h-1 w-16 overflow-hidden rounded bg-neutral-200">
                        <div className="h-full bg-neutral-900 transition-all" style={{ width: `${entry.progress}%` }} />
                      </div>
                    </div>
                  ) : entry.url ? (
                    isVideo ? (
                      <video
                        src={entry.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img src={entry.url} alt={entry.alt || 'Product image'} className="h-full w-full object-cover" />
                    )
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                      No media
                    </div>
                  )}
                  {!entry.uploading && entry.url && entry.key === firstImageKey && (
                    <span className="absolute left-1 top-1 rounded bg-neutral-900 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">
                      Primary
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {entry.uploading ? (
                    <p className="text-sm text-neutral-500">Uploading {isVideo ? 'video' : 'image'}…</p>
                  ) : entry.error ? (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm text-red-600">{entry.error}</p>
                      <button type="button" onClick={() => remove(entry.key)} className="text-sm text-neutral-500 hover:text-neutral-900">
                        Dismiss
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide',
                            isVideo ? 'bg-indigo-100 text-indigo-700' : 'bg-neutral-100 text-neutral-600',
                          )}
                        >
                          {isVideo ? '▶ Video' : 'Image'}
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => move(idx, -1)}
                            className="rounded border border-neutral-300 px-2 py-0.5 text-xs disabled:opacity-30"
                            title="Move towards primary"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            disabled={idx === entries.length - 1}
                            onClick={() => move(idx, 1)}
                            className="rounded border border-neutral-300 px-2 py-0.5 text-xs disabled:opacity-30"
                            title="Move away from primary"
                          >
                            →
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(entry.key)}
                          className="rounded border border-red-200 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50"
                          title="Remove media item"
                        >
                          ✕ Remove
                        </button>
                        {entry.id && <span className="text-[10px] uppercase tracking-wide text-neutral-400">Existing</span>}
                        {isVideo && entry.durationSeconds != null && (
                          <span className="text-[10px] text-neutral-400">{entry.durationSeconds}s</span>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          value={entry.alt}
                          onChange={(e) => setEntries((prev) => prev.map((m) => (m.key === entry.key ? { ...m, alt: e.target.value } : m)))}
                          placeholder="Alt text"
                          className={inputCls}
                        />
                        <input
                          value={entry.colorName}
                          onChange={(e) => setEntries((prev) => prev.map((m) => (m.key === entry.key ? { ...m, colorName: e.target.value } : m)))}
                          placeholder={isVideo ? 'Colour name (optional, rarely used for videos)' : 'Colour name (optional)'}
                          className={inputCls}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <label className="flex-1 text-xs text-neutral-500">
          Or paste an existing image URL (images only)
          <input
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addUrl();
              }
            }}
            placeholder="https://…"
            className={inputCls}
          />
        </label>
        <button
          type="button"
          onClick={addUrl}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-50"
        >
          Add URL
        </button>
      </div>
    </Card>
  );
}
