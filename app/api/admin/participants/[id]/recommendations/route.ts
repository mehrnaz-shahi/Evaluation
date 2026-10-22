import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import {
  listActiveSuggestedBookOptions,
  listParticipantBookRecommendations,
  matchAssignedSuggestedBookIds,
  setParticipantBookRecommendations,
} from '@/lib/suggested-books';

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
    listParticipantBookRecommendations(participant.id),
    listActiveSuggestedBookOptions(),
  ]);

  return NextResponse.json({
    participant,
    assigned,
    options,
    assignedBookIds: matchAssignedSuggestedBookIds(assigned, options),
  });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه کاربر معتبر نیست.' }, { status: 400 });

  const participant = await findParticipant(id);
  if (!participant) return NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404 });

  let body: { bookIds?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  if (!Array.isArray(body.bookIds) || body.bookIds.some((item) => typeof item !== 'string')) {
    return NextResponse.json({ error: 'لیست کتاب‌ها معتبر نیست.' }, { status: 400 });
  }

  try {
    const assigned = await setParticipantBookRecommendations(
      participant.id,
      body.bookIds as string[],
    );
    return NextResponse.json({
      ok: true,
      assigned,
      assignedBookIds: body.bookIds,
      message: assigned.length
        ? `${assigned.length} کتاب پیشنهادی برای این کاربر ذخیره شد.`
        : 'کتاب‌های پیشنهادی این کاربر پاک شد.',
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'ذخیره تخصیص انجام نشد.' },
      { status: 400 },
    );
  }
}
