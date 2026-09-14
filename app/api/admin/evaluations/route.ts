import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { playableAudioUrl } from '@/lib/audio';

type AdminEvaluation = {
  id: string;
  rating: number;
  comment: string;
  voiceUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  participant: { publicId: string; name: string; username?: string; contactType?: string | null; contactValue?: string | null };
  sample: {
    id: string;
    title: string;
    audioUrl: string;
    genre: { name: string };
  };
};

const sampleSelect = {
  id: true,
  title: true,
  audioUrl: true,
  genre: { select: { name: true } },
} as const;

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const evaluations: AdminEvaluation[] = await loadEvaluations();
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

async function loadEvaluations(): Promise<AdminEvaluation[]> {
  const withVoice = {
    id: true,
    rating: true,
    comment: true,
    voiceUrl: true,
    createdAt: true,
    updatedAt: true,
  } as const;

  try {
    const rows = await prisma.evaluation.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        ...withVoice,
        participant: { select: { publicId: true, name: true, username: true, contactType: true, contactValue: true } },
        sample: { select: sampleSelect },
      },
    });
    return Promise.all(rows.map(async (item) => ({
      ...item,
      voiceUrl: item.voiceUrl ? await playableAudioUrl(item.voiceUrl) : null,
    })));
  } catch {
    const rows = await prisma.evaluation.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        updatedAt: true,
        participant: { select: { publicId: true } },
        sample: { select: sampleSelect },
      },
    });
    return rows.map((item: Omit<AdminEvaluation, 'participant' | 'voiceUrl'> & { participant: { publicId: string } }): AdminEvaluation => ({
      ...item,
      voiceUrl: null,
      participant: { publicId: item.participant.publicId, name: '' },
    }));
  }
}
