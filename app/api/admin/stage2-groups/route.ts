import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { isAllowedAudioUrl } from '@/lib/audio';
import { prisma } from '@/lib/prisma';
import { createStage2Group, listStage2Groups, withPlayableGroupAudioMany } from '@/lib/stage2-groups';

export const runtime = 'nodejs';

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const [groups, genres] = await Promise.all([
    listStage2Groups(),
    prisma.genre.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({
    groups: await withPlayableGroupAudioMany(groups),
    genres,
  });
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  const title = String(body.title ?? '').trim();
  const genreId = String(body.genreId ?? '').trim();
  const freeAudioUrl = String(body.freeAudioUrl ?? '').trim();
  const premiumAudioUrl = String(body.premiumAudioUrl ?? '').trim();
  const description = String(body.description ?? '').trim();
  const author = String(body.author ?? '').trim();
  const narrator = String(body.narrator ?? '').trim();

  if (!title || !genreId || !freeAudioUrl || !premiumAudioUrl) {
    return NextResponse.json({ error: 'عنوان، ژانر و هر دو فایل رایگان و ویژه الزامی هستند.' }, { status: 400 });
  }
  if (!isAllowedAudioUrl(freeAudioUrl) || !isAllowedAudioUrl(premiumAudioUrl)) {
    return NextResponse.json({ error: 'آدرس فایل صوتی معتبر نیست.' }, { status: 400 });
  }

  try {
    const group = await createStage2Group({
      title,
      genreId,
      freeAudioUrl,
      premiumAudioUrl,
      description,
      author,
      narrator,
    });
    const [playable] = await withPlayableGroupAudioMany([group]);
    return NextResponse.json({ group: playable }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ایجاد گروه انجام نشد.' },
      { status: 400 },
    );
  }
}
