import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { prismaErrorMessage } from '@/lib/api-error';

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
