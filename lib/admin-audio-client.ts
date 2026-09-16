import { upload } from '@vercel/blob/client';

function isLocalHost() {
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}

function blobClientError(error: unknown) {
  const raw = error instanceof Error ? error.message : '';
  const jsonStart = raw.indexOf('{');
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart)) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) return parsed.error;
    } catch {
      // Fall through to the generic message.
    }
  }
  if (raw.includes('ENOENT') || raw.includes('/var/task')) {
    return 'ذخیره فایل روی سرور Vercel ممکن نیست. یک Blob Store بسازید و دوباره دیپلوی کنید.';
  }
  if (/public access on a private store|private access on a public store|400/i.test(raw)) {
    return 'بارگذاری با سطح دسترسی فروشگاه Blob هم‌خوان نیست. فایل را دوباره اضافه کنید.';
  }
  return raw || 'بارگذاری فایل صوتی انجام نشد.';
}

function audioFileName(file: File) {
  const extension = (file.name.split('.').pop() || 'mp3').toLowerCase();
  const ext = ['mp3', 'wav', 'ogg', 'm4a', 'webm', 'aac'].includes(extension) ? extension : 'mp3';
  const base = file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'sample'}.${ext}`;
}

export async function storeAudio(file: File) {
  if (!isLocalHost()) {
    const pathname = `audio/${audioFileName(file)}`;
    const options = {
      handleUploadUrl: '/api/admin/audio/upload',
      multipart: true,
      contentType: file.type || undefined,
    } as const;
    let lastError: unknown;
    for (const access of ['private', 'public'] as const) {
      try {
        const blob = await upload(pathname, file, { ...options, access });
        return blob.url;
      } catch (error) {
        lastError = error;
      }
    }
    throw new Error(blobClientError(lastError));
  }

  const body = new FormData();
  body.set('audio', file);
  const res = await fetch('/api/admin/audio/local', { method: 'POST', body });
  const data = await res.json().catch(() => ({ error: '' }));
  if (!res.ok || typeof data.url !== 'string' || !data.url) {
    throw new Error(typeof data.error === 'string' && data.error ? data.error : 'بارگذاری فایل صوتی انجام نشد.');
  }
  return data.url;
}
