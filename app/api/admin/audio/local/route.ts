import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { saveLocalAudioFile } from '@/lib/audio';

export const runtime = 'nodejs';

function makeSlug() {
  return `sample-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  if (process.env.VERCEL) {
    return NextResponse.json({ error: 'بارگذاری مستقیم فایل روی Vercel پشتیبانی نمی‌شود.' }, { status: 400 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'فرم ارسال‌شده معتبر نیست.' }, { status: 400 });
  }

  const audio = formData.get('audio');
  if (!(audio instanceof File) || audio.size === 0) {
    return NextResponse.json({ error: 'فایل صوتی را انتخاب کنید.' }, { status: 400 });
  }

  try {
    const url = await saveLocalAudioFile(audio, makeSlug());
    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'بارگذاری فایل انجام نشد.' }, { status: 400 });
  }
}
