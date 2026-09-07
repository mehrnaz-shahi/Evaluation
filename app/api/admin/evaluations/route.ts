import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const evaluations = await prisma.evaluation.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      updatedAt: true,
      participant: { select: { publicId: true, name: true } },
      sample: {
        select: {
          id: true,
          title: true,
          audioUrl: true,
          genre: { select: { name: true } },
        },
      },
    },
  });

  const uniqueParticipants = new Set(evaluations.map((item) => item.participant.publicId)).size;
  const averageRating = evaluations.length
    ? evaluations.reduce((sum, item) => sum + item.rating, 0) / evaluations.length
    : 0;

  return NextResponse.json({
    evaluations,
    stats: {
      totalEvaluations: evaluations.length,
      uniqueParticipants,
      averageRating: Number(averageRating.toFixed(2)),
    },
  });
}
