import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireParticipant } from '@/lib/session';
import { getStage2Samples } from '@/lib/assignments';
import { withPlayableAudioMany } from '@/lib/audio';
import { genderLabel } from '@/lib/profile';
import {
  AUDIO_ASPECTS,
  averageAspects,
  getVoiceCharacter,
  parseAspects,
  pickVoiceCharacter,
  preferenceSummary,
  sampleAspects,
} from '@/lib/characters';

import { STAGE2_SAMPLE_COUNT } from '@/lib/sample-stage';

const evaluationSchema = z.object({
  sampleId: z.string().min(1).max(100),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(3000),
  aspects: z.object({
    tone: z.number().min(0).max(100),
    pace: z.number().min(0).max(100),
    energy: z.number().min(0).max(100),
    mood: z.number().min(0).max(100),
    music: z.number().min(0).max(100),
  }),
});

async function stage2Samples(participantId: string) {
  const samples = await getStage2Samples(participantId);
  return withPlayableAudioMany(samples);
}

function resultPayload(
  participant: {
    name: string;
    username: string;
    publicId: string;
    age: number | null;
    audiobooksListened: number | null;
    favoriteGenre: string | null;
    gender: string | null;
    voiceCharacter: string | null;
  },
  evaluations: { rating: number; tone: number; pace: number; energy: number; mood: number; music: number }[],
  requiredCount = STAGE2_SAMPLE_COUNT,
) {
  const preference = averageAspects(
    evaluations.map((item) => ({
      rating: item.rating,
      aspects: {
        tone: item.tone,
        pace: item.pace,
        energy: item.energy,
        mood: item.mood,
        music: item.music,
      },
    })),
  );
  const unlockAt = Math.max(requiredCount, 1);
  const character =
    getVoiceCharacter(participant.voiceCharacter) ??
    (evaluations.length >= unlockAt ? pickVoiceCharacter(preference) : null);

  return {
    profile: {
      name: participant.name,
      username: participant.username,
      publicId: participant.publicId,
      age: participant.age,
      audiobooksListened: participant.audiobooksListened,
      favoriteGenre: participant.favoriteGenre,
      gender: participant.gender,
      genderLabel: genderLabel(participant.gender),
    },
    preference,
    preferenceSummary: preferenceSummary(preference),
    character: character
      ? { name: character.name, src: character.src, desc: character.desc, tint: character.tint }
      : null,
  };
}

export async function GET() {
  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;

  const [samples, evaluations] = await Promise.all([
    stage2Samples(participant.id),
    prisma.stage2Evaluation.findMany({
      where: { participantId: participant.id },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const sampleIds = new Set(samples.map((item) => item.id));
  const relevant = evaluations.filter((item) => sampleIds.has(item.sampleId));

  return NextResponse.json({
    aspects: AUDIO_ASPECTS,
    samples: samples.map((sample) => ({ ...sample, aspects: sampleAspects(sample.id) })),
    evaluations: relevant.map((item) => ({
      sampleId: item.sampleId,
      rating: item.rating,
      comment: item.comment,
      aspects: {
        tone: item.tone,
        pace: item.pace,
        energy: item.energy,
        mood: item.mood,
        music: item.music,
      },
    })),
    result: resultPayload(participant, relevant, samples.length || STAGE2_SAMPLE_COUNT),
  });
}

export async function POST(request: NextRequest) {
  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  const parsed = evaluationSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'لطفاً امتیاز، ویژگی‌ها و نظر خود را کامل کنید.' }, { status: 400 });
  }

  const samples = await stage2Samples(participant.id);
  const sample = samples.find((item) => item.id === parsed.data.sampleId);
  if (!sample) {
    return NextResponse.json({ error: 'این نمونه برای مرحله دوم انتخاب نشده است.' }, { status: 404 });
  }

  const aspects = parseAspects(parsed.data.aspects);
  await prisma.stage2Evaluation.upsert({
    where: {
      participantId_sampleId: { participantId: participant.id, sampleId: sample.id },
    },
    create: {
      participantId: participant.id,
      sampleId: sample.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      ...aspects,
    },
    update: {
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      ...aspects,
    },
  });

  const evaluations = await prisma.stage2Evaluation.findMany({
    where: {
      participantId: participant.id,
      sampleId: { in: samples.map((item) => item.id) },
    },
  });

  let voiceCharacter = participant.voiceCharacter;
  if (evaluations.length >= samples.length && samples.length > 0) {
    const preference = averageAspects(
      evaluations.map((item) => ({
        rating: item.rating,
        aspects: {
          tone: item.tone,
          pace: item.pace,
          energy: item.energy,
          mood: item.mood,
          music: item.music,
        },
      })),
    );
    voiceCharacter = pickVoiceCharacter(preference).name;
    await prisma.participant.update({
      where: { id: participant.id },
      data: { voiceCharacter },
    });
  }

  return NextResponse.json({
    ok: true,
    complete: samples.length > 0 && evaluations.length >= samples.length,
    result: resultPayload(
      { ...participant, voiceCharacter },
      evaluations,
      samples.length || STAGE2_SAMPLE_COUNT,
    ),
  });
}
