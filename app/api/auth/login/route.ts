import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { normalizeUsername, verifyPassword } from '@/lib/password';
import { prismaErrorMessage } from '@/lib/api-error';
import { resolveParticipantHomePath } from '@/lib/participant-home';
import { PARTICIPANT_COOKIE, participantCookieOptions } from '@/lib/session';

export const runtime = 'nodejs';

const schema = z.object({
  username: z.string().trim().min(2).max(80),
  password: z.string().min(1).max(100),
});

export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'نام کاربری یا رمز عبور معتبر نیست.' }, { status: 400 });
  }

  try {
    const username = normalizeUsername(parsed.data.username);
    const participant = await prisma.participant.findUnique({
      where: { username },
      select: { id: true, publicId: true, name: true, username: true, passwordHash: true },
    });

    if (!participant || !participant.passwordHash || !verifyPassword(parsed.data.password, participant.passwordHash)) {
      return NextResponse.json({ error: 'نام کاربری یا رمز عبور نادرست است.' }, { status: 401 });
    }

    const nextPath = await resolveParticipantHomePath(participant.id);
    const response = NextResponse.json({
      profileId: participant.publicId,
      name: participant.name,
      username: participant.username,
      nextPath,
    });
    response.cookies.set(PARTICIPANT_COOKIE, participant.publicId, participantCookieOptions());
    return response;
  } catch (error) {
    console.error('login failed', error);
    return NextResponse.json({ error: prismaErrorMessage(error, 'ورود انجام نشد.') }, { status: 500 });
  }
}
