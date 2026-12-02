import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const evaluations = await prisma.stage2Evaluation.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      preferredTier: true,
      freeMusic: true,
      freeNarrator: true,
      freeNarrative: true,
      premiumMusic: true,
      premiumNarrator: true,
      premiumNarrative: true,
      comment: true,
      createdAt: true,
      participant: {
        select: {
          publicId: true,
          name: true,
          username: true,
          contactType: true,
          contactValue: true,
        },
      },
      group: {
        select: {
          id: true,
          title: true,
          author: true,
          genre: { select: { name: true } },
          freeSample: { select: { title: true } },
          premiumSample: { select: { title: true } },
        },
      },
    },
  });

  const uniqueParticipants = new Set(evaluations.map((item) => item.participant.publicId)).size;
  const scoreValues = evaluations.flatMap((item) => [
    item.freeMusic,
    item.freeNarrator,
    item.freeNarrative,
    item.premiumMusic,
    item.premiumNarrator,
    item.premiumNarrative,
  ]);
  const averageRating = scoreValues.length
    ? scoreValues.reduce((sum, value) => sum + value, 0) / scoreValues.length
    : 0;
  const premiumSelections = evaluations.filter((item) => item.preferredTier === 'premium').length;
  const freeSelections = evaluations.filter((item) => item.preferredTier === 'free').length;
  const withComments = evaluations.filter((item) => item.comment.trim().length > 0).length;

  return NextResponse.json({
    evaluations,
    stats: {
      totalEvaluations: evaluations.length,
      uniqueParticipants,
      averageRating: Number(averageRating.toFixed(2)),
      premiumSelections,
      freeSelections,
      withComments,
    },
  });
}
