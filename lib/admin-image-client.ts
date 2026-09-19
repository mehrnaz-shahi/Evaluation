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
  return raw || 'بارگذاری تصویر انجام نشد.';
}

function imageFileName(file: File) {
  const extension = (file.name.split('.').pop() || 'png').toLowerCase();
  const ext = ['jpg', 'jpeg', 'png', 'webp'].includes(extension)
    ? extension === 'jpeg'
      ? 'jpg'
      : extension
    : 'png';
  const base = file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'narrator'}.${ext}`;
}

function imageContentType(file: File) {
  const mime = (file.type || '').split(';')[0].trim().toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg' || mime === 'image/png' || mime === 'image/webp') {
    return mime === 'image/jpg' ? 'image/jpeg' : mime;
  }
  const extension = (file.name.split('.').pop() || '').toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  return 'image/jpeg';
}

export async function storeNarratorImage(file: File) {
  if (!isLocalHost()) {
    const pathname = `images/narrators/${imageFileName(file)}`;
    const contentType = imageContentType(file);
    let lastError: unknown;

    for (const access of ['private', 'public'] as const) {
      for (const multipart of [false, true] as const) {
        try {
          const blob = await upload(pathname, file, {
            handleUploadUrl: '/api/admin/images/upload',
            access,
            multipart,
            contentType,
          });
          return blob.url;
        } catch (error) {
          lastError = error;
        }
      }
    }

    throw new Error(blobClientError(lastError));
  }

  const body = new FormData();
  body.set('image', file);
  const response = await fetch('/api/admin/images/local', { method: 'POST', body });
  const data = await response.json().catch(() => ({ error: '' }));
  if (!response.ok || typeof data.url !== 'string' || !data.url) {
    throw new Error(
      typeof data.error === 'string' && data.error
        ? data.error
        : 'بارگذاری تصویر انجام نشد.',
    );
  }
  return data.url;
}
