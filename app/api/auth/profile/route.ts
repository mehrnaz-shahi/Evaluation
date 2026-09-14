import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireParticipant } from '@/lib/session';

const schema = z.object({
  age: z.number().int().min(10).max(99),
  audiobooksListened: z.number().int().min(0).max(999),
  favoriteGenre: z.string().trim().min(2).max(80),
  gender: z.enum(['female', 'male', 'prefer_not']),
});

export async function POST(request: NextRequest) {
  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'اطلاعات واردشده معتبر نیست.' }, { status: 400 });
  }

  await prisma.participant.update({
    where: { id: participant.id },
    data: parsed.data,
  });

  return NextResponse.json({ ok: true });
}
