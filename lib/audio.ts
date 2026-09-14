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

export function audioMimeBase(mimeType = '') {
  return mimeType.split(';')[0].trim().toLowerCase();
}

export function audioExtension(fileName: string, mimeType = '') {
  const fromName = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (AUDIO_EXTENSIONS.has(fromName)) return fromName;
  const mime = audioMimeBase(mimeType);
  if (mime === 'audio/mpeg' || mime === 'audio/mp3') return 'mp3';
  if (mime === 'audio/wav' || mime === 'audio/x-wav') return 'wav';
  if (mime === 'audio/ogg') return 'ogg';
  if (mime === 'audio/mp4' || mime === 'audio/x-m4a') return 'm4a';
  if (mime === 'audio/aac') return 'aac';
  if (mime === 'audio/webm') return 'webm';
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

export function isPrivateBlobUrl(url: string) {
  try {
    return new URL(url).hostname.endsWith('.private.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

function blobPathname(url: string) {
  return decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));
}

const PLAYABLE_URL_MS = 6 * 24 * 60 * 60 * 1000;

export async function playableAudioUrl(audioUrl: string) {
  if (!isPrivateBlobUrl(audioUrl)) return audioUrl;
  try {
    const { issueSignedToken, presignUrl } = await import('@vercel/blob');
    const validUntil = Date.now() + PLAYABLE_URL_MS;
    const token = await issueSignedToken({
      pathname: blobPathname(audioUrl),
      operations: ['get'],
      validUntil,
    });
    const { presignedUrl } = await presignUrl(token, {
      operation: 'get',
      pathname: blobPathname(audioUrl),
      access: 'private',
      validUntil,
    });
    return presignedUrl;
  } catch {
    return audioUrl;
  }
}

export async function withPlayableAudio<T extends { audioUrl: string }>(sample: T): Promise<T> {
  return { ...sample, audioUrl: await playableAudioUrl(sample.audioUrl) };
}

export async function withPlayableAudioMany<T extends { audioUrl: string }>(samples: T[]): Promise<T[]> {
  const privateUrls = samples.filter((sample) => isPrivateBlobUrl(sample.audioUrl));
  if (privateUrls.length === 0) return samples;

  try {
    const { issueSignedToken, presignUrl } = await import('@vercel/blob');
    const validUntil = Date.now() + PLAYABLE_URL_MS;
    const token = await issueSignedToken({
      pathname: '*',
      operations: ['get'],
      validUntil,
    });
    return Promise.all(samples.map(async (sample) => {
      if (!isPrivateBlobUrl(sample.audioUrl)) return sample;
      const { presignedUrl } = await presignUrl(token, {
        operation: 'get',
        pathname: blobPathname(sample.audioUrl),
        access: 'private',
        validUntil,
      });
      return { ...sample, audioUrl: presignedUrl };
    }));
  } catch {
    return Promise.all(samples.map(withPlayableAudio));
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
  const mime = audioMimeBase(file.type);
  if (mime && mime !== 'application/octet-stream' && !AUDIO_MIME_TYPES.has(mime)) {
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

export async function saveVoiceRecording(file: File, slug: string) {
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL) {
    const mime = audioMimeBase(file.type) || 'audio/webm';
    const extension = audioExtension(file.name, file.type) || 'webm';
    if (file.size > MAX_AUDIO_BYTES) {
      throw new Error('حجم فایل صوتی نباید بیشتر از ۵۰ مگابایت باشد.');
    }
    if (mime !== 'application/octet-stream' && !AUDIO_MIME_TYPES.has(mime)) {
      throw new Error('فقط فایل‌های صوتی مجاز هستند.');
    }
    const { put } = await import('@vercel/blob');
    const pathname = `voices/${slug}.${extension}`;
    const body = Buffer.from(await file.arrayBuffer());
    let lastError: unknown;
    for (const access of ['private', 'public'] as const) {
      try {
        const blob = await put(pathname, body, {
          access,
          addRandomSuffix: true,
          contentType: mime,
        });
        return blob.url;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error ? lastError : new Error('بارگذاری فایل صوتی انجام نشد.');
  }

  return saveLocalAudioFile(file, slug);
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
