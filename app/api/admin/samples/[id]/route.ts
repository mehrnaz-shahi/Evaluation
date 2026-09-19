import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { prismaErrorMessage } from '@/lib/api-error';
import { deleteStoredAudio, isAllowedAudioUrl, withPlayableAudio } from '@/lib/audio';
import { parseSampleStage } from '@/lib/sample-stage';

export const runtime = 'nodejs';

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

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const sample = await prisma.audiobookSample.findUnique({
    where: { id },
    select: {
      ...sampleSelect,
      updatedAt: true,
      evaluations: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          participant: { select: { username: true, name: true, publicId: true } },
        },
      },
    },
  });
  if (!sample) return NextResponse.json({ error: 'نمونه صوتی پیدا نشد.' }, { status: 404 });
  return NextResponse.json({ sample: await withPlayableAudio(sample) });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const current = await prisma.audiobookSample.findUnique({
    where: { id },
    select: { id: true, audioUrl: true },
  });
  if (!current) return NextResponse.json({ error: 'نمونه صوتی پیدا نشد.' }, { status: 404 });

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
  const nextAudioUrl = String(body.audioUrl ?? '').trim();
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

  let audioUrl = current.audioUrl;
  if (nextAudioUrl) {
    if (!isAllowedAudioUrl(nextAudioUrl)) {
      return NextResponse.json({ error: 'آدرس فایل صوتی معتبر نیست.' }, { status: 400 });
    }
    audioUrl = nextAudioUrl;
  }

  try {
    const sample = await prisma.audiobookSample.update({
      where: { id: current.id },
      data: {
        title,
        description: description || null,
        author: author || null,
        translator: translator || null,
        narrator: narrator || null,
        genreId: genre.id,
        audioUrl,
        stage,
      },
      select: sampleSelect,
    });

    if (audioUrl !== current.audioUrl) {
      await deleteStoredAudio(current.audioUrl);
    }

    return NextResponse.json({ sample: await withPlayableAudio(sample) });
  } catch (error) {
    return NextResponse.json({ error: prismaErrorMessage(error, 'ویرایش نمونه انجام نشد.') }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه نمونه معتبر نیست.' }, { status: 400 });

  const sample = await prisma.audiobookSample.findUnique({
    where: { id },
    select: { id: true, audioUrl: true },
  });
  if (!sample) return NextResponse.json({ error: 'نمونه صوتی پیدا نشد.' }, { status: 404 });

  await prisma.audiobookSample.delete({ where: { id: sample.id } });
  await deleteStoredAudio(sample.audioUrl);

  return NextResponse.json({ ok: true, id: sample.id });
}
