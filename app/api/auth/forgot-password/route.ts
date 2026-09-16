import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, normalizeContact, normalizeUsername } from '@/lib/password';
import { prismaErrorMessage } from '@/lib/api-error';

export const runtime = 'nodejs';

const schema = z.object({
  username: z.string().trim().min(2).max(80),
  contactValue: z.string().trim().min(3).max(120),
  password: z.string().min(6).max(100),
});

export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'نام کاربری، اطلاعات تماس و رمز عبور جدید را بررسی کنید.' }, { status: 400 });
  }

  try {
    const username = normalizeUsername(parsed.data.username);
    const participant = await prisma.participant.findUnique({
      where: { username },
      select: { id: true, contactValue: true },
    });

    const contactMatches = Boolean(
      participant?.contactValue &&
        normalizeContact(participant.contactValue) === normalizeContact(parsed.data.contactValue),
    );

    if (!participant || !contactMatches) {
      return NextResponse.json({ error: 'نام کاربری یا اطلاعات تماس درست نیست.' }, { status: 404 });
    }

    await prisma.participant.update({
      where: { id: participant.id },
      data: {
        passwordHash: hashPassword(parsed.data.password),
        passwordResetToken: null,
        passwordResetExpires: null,
      },
    });

    return NextResponse.json({ ok: true, message: 'رمز عبور با موفقیت تغییر کرد. حالا وارد شوید.' });
  } catch (error) {
    console.error('change password by username failed', error);
    return NextResponse.json({ error: prismaErrorMessage(error, 'تغییر رمز عبور انجام نشد.') }, { status: 500 });
  }
}
