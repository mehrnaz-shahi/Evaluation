import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, normalizeUsername } from '@/lib/password';
import { prismaErrorMessage } from '@/lib/api-error';
import { SIGNUP_OPEN, participantHomePath } from '@/lib/evaluation-flow';
import { PARTICIPANT_COOKIE, createUniqueProfileId, participantCookieOptions } from '@/lib/session';

export const runtime = 'nodejs';

const schema = z.object({
  username: z.string().trim().min(2).max(80),
  password: z.string().min(6).max(100),
  contactType: z.enum(['phone', 'email', 'telegram', 'whatsapp', 'other']),
  contactValue: z.string().trim().min(3).max(120),
});

export async function POST(request: NextRequest) {
  if (!SIGNUP_OPEN) {
    return NextResponse.json(
      { error: 'ثبت‌نام جدید غیرفعال است. فقط شرکت‌کنندگان قبلی می‌توانند وارد شوند.' },
      { status: 403 },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'اطلاعات ثبت‌نام معتبر نیست. نام کاربری و راه ارتباطی را بررسی کنید.' }, { status: 400 });
  }

  try {
    const username = normalizeUsername(parsed.data.username);

    const existing = await prisma.participant.findUnique({ where: { username }, select: { id: true } });
    if (existing) {
      return NextResponse.json({ error: 'این نام کاربری قبلاً ثبت شده است.' }, { status: 409 });
    }

    const participant = await prisma.participant.create({
      data: {
        publicId: await createUniqueProfileId(),
        name: username,
        username,
        passwordHash: hashPassword(parsed.data.password),
        passwordHint: null,
        contactType: parsed.data.contactType,
        contactValue: parsed.data.contactValue.trim(),
      },
      select: { publicId: true, name: true, username: true },
    });

    const response = NextResponse.json({
      profileId: participant.publicId,
      name: participant.name,
      username: participant.username,
      nextPath: participantHomePath(),
    }, { status: 201 });
    response.cookies.set(PARTICIPANT_COOKIE, participant.publicId, participantCookieOptions());
    return response;
  } catch (error) {
    console.error('register failed', error);
    return NextResponse.json({ error: prismaErrorMessage(error, 'ثبت‌نام انجام نشد.') }, { status: 500 });
  }
}
