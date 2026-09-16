import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

const genreSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const genre = await prisma.genre.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      createdAt: true,
      updatedAt: true,
      samples: {
        orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          title: true,
          author: true,
          narrator: true,
          isActive: true,
          _count: { select: { evaluations: true } },
        },
      },
    },
  });
  if (!genre) return NextResponse.json({ error: 'ژانر پیدا نشد.' }, { status: 404 });
  return NextResponse.json({ genre });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = genreSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'نام ژانر معتبر نیست.' }, { status: 400 });
  }

  const current = await prisma.genre.findUnique({ where: { id }, select: { id: true } });
  if (!current) return NextResponse.json({ error: 'ژانر پیدا نشد.' }, { status: 404 });

  const duplicate = await prisma.genre.findFirst({
    where: { name: parsed.data.name, NOT: { id } },
    select: { id: true },
  });
  if (duplicate) {
    return NextResponse.json({ error: 'ژانر دیگری با این نام وجود دارد.' }, { status: 409 });
  }

  const genre = await prisma.genre.update({
    where: { id },
    data: { name: parsed.data.name },
    select: { id: true, name: true, createdAt: true, updatedAt: true, _count: { select: { samples: true } } },
  });
  return NextResponse.json({ genre });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const genre = await prisma.genre.findUnique({
    where: { id },
    select: { id: true, _count: { select: { samples: true } } },
  });
  if (!genre) return NextResponse.json({ error: 'ژانر پیدا نشد.' }, { status: 404 });
  if (genre._count.samples > 0) {
    return NextResponse.json({ error: 'ابتدا نمونه‌های این ژانر را حذف کنید.' }, { status: 409 });
  }

  await prisma.genre.delete({ where: { id } });
  return NextResponse.json({ ok: true, id });
}
