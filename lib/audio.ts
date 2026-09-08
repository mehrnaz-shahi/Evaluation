import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';

export const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'ogg', 'm4a', 'webm', 'aac']);
export const AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/webm',
]);
export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;

export function audioExtension(fileName: string, mimeType = '') {
  const fromName = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (AUDIO_EXTENSIONS.has(fromName)) return fromName;
  if (mimeType === 'audio/mpeg' || mimeType === 'audio/mp3') return 'mp3';
  if (mimeType === 'audio/wav' || mimeType === 'audio/x-wav') return 'wav';
  if (mimeType === 'audio/ogg') return 'ogg';
  if (mimeType === 'audio/mp4' || mimeType === 'audio/x-m4a') return 'm4a';
  if (mimeType === 'audio/aac') return 'aac';
  if (mimeType === 'audio/webm') return 'webm';
  return null;
}

export function isVercelBlobUrl(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

export function isAllowedAudioUrl(url: string) {
  if (url.startsWith('/audio/')) {
    const filename = path.basename(url);
    return filename === url.slice('/audio/'.length) && AUDIO_EXTENSIONS.has(filename.split('.').pop()?.toLowerCase() ?? '');
  }
  return isVercelBlobUrl(url);
}

function localAudioPath(audioUrl: string) {
  if (!audioUrl.startsWith('/audio/')) return null;
  const filename = path.basename(audioUrl);
  if (filename !== audioUrl.slice('/audio/'.length)) return null;
  return path.join(process.cwd(), 'public', 'audio', filename);
}

export async function saveLocalAudioFile(file: File, slug: string) {
  if (process.env.VERCEL) {
    throw new Error('ذخیره فایل روی فایل‌سیستم Vercel ممکن نیست. یک Blob Store بسازید.');
  }
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error('حجم فایل صوتی نباید بیشتر از ۵۰ مگابایت باشد.');
  }
  if (file.type && file.type !== 'application/octet-stream' && !AUDIO_MIME_TYPES.has(file.type)) {
    throw new Error('فقط فایل‌های صوتی مجاز هستند.');
  }
  const extension = audioExtension(file.name, file.type);
  if (!extension) throw new Error('فرمت فایل صوتی پشتیبانی نمی‌شود.');
  const filename = `${slug}-${Date.now().toString(36)}.${extension}`;
  const audioDir = path.join(process.cwd(), 'public', 'audio');
  try {
    await mkdir(audioDir, { recursive: true });
    await writeFile(path.join(audioDir, filename), Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    const text = error instanceof Error ? error.message : '';
    if (code === 'ENOENT' || code === 'EROFS' || text.includes('/var/task')) {
      throw new Error('ذخیره فایل روی فایل‌سیستم Vercel ممکن نیست. یک Blob Store بسازید.');
    }
    throw error;
  }
  return `/audio/${filename}`;
}

export async function deleteStoredAudio(audioUrl: string) {
  if (isVercelBlobUrl(audioUrl)) {
    const { del } = await import('@vercel/blob');
    try {
      await del(audioUrl);
    } catch {
      // Keep going even if the blob is already gone.
    }
    return;
  }

  const filePath = localAudioPath(audioUrl);
  if (!filePath) return;
  try {
    await unlink(filePath);
  } catch {
    // The database row can still be updated/removed if the file is missing.
  }
}
