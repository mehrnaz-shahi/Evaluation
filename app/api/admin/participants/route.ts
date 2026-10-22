import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const participants = await prisma.participant.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      publicId: true,
      name: true,
      username: true,
      contactType: true,
      contactValue: true,
      age: true,
      audiobooksListened: true,
      favoriteGenre: true,
      gender: true,
      voiceCharacter: true,
      createdAt: true,
      _count: { select: { evaluations: true } },
    },
  });

  return NextResponse.json({ participants });
}
