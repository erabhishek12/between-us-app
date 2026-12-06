/**
 * upload.ts — compress, then store, under a path the RLS policies accept.
 *
 * Two rules baked in here so callers cannot get them wrong:
 *
 *  1. Every path starts with the uploader's user id. The storage policies in
 *     0003 check `(storage.foldername(name))[1] = auth.uid()`, so a file put
 *     anywhere else is rejected by the database. Building paths by hand is
 *     therefore a bug waiting to happen — use these helpers.
 *
 *  2. Nothing uploads at full size. A modern phone photo is 4-8 MB, the
 *     memories bucket caps at 5 MB, and the whole project has 1 GB of free
 *     storage. Compressing to WebP at a sane dimension turns a 6 MB photo
 *     into roughly 200 KB, which is the difference between 160 photos and
 *     5,000 before the quota bites.
 *
 * Compression uses a canvas rather than a library: it is about forty lines,
 * has no dependency, and the browser codec is already there.
 */

import { requireSupabase } from './supabase';

export type Bucket = 'avatars' | 'memories' | 'drawings' | 'chat';

export interface CompressOptions {
  /** Longest edge in pixels. */
  maxEdge?: number;
  /** 0..1. WebP holds up well at 0.82. */
  quality?: number;
  /** Hard ceiling; quality steps down until the blob fits. */
  maxBytes?: number;
}

const PRESETS: Record<Bucket, Required<CompressOptions>> = {
  avatars:  { maxEdge: 512,  quality: 0.85, maxBytes: 2 * 1024 * 1024 },
  memories: { maxEdge: 1600, quality: 0.82, maxBytes: 5 * 1024 * 1024 },
  drawings: { maxEdge: 1200, quality: 0.88, maxBytes: 2 * 1024 * 1024 },
  /*
   * Chat photos are viewed on a phone screen inside a bubble, so 1280px is
   * already more than anyone sees. Being aggressive here matters: chat is
   * the highest-volume image path in the app, and every one of these is
   * deleted after 7 days anyway.
   */
  chat:     { maxEdge: 1280, quality: 0.78, maxBytes: 3 * 1024 * 1024 },
};

export interface UploadResult {
  path: string;
  bytes: number;
  width: number;
  height: number;
  /** What the original weighed, so callers can show the saving. */
  originalBytes: number;
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Not a readable image')); };
    img.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode the image'))),
      'image/webp',
      quality,
    );
  });
}

/**
 * Shrink and re-encode to WebP. Returns the blob plus its dimensions.
 * Steps quality down rather than failing if the first pass is too large.
 */
export async function compressImage(
  file: File | Blob,
  opts: CompressOptions = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  const { maxEdge = 1600, quality = 0.82, maxBytes = 5 * 1024 * 1024 } = opts;

  const img = await loadImage(file);
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  let q = quality;
  let blob = await toBlob(canvas, q);
  // Four attempts is plenty; beyond that the image is pathological.
  for (let i = 0; i < 4 && blob.size > maxBytes; i++) {
    q = Math.max(0.4, q - 0.15);
    blob = await toBlob(canvas, q);
  }

  return { blob, width: w, height: h };
}

/** Random-ish, sortable, filesystem-safe. */
function stamp(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Compress and upload. `subPath` is appended AFTER the mandatory user id
 * folder, so callers can group files (for example by memory id) without ever
 * being able to escape their own directory.
 */
export async function uploadImage(
  bucket: Bucket,
  file: File | Blob,
  subPath = '',
): Promise<UploadResult> {
  const sb = await requireSupabase();
  const { data: auth } = await sb.auth.getUser();
  const uid = auth?.user?.id;
  if (!uid) throw new Error('Sign in first');

  const preset = PRESETS[bucket];
  const { blob, width, height } = await compressImage(file, preset);

  const clean = subPath.replace(/^\/+|\/+$/g, '').replace(/[^\w/-]/g, '');
  const path = [uid, clean, `${stamp()}.webp`].filter(Boolean).join('/');

  const { error } = await sb.storage.from(bucket).upload(path, blob, {
    contentType: 'image/webp',
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(humaniseStorage(error.message));

  return {
    path,
    bytes: blob.size,
    width,
    height,
    originalBytes: file.size,
  };
}

/**
 * Private buckets need a signed URL. One hour is long enough to render a
 * timeline and short enough that a leaked link goes stale.
 */
export async function signedUrl(
  bucket: Bucket,
  path: string,
  seconds = 3600,
): Promise<string | null> {
  try {
    const sb = await requireSupabase();
    const { data } = await sb.storage.from(bucket).createSignedUrl(path, seconds);
    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
}

export async function removeFile(bucket: Bucket, path: string): Promise<void> {
  try {
    const sb = await requireSupabase();
    await sb.storage.from(bucket).remove([path]);
  } catch {
    // The row is already gone from the app's point of view; the hourly
    // orphan sweep in 0003 will collect the file.
  }
}

function humaniseStorage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('row-level security')) {
    return 'Upload was refused. Sign in again and retry.';
  }
  if (m.includes('exceeded') || m.includes('too large')) {
    return 'That image is too large even after compressing.';
  }
  if (m.includes('mime')) return 'That file type is not allowed.';
  if (m.includes('duplicate')) return 'That file already exists.';
  return message;
}
