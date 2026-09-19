import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { deleteStoredAudio, isAllowedAudioUrl, playableAudioUrl } from '@/lib/audio';
import { deleteStoredImage, isAllowedImageUrl, playableImageUrl } from '@/lib/image';
import { prismaErrorMessage } from '@/lib/api-error';

const updateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  imageUrl: z.string().trim().optional(),
  voiceSampleUrl: z.string().trim().optional(),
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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const current = await prisma.narrator.findUnique({
    where: { id },
    select: { id: true, imageUrl: true, voiceSampleUrl: true },
  });
  if (!current) return NextResponse.json({ error: 'راوی پیدا نشد.' }, { status: 404 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'اطلاعات راوی معتبر نیست.' }, { status: 400 });
  }

  const imageUrl = parsed.data.imageUrl || current.imageUrl;
  const voiceSampleUrl = parsed.data.voiceSampleUrl || current.voiceSampleUrl;
  if (parsed.data.imageUrl && !isAllowedImageUrl(parsed.data.imageUrl)) {
    return NextResponse.json({ error: 'آدرس تصویر راوی معتبر نیست.' }, { status: 400 });
  }
  if (parsed.data.voiceSampleUrl && !isAllowedAudioUrl(parsed.data.voiceSampleUrl)) {
    return NextResponse.json({ error: 'آدرس نمونه صوتی معتبر نیست.' }, { status: 400 });
  }

  try {
    const narrator = await prisma.narrator.update({
      where: { id },
      data: {
        name: parsed.data.name,
        imageUrl,
        voiceSampleUrl,
        order: parsed.data.order,
        isActive: parsed.data.isActive,
      },
      select: narratorSelect,
    });

    await Promise.all([
      imageUrl !== current.imageUrl ? deleteStoredImage(current.imageUrl) : Promise.resolve(),
      voiceSampleUrl !== current.voiceSampleUrl
        ? deleteStoredAudio(current.voiceSampleUrl)
        : Promise.resolve(),
    ]);
    return NextResponse.json({
      narrator: await playableNarrator(narrator),
    });
  } catch (error) {
    return NextResponse.json(
      { error: prismaErrorMessage(error, 'ویرایش راوی انجام نشد.') },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const narrator = await prisma.narrator.findUnique({
    where: { id },
    select: { id: true, imageUrl: true, voiceSampleUrl: true },
  });
  if (!narrator) return NextResponse.json({ error: 'راوی پیدا نشد.' }, { status: 404 });

  await prisma.narrator.delete({ where: { id } });
  await Promise.all([
    deleteStoredImage(narrator.imageUrl),
    deleteStoredAudio(narrator.voiceSampleUrl),
  ]);
  return NextResponse.json({ ok: true, id });
}
