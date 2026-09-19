import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { saveLocalNarratorImage } from '@/lib/image';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  if (process.env.VERCEL) {
    return NextResponse.json({ error: 'بارگذاری مستقیم تصویر روی Vercel پشتیبانی نمی‌شود.' }, { status: 400 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'فرم ارسال‌شده معتبر نیست.' }, { status: 400 });
  }

  const image = formData.get('image');
  if (!(image instanceof File) || image.size === 0) {
    return NextResponse.json({ error: 'تصویر را انتخاب کنید.' }, { status: 400 });
  }

  try {
    const slug = `narrator-${crypto.randomUUID().slice(0, 8)}`;
    const url = await saveLocalNarratorImage(image, slug);
    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'بارگذاری تصویر انجام نشد.' },
      { status: 400 },
    );
  }
}
