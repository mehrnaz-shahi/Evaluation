import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { AUDIO_MIME_TYPES, MAX_AUDIO_BYTES } from '@/lib/audio';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: 'درخواست بارگذاری معتبر نیست.' }, { status: 400 });
  }

  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: [...AUDIO_MIME_TYPES, 'audio/*', 'application/octet-stream'],
        maximumSizeInBytes: MAX_AUDIO_BYTES,
        addRandomSuffix: true,
        allowOverwrite: false,
      }),
    });
    return NextResponse.json(json);
  } catch (error) {
    console.error('audio upload token failed', error);
    const message = error instanceof Error ? error.message : '';
    const needsStore = /token|credentials|blob store|BLOB_/i.test(message);
    return NextResponse.json(
      {
        error: needsStore
          ? 'بارگذاری فایل انجام نشد. در Vercel یک Blob Store بسازید و BLOB_READ_WRITE_TOKEN را تنظیم کنید.'
          : (message || 'بارگذاری فایل انجام نشد.'),
      },
      { status: 500 },
    );
  }
}
