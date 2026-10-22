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
      _count: { select: { evaluations: true, stage2Evaluations: true } },
      stage2Evaluations: {
        orderBy: { createdAt: 'asc' },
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
