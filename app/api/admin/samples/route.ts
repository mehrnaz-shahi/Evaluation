import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { prismaErrorMessage } from '@/lib/api-error';
import { isAllowedAudioUrl, withPlayableAudio, withPlayableAudioMany } from '@/lib/audio';
import { parseSampleStage } from '@/lib/sample-stage';

export const runtime = 'nodejs';

function makeSlug() {
  return `sample-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
}

const sampleSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  author: true,
  translator: true,
  narrator: true,
  coverImage: true,
  audioUrl: true,
  order: true,
  isActive: true,
  stage: true,
  createdAt: true,
  genre: { select: { id: true, name: true } },
  _count: { select: { evaluations: true } },
} as const;

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const [samples, genres] = await Promise.all([
    prisma.audiobookSample.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: sampleSelect,
    }),
    prisma.genre.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, _count: { select: { samples: true } } },
    }),
  ]);

  return NextResponse.json({ samples: await withPlayableAudioMany(samples), genres });
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  const body = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const title = String(body.title ?? '').trim();
  const genreId = String(body.genreId ?? '').trim();
  const description = String(body.description ?? '').trim();
  const author = String(body.author ?? '').trim();
  const translator = String(body.translator ?? '').trim();
  const narrator = String(body.narrator ?? '').trim();
  const audioUrl = String(body.audioUrl ?? '').trim();
  const orderRaw = String(body.order ?? '').trim();
  const stage = parseSampleStage(body.stage);

  if (title.length < 2 || title.length > 200) {
    return NextResponse.json({ error: 'عنوان نمونه باید بین ۲ تا ۲۰۰ حرف باشد.' }, { status: 400 });
  }
  const genre = await prisma.genre.findUnique({ where: { id: genreId }, select: { id: true } });
  if (!genre) {
    return NextResponse.json({ error: 'لطفاً یکی از ژانرهای تعریف‌شده را انتخاب کنید.' }, { status: 400 });
  }
  if (description.length > 2000) {
    return NextResponse.json({ error: 'توضیحات بیش از حد طولانی است.' }, { status: 400 });
  }
  if (!isAllowedAudioUrl(audioUrl)) {
    return NextResponse.json({ error: 'آدرس فایل صوتی معتبر نیست.' }, { status: 400 });
  }

  let order = Number.parseInt(orderRaw, 10);
  if (!Number.isInteger(order) || order < 0) {
    const maxOrder = await prisma.audiobookSample.aggregate({ _max: { order: true } });
    order = (maxOrder._max.order ?? 0) + 1;
  }

  try {
    const sample = await prisma.audiobookSample.create({
      data: {
        slug: makeSlug(),
        title,
        description: description || null,
        author: author || null,
        translator: translator || null,
        narrator: narrator || null,
        audioUrl,
        order,
        isActive: true,
        stage,
        genreId: genre.id,
      },
      select: sampleSelect,
    });

    return NextResponse.json({ sample: await withPlayableAudio(sample) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: prismaErrorMessage(error, 'افزودن نمونه انجام نشد.') }, { status: 500 });
  }
}
