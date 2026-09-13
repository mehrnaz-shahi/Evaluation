import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

// Email password recovery is disabled.
export async function POST() {
  return NextResponse.json({ error: 'بازیابی رمز عبور با ایمیل فعلاً غیرفعال است.' }, { status: 404 });
}

/*
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, hashResetToken } from '@/lib/password';

export const runtime = 'nodejs';

const schema = z.object({
  token: z.string().trim().min(20).max(200),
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
    return NextResponse.json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' }, { status: 400 });
  }

  const tokenHash = hashResetToken(parsed.data.token);
  const participant = await prisma.participant.findFirst({
    where: {
      passwordResetToken: tokenHash,
      passwordResetExpires: { gt: new Date() },
    },
    select: { id: true },
  });

  if (!participant) {
    return NextResponse.json({ error: 'لینک بازیابی نامعتبر یا منقضی است.' }, { status: 400 });
  }

  await prisma.participant.update({
    where: { id: participant.id },
    data: {
      passwordHash: hashPassword(parsed.data.password),
      passwordResetToken: null,
      passwordResetExpires: null,
    },
  });

  return NextResponse.json({ ok: true });
}
*/
