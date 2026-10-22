import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { prismaErrorMessage } from '@/lib/api-error';
import { VOICE_CHARACTERS } from '@/lib/characters';

const characterNames = new Set(VOICE_CHARACTERS.map((item) => item.name));

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه کاربر معتبر نیست.' }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  const participant = await prisma.participant.findFirst({
    where: { OR: [{ id }, { publicId: id.toUpperCase() }] },
    select: { id: true, publicId: true },
  });
  if (!participant) return NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404 });

  if (!('voiceCharacter' in body)) {
    return NextResponse.json({ error: 'هیچ فیلدی برای به‌روزرسانی ارسال نشده است.' }, { status: 400 });
  }

  const raw = body.voiceCharacter == null ? '' : String(body.voiceCharacter).trim();
  const voiceCharacter = raw ? raw : null;
  if (voiceCharacter && !characterNames.has(voiceCharacter)) {
    return NextResponse.json({ error: 'شخصیت صوتی معتبر نیست.' }, { status: 400 });
  }

  try {
    const updated = await prisma.participant.update({
      where: { id: participant.id },
      data: { voiceCharacter },
      select: {
        id: true,
        publicId: true,
        voiceCharacter: true,
      },
    });
    return NextResponse.json({ participant: updated });
  } catch (error) {
    return NextResponse.json(
      { error: prismaErrorMessage(error, 'به‌روزرسانی شخصیت صوتی انجام نشد.') },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه کاربر معتبر نیست.' }, { status: 400 });

  const participant = await prisma.participant.findFirst({
    where: { OR: [{ id }, { publicId: id.toUpperCase() }] },
    select: { id: true, publicId: true, username: true },
  });
  if (!participant) return NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404 });

  try {
    await prisma.participant.delete({ where: { id: participant.id } });
    return NextResponse.json({ ok: true, id: participant.id, publicId: participant.publicId });
  } catch (error) {
    return NextResponse.json({ error: prismaErrorMessage(error, 'حذف کاربر انجام نشد.') }, { status: 500 });
  }
}
