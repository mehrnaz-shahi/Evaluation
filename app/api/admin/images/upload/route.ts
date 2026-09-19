import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from '@/lib/image';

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
        allowedContentTypes: [
          ...IMAGE_MIME_TYPES,
          'image/jpg',
          'image/*',
          'application/octet-stream',
        ],
        maximumSizeInBytes: MAX_IMAGE_BYTES,
        addRandomSuffix: true,
        allowOverwrite: false,
      }),
    });
    return NextResponse.json(json);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    return NextResponse.json(
      { error: message || 'بارگذاری تصویر انجام نشد. تنظیمات Blob Store را بررسی کنید.' },
      { status: 500 },
    );
  }
}
