import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { PROFILE_SETUP_COOKIE, participantCookieOptions, requireParticipant } from '@/lib/session';

const schema = z.object({
  age: z.union([z.number().int().min(10).max(99), z.null()]).optional(),
  audiobooksListened: z.union([z.number().int().min(0).max(999), z.null()]).optional(),
  favoriteGenre: z.string().trim().max(80).optional().nullable(),
  gender: z.union([z.enum(['female', 'male', 'prefer_not']), z.literal(''), z.null()]).optional(),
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

  const favoriteGenre = parsed.data.favoriteGenre?.trim() || null;
  const gender = parsed.data.gender || null;

  await prisma.participant.update({
    where: { id: participant.id },
    data: {
      age: parsed.data.age ?? null,
      audiobooksListened: parsed.data.audiobooksListened ?? null,
      favoriteGenre,
      gender,
    },
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(PROFILE_SETUP_COOKIE, participant.publicId, participantCookieOptions());
  return response;
}
