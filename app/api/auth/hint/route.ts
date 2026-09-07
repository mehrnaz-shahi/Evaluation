import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { normalizeUsername } from '@/lib/password';

const schema = z.object({
  username: z.string().trim().min(3).max(32),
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
    return NextResponse.json({ error: 'نام کاربری معتبر نیست.' }, { status: 400 });
  }

  const participant = await prisma.participant.findUnique({
    where: { username: normalizeUsername(parsed.data.username) },
    select: { passwordHint: true },
  });

  if (!participant?.passwordHint) {
    return NextResponse.json({ hint: null, message: 'برای این حساب راهنمای رمزی ثبت نشده است.' });
  }

  return NextResponse.json({ hint: participant.passwordHint });
}
