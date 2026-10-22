import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { STAGE2_SAMPLE_COUNT } from '@/lib/sample-stage';
import {
  getAssignedStage2Groups,
  listActiveStage2Groups,
  setStage2GroupAssignments,
  withPlayableGroupAudioMany,
} from '@/lib/stage2-groups';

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
    getAssignedStage2Groups(participant.id),
    listActiveStage2Groups(),
  ]);

  return NextResponse.json({
    participant,
    recommendedCount: STAGE2_SAMPLE_COUNT,
    assignedGroupIds: assigned.map((group) => group.id),
    assigned: await withPlayableGroupAudioMany(assigned),
    options: await withPlayableGroupAudioMany(options),
  });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه کاربر معتبر نیست.' }, { status: 400 });

  const participant = await findParticipant(id);
  if (!participant) return NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404 });

  let body: { groupIds?: unknown; sampleIds?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  const rawIds = body.groupIds ?? body.sampleIds;
  if (!Array.isArray(rawIds) || rawIds.some((item) => typeof item !== 'string')) {
    return NextResponse.json({ error: 'لیست گروه‌ها معتبر نیست.' }, { status: 400 });
  }

  try {
    const assigned = await setStage2GroupAssignments(participant.id, rawIds as string[]);
    return NextResponse.json({
      ok: true,
      assignedGroupIds: assigned.map((group) => group.id),
      assigned: await withPlayableGroupAudioMany(assigned),
      message: assigned.length
        ? `${assigned.length} گروه مقایسه برای مرحله دوم این کاربر ذخیره شد.`
        : 'تخصیص مرحله دوم این کاربر پاک شد.',
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ذخیره تخصیص انجام نشد.' },
      { status: 400 },
    );
  }
}
