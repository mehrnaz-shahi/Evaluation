import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import {
  getStage2Samples,
  listStage2AssignmentOptions,
  setStage2Assignments,
} from '@/lib/assignments';
import { withPlayableAudioMany } from '@/lib/audio';
import { STAGE2_SAMPLE_COUNT } from '@/lib/sample-stage';

export const runtime = 'nodejs';

async function findParticipant(id: string) {
  return prisma.participant.findFirst({
    where: { OR: [{ id }, { publicId: id.toUpperCase() }] },
    select: { id: true, publicId: true, name: true, username: true },
  });
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه کاربر معتبر نیست.' }, { status: 400 });

  const participant = await findParticipant(id);
  if (!participant) return NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404 });

  const [assigned, options] = await Promise.all([
    getStage2Samples(participant.id),
    listStage2AssignmentOptions(),
  ]);

  return NextResponse.json({
    participant,
    recommendedCount: STAGE2_SAMPLE_COUNT,
    assignedSampleIds: assigned.map((sample) => sample.id),
    assigned: await withPlayableAudioMany(assigned),
    options: await withPlayableAudioMany(options),
  });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه کاربر معتبر نیست.' }, { status: 400 });

  const participant = await findParticipant(id);
  if (!participant) return NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404 });

  let body: { sampleIds?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  if (!Array.isArray(body.sampleIds) || body.sampleIds.some((item) => typeof item !== 'string')) {
    return NextResponse.json({ error: 'لیست نمونه‌ها معتبر نیست.' }, { status: 400 });
  }

  try {
    const assigned = await setStage2Assignments(participant.id, body.sampleIds as string[]);
    return NextResponse.json({
      ok: true,
      assignedSampleIds: assigned.map((sample) => sample.id),
      assigned: await withPlayableAudioMany(assigned),
      message: assigned.length
        ? `${assigned.length} نمونه برای مرحله دوم این کاربر ذخیره شد.`
        : 'تخصیص مرحله دوم این کاربر پاک شد.',
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ذخیره تخصیص انجام نشد.' },
      { status: 400 },
    );
  }
}
