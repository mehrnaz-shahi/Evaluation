import { upload } from '@vercel/blob/client';

function isLocalHost() {
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}

function imageFileName(file: File) {
  const extension = (file.name.split('.').pop() || 'png').toLowerCase();
  const ext = ['jpg', 'jpeg', 'png', 'webp'].includes(extension) ? extension : 'png';
  const base = file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'narrator'}.${ext}`;
}

export async function storeNarratorImage(file: File) {
  if (!isLocalHost()) {
    const blob = await upload(`images/narrators/${imageFileName(file)}`, file, {
      handleUploadUrl: '/api/admin/images/upload',
      access: 'public',
      multipart: true,
      contentType: file.type || undefined,
    });
    return blob.url;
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
