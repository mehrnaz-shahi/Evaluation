import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { adminStage2EvaluationSelect } from '@/lib/admin-stage2-evaluation';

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
      _count: { select: { evaluations: true, stage2Evaluations: true } },
      stage2Evaluations: {
        orderBy: { createdAt: 'asc' },
        select: adminStage2EvaluationSelect,
      },
      bookRecommendations: {
        orderBy: { order: 'asc' },
        select: {
          id: true,
          name: true,
          author: true,
          url: true,
          translator: true,
          order: true,
        },
      },
    },
  });

  return NextResponse.json({ participants });
}
