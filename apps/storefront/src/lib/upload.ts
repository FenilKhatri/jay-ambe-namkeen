'use client';

import { UPLOAD_LIMITS, type ImageDTO } from '@jan/shared';
import { api, ApiError } from './api/client';

export type UploadScope = 'catalog' | 'content' | 'support' | 'review' | 'return' | 'avatar';

/** Client-side pre-checks for fast feedback; the API re-validates type, signature and size. */
export async function uploadImages(files: File[], scope: UploadScope): Promise<ImageDTO[]> {
  const allowed: readonly string[] = UPLOAD_LIMITS.imageMimeTypes;
  for (const f of files) {
    if (!allowed.includes(f.type)) throw new ApiError(415, 'UNSUPPORTED_MEDIA', `${f.name} is not a JPEG, PNG, WebP or AVIF image`);
    if (f.size > UPLOAD_LIMITS.maxImageBytes) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', `${f.name} is larger than 5 MB`);
  }
  const fd = new FormData();
  for (const f of files) fd.append('files', f);
  const res = await api<{ items: ImageDTO[] }>(`/uploads/images?scope=${scope}`, { method: 'POST', formData: fd });
  return res.items;
}
