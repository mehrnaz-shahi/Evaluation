import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { withPlayableAudioMany } from '@/lib/audio';
import {
  createStage2Group,
  listStage2Groups,
  listStage2SampleOptions,
  withPlayableGroupAudioMany,
} from '@/lib/stage2-groups';

export const runtime = 'nodejs';

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const [groups, samples] = await Promise.all([listStage2Groups(), listStage2SampleOptions()]);

  return NextResponse.json({
    groups: await withPlayableGroupAudioMany(groups),
    samples: await withPlayableAudioMany(samples),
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
  const author = String(body.author ?? '').trim();
  const freeSampleId = String(body.freeSampleId ?? '').trim();
  const premiumSampleId = String(body.premiumSampleId ?? '').trim();

  if (!title || !freeSampleId || !premiumSampleId) {
    return NextResponse.json(
      { error: 'نام کتاب و انتخاب هر دو نسخه الزامی است.' },
      { status: 400 },
    );
  }

  try {
    const group = await createStage2Group({
      title,
      author,
      freeSampleId,
      premiumSampleId,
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
