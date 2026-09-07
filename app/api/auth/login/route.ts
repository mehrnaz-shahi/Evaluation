import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { PARTICIPANT_COOKIE, participantCookieOptions } from '@/lib/session';

const schema = z.object({
  profileId: z.string().trim().min(4).max(40),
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
    return NextResponse.json({ error: 'شناسه پروفایل معتبر نیست.' }, { status: 400 });
  }

  const publicId = parsed.data.profileId.replace(/\s+/g, '').toUpperCase();
  const participant = await prisma.participant.findUnique({
    where: { publicId },
    select: { publicId: true, name: true },
  });
  if (!participant || !participant.name.trim()) {
    return NextResponse.json({ error: 'پروفایلی با این شناسه پیدا نشد.' }, { status: 404 });
  }

  const response = NextResponse.json({
    profileId: participant.publicId,
    name: participant.name,
  });
  response.cookies.set(PARTICIPANT_COOKIE, participant.publicId, participantCookieOptions());
  return response;
}
