import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';
import { isPrivateBlobUrl, isVercelBlobUrl } from './audio';

export const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
export const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const PLAYABLE_URL_MS = 6 * 24 * 60 * 60 * 1000;

function imageMimeBase(mimeType = '') {
  return mimeType.split(';')[0].trim().toLowerCase();
}

function imageExtension(fileName: string, mimeType = '') {
  const fromName = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (IMAGE_EXTENSIONS.has(fromName)) return fromName === 'jpeg' ? 'jpg' : fromName;
  const mime = imageMimeBase(mimeType);
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return null;
}

function blobPathname(url: string) {
  return decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));
}

export function isAllowedImageUrl(url: string) {
  if (url.startsWith('/images/narrators/')) {
    const filename = path.basename(url);
    return (
      filename === url.slice('/images/narrators/'.length) &&
      IMAGE_EXTENSIONS.has(filename.split('.').pop()?.toLowerCase() ?? '')
    );
  }
  return isVercelBlobUrl(url);
}

export async function playableImageUrl(imageUrl: string) {
  if (!isPrivateBlobUrl(imageUrl)) return imageUrl;
  try {
    const { issueSignedToken, presignUrl } = await import('@vercel/blob');
    const validUntil = Date.now() + PLAYABLE_URL_MS;
    const token = await issueSignedToken({
      pathname: blobPathname(imageUrl),
      operations: ['get'],
      validUntil,
    });
    const { presignedUrl } = await presignUrl(token, {
      operation: 'get',
      pathname: blobPathname(imageUrl),
      access: 'private',
      validUntil,
    });
    return presignedUrl;
  } catch {
    return imageUrl;
  }
}

export async function withPlayableImageMany<T extends { imageUrl: string }>(items: T[]): Promise<T[]> {
  const privateUrls = items.filter((item) => isPrivateBlobUrl(item.imageUrl));
  if (privateUrls.length === 0) return items;

  try {
    const { issueSignedToken, presignUrl } = await import('@vercel/blob');
    const validUntil = Date.now() + PLAYABLE_URL_MS;
    const token = await issueSignedToken({
      pathname: '*',
      operations: ['get'],
      validUntil,
    });
    return Promise.all(items.map(async (item) => {
      if (!isPrivateBlobUrl(item.imageUrl)) return item;
      const { presignedUrl } = await presignUrl(token, {
        operation: 'get',
        pathname: blobPathname(item.imageUrl),
        access: 'private',
        validUntil,
      });
      return { ...item, imageUrl: presignedUrl };
    }));
  } catch {
    return Promise.all(
      items.map(async (item) => ({ ...item, imageUrl: await playableImageUrl(item.imageUrl) })),
    );
  }
}

export async function saveLocalNarratorImage(file: File, slug: string) {
  if (process.env.VERCEL) {
    throw new Error('ذخیره تصویر روی فایل‌سیستم Vercel ممکن نیست. یک Blob Store بسازید.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('حجم تصویر نباید بیشتر از ۸ مگابایت باشد.');
  }
  const mime = imageMimeBase(file.type);
  if (mime && mime !== 'application/octet-stream' && !IMAGE_MIME_TYPES.has(mime)) {
    throw new Error('فقط تصویر JPG، PNG یا WebP مجاز است.');
  }
  const extension = imageExtension(file.name, file.type);
  if (!extension) throw new Error('فرمت تصویر پشتیبانی نمی‌شود.');

  const filename = `${slug}-${Date.now().toString(36)}.${extension}`;
  const imageDir = path.join(process.cwd(), 'public', 'images', 'narrators');
  await mkdir(imageDir, { recursive: true });
  await writeFile(path.join(imageDir, filename), Buffer.from(await file.arrayBuffer()));
  return `/images/narrators/${filename}`;
}

export async function deleteStoredImage(imageUrl: string) {
  if (isVercelBlobUrl(imageUrl)) {
    const { del } = await import('@vercel/blob');
    try {
      await del(imageUrl);
    } catch {
      // The database update can continue if the blob is already gone.
    }
    return;
  }

  if (!imageUrl.startsWith('/images/narrators/')) return;
  const filename = path.basename(imageUrl);
  if (filename !== imageUrl.slice('/images/narrators/'.length)) return;
  try {
    await unlink(path.join(process.cwd(), 'public', 'images', 'narrators', filename));
  } catch {
    // The database update can continue if the local image is missing.
  }
}
