import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

const genreSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const genres = await prisma.genre.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { samples: true } },
    },
  });
  return NextResponse.json({ genres });
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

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

  const existing = await prisma.genre.findUnique({ where: { name: parsed.data.name } });
  if (existing) {
    return NextResponse.json({ error: 'این ژانر از قبل وجود دارد.' }, { status: 409 });
  }

  const genre = await prisma.genre.create({
    data: { name: parsed.data.name },
    select: { id: true, name: true, createdAt: true, updatedAt: true, _count: { select: { samples: true } } },
  });
  return NextResponse.json({ genre }, { status: 201 });
}
