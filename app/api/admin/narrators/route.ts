import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { isAllowedAudioUrl, playableAudioUrl } from '@/lib/audio';
import { isAllowedImageUrl, playableImageUrl, withPlayableImageMany } from '@/lib/image';
import { prismaErrorMessage } from '@/lib/api-error';

const narratorSchema = z.object({
  name: z.string().trim().min(2).max(120),
  imageUrl: z.string().trim().min(1),
  voiceSampleUrl: z.string().trim().min(1),
  order: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

const narratorSelect = {
  id: true,
  name: true,
  imageUrl: true,
  voiceSampleUrl: true,
  order: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

async function playableNarrator<T extends { imageUrl: string; voiceSampleUrl: string }>(narrator: T) {
  const [imageUrl, voiceSampleUrl] = await Promise.all([
    playableImageUrl(narrator.imageUrl),
    playableAudioUrl(narrator.voiceSampleUrl),
  ]);
  return { ...narrator, imageUrl, voiceSampleUrl };
}

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const narrators = await prisma.narrator.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    select: narratorSelect,
  });
  const withImages = await withPlayableImageMany(narrators);
  return NextResponse.json({
    narrators: await Promise.all(
      withImages.map(async (narrator) => ({
        ...narrator,
        voiceSampleUrl: await playableAudioUrl(narrator.voiceSampleUrl),
      })),
    ),
  });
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

  const parsed = narratorSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'نام، تصویر و نمونه صدای راوی را کامل کنید.' }, { status: 400 });
  }
  if (!isAllowedImageUrl(parsed.data.imageUrl)) {
    return NextResponse.json({ error: 'آدرس تصویر راوی معتبر نیست.' }, { status: 400 });
  }
  if (!isAllowedAudioUrl(parsed.data.voiceSampleUrl)) {
    return NextResponse.json({ error: 'آدرس نمونه صوتی معتبر نیست.' }, { status: 400 });
  }

  try {
    let order = parsed.data.order;
    if (order == null) {
      const aggregate = await prisma.narrator.aggregate({ _max: { order: true } });
      order = (aggregate._max.order ?? -1) + 1;
    }
    const narrator = await prisma.narrator.create({
      data: {
        name: parsed.data.name,
        imageUrl: parsed.data.imageUrl,
        voiceSampleUrl: parsed.data.voiceSampleUrl,
        order,
        isActive: parsed.data.isActive ?? true,
      },
      select: narratorSelect,
    });
    return NextResponse.json({ narrator: await playableNarrator(narrator) }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: prismaErrorMessage(error, 'افزودن راوی انجام نشد.') },
      { status: 500 },
    );
  }
}
