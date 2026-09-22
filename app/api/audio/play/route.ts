import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { fetchPrivateAudioBlob, isPrivateBlobUrl, isVercelBlobUrl } from '@/lib/audio';
import { ADMIN_COOKIE, isValidAdminToken } from '@/lib/admin';
import { PARTICIPANT_COOKIE } from '@/lib/session';

export const runtime = 'nodejs';

async function canPlayAudio() {
  const jar = await cookies();
  if (isValidAdminToken(jar.get(ADMIN_COOKIE)?.value)) return true;
  return Boolean(jar.get(PARTICIPANT_COOKIE)?.value?.trim());
}

export async function GET(request: NextRequest) {
  if (!(await canPlayAudio())) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز است.' }, { status: 401 });
  }

  const raw = request.nextUrl.searchParams.get('u')?.trim() || '';
  if (!raw || !isVercelBlobUrl(raw)) {
    return NextResponse.json({ error: 'آدرس فایل صوتی معتبر نیست.' }, { status: 400 });
  }

  if (!isPrivateBlobUrl(raw)) {
    return NextResponse.redirect(raw, 302);
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return NextResponse.json(
      {
        error:
          'برای پخش فایل‌های خصوصی Blob در محیط لوکال، BLOB_READ_WRITE_TOKEN را در .env.local تنظیم کنید.',
      },
      { status: 503 },
    );
  }

  const range = request.headers.get('range');
  const blob = await fetchPrivateAudioBlob(raw, range);
  if (!blob?.stream) {
    return NextResponse.json(
      { error: 'دریافت فایل صوتی از Blob انجام نشد. توکن یا دسترسی فروشگاه را بررسی کنید.' },
      { status: 502 },
    );
  }

  const headers = new Headers();
  const passThrough = [
    'content-type',
    'content-length',
    'content-range',
    'accept-ranges',
    'etag',
    'last-modified',
    'cache-control',
    'content-disposition',
  ];
  for (const key of passThrough) {
    const value = blob.headers.get(key);
    if (value) headers.set(key, value);
  }
  if (!headers.has('content-type')) headers.set('content-type', 'audio/mpeg');
  if (!headers.has('accept-ranges')) headers.set('accept-ranges', 'bytes');
  headers.set('cache-control', 'private, max-age=3600');

  const hasRange = Boolean(range && headers.has('content-range'));
  return new NextResponse(blob.stream, {
    status: hasRange ? 206 : blob.statusCode || 200,
    headers,
  });
}
