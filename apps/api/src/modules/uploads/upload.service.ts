import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { fileTypeFromBuffer } from 'file-type';
import type { Types } from 'mongoose';
import { UPLOAD_LIMITS } from '@jan/shared';
import { env } from '../../config/env';
import { AppError, badRequest } from '../../lib/errors';
import { Upload, type IUpload } from '../../models/catalog';

export const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

if (env.STORAGE_DRIVER === 'cloudinary') {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };

/**
 * Validates the real file type from its magic bytes — the client-declared MIME type and
 * filename are ignored entirely.
 */
export async function detectImage(buffer: Buffer): Promise<{ mime: string; ext: string }> {
  const type = await fileTypeFromBuffer(buffer);
  const allowed: readonly string[] = UPLOAD_LIMITS.imageMimeTypes;
  if (!type || !allowed.includes(type.mime)) {
    throw new AppError('UNSUPPORTED_MEDIA', 'Only JPEG, PNG, WebP or AVIF images are allowed');
  }
  return { mime: type.mime, ext: EXT[type.mime] ?? type.ext };
}

async function storeCloudinary(buffer: Buffer, scope: IUpload['scope']): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.CLOUDINARY_FOLDER}/${scope}`,
        resource_type: 'image',
        allowed_formats: ['jpg', 'png', 'webp', 'avif'],
        public_id: randomUUID(),
        overwrite: false,
      },
      (err, result) => {
        if (err || !result) return reject(new AppError('SERVICE_UNAVAILABLE', 'Image upload failed. Please try again.'));
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });
}

async function storeLocal(buffer: Buffer, scope: IUpload['scope'], ext: string): Promise<{ url: string; publicId: string }> {
  const dir = path.join(LOCAL_UPLOAD_DIR, scope);
  await mkdir(dir, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  await writeFile(path.join(dir, name), buffer, { flag: 'wx' });
  return { url: `/uploads/${scope}/${name}`, publicId: `${scope}/${name}` };
}

export async function storeImage(ownerId: Types.ObjectId, scope: IUpload['scope'], buffer: Buffer): Promise<IUpload> {
  if (buffer.length === 0) throw badRequest('The file is empty');
  if (buffer.length > UPLOAD_LIMITS.maxImageBytes) throw new AppError('PAYLOAD_TOO_LARGE', 'Images must be 5 MB or smaller');
  const { mime, ext } = await detectImage(buffer);
  const stored = env.STORAGE_DRIVER === 'cloudinary' ? await storeCloudinary(buffer, scope) : await storeLocal(buffer, scope, ext);
  const doc = await Upload.create({ ownerId, scope, url: stored.url, publicId: stored.publicId, bytes: buffer.length, mime });
  return doc.toObject<IUpload>();
}

/** Every attachment URL must be an upload made by this same user. */
export async function assertOwnedUploads(ownerId: Types.ObjectId, urls: string[]): Promise<void> {
  if (urls.length === 0) return;
  const unique = [...new Set(urls)];
  const count = await Upload.countDocuments({ ownerId, url: { $in: unique } });
  if (count !== unique.length) throw badRequest('One or more attachments are invalid. Please upload them again.');
}

/**
 * Admin content images must be uploads made through this API (by any admin) or images
 * already stored on the record being edited.
 */
export async function assertKnownImages(urls: string[], alreadyOnRecord: string[] = []): Promise<void> {
  // Static design assets bundled with the storefront (/images/...) are part of the deployed app.
  const pending = [...new Set(urls)].filter((u) => !alreadyOnRecord.includes(u) && !/^\/images\/[\w\-./]+$/.test(u));
  if (pending.length === 0) return;
  const count = await Upload.countDocuments({ url: { $in: pending }, scope: { $in: ['catalog', 'content'] } });
  if (count !== pending.length) throw badRequest('Images must be uploaded through the dashboard');
}
