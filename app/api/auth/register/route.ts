import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { PARTICIPANT_COOKIE, createUniqueProfileId, participantCookieOptions } from '@/lib/session';

const schema = z.object({
  name: z.string().trim().min(2, 'نام خیلی کوتاه است.').max(80),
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
    return NextResponse.json({ error: 'نام واردشده معتبر نیست.' }, { status: 400 });
  }

  const participant = await prisma.participant.create({
    data: {
      publicId: await createUniqueProfileId(),
      name: parsed.data.name,
    },
    select: { id: true, publicId: true, name: true },
  });

  const response = NextResponse.json({
    profileId: participant.publicId,
    name: participant.name,
  }, { status: 201 });
  response.cookies.set(PARTICIPANT_COOKIE, participant.publicId, participantCookieOptions());
  return response;
}
