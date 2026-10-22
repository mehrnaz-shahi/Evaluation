import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireParticipant } from '@/lib/session';
import { getAssignedStage2Groups, withPlayableGroupAudioMany, type Stage2Tier } from '@/lib/stage2-groups';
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
  groupId: z.string().min(1).max(100),
  preferredTier: z.enum(['free', 'premium']),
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

async function stage2Groups(participantId: string) {
  const groups = await getAssignedStage2Groups(participantId);
  return withPlayableGroupAudioMany(groups);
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

  const [groups, evaluations] = await Promise.all([
    stage2Groups(participant.id),
    prisma.stage2Evaluation.findMany({
      where: { participantId: participant.id },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const groupIds = new Set(groups.map((item) => item.id));
  const relevant = evaluations.filter((item) => groupIds.has(item.groupId));

  return NextResponse.json({
    aspects: AUDIO_ASPECTS,
    groups: groups.map((group) => ({
      id: group.id,
      title: group.title,
      description: group.description,
      genre: group.genre,
      free: {
        id: group.freeSample.id,
        title: group.freeSample.title,
        author: group.freeSample.author,
        narrator: group.freeSample.narrator,
        audioUrl: group.freeSample.audioUrl,
        tier: 'free' as Stage2Tier,
      },
      premium: {
        id: group.premiumSample.id,
        title: group.premiumSample.title,
        author: group.premiumSample.author,
        narrator: group.premiumSample.narrator,
        audioUrl: group.premiumSample.audioUrl,
        tier: 'premium' as Stage2Tier,
      },
      aspects: sampleAspects(group.id),
    })),
    evaluations: relevant.map((item) => ({
      groupId: item.groupId,
      preferredTier: item.preferredTier as Stage2Tier,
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
    result: resultPayload(participant, relevant, groups.length || STAGE2_SAMPLE_COUNT),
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
    return NextResponse.json({ error: 'لطفاً نسخه ترجیحی، امتیاز، ویژگی‌ها و نظر خود را کامل کنید.' }, { status: 400 });
  }

  const groups = await stage2Groups(participant.id);
  const group = groups.find((item) => item.id === parsed.data.groupId);
  if (!group) {
    return NextResponse.json({ error: 'این گروه برای مرحله دوم شما انتخاب نشده است.' }, { status: 404 });
  }

  const aspects = parseAspects(parsed.data.aspects);
  await prisma.stage2Evaluation.upsert({
    where: {
      participantId_groupId: { participantId: participant.id, groupId: group.id },
    },
    create: {
      participantId: participant.id,
      groupId: group.id,
      preferredTier: parsed.data.preferredTier,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      ...aspects,
    },
    update: {
      preferredTier: parsed.data.preferredTier,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      ...aspects,
    },
  });

  const evaluations = await prisma.stage2Evaluation.findMany({
    where: {
      participantId: participant.id,
      groupId: { in: groups.map((item) => item.id) },
    },
  });

  let voiceCharacter = participant.voiceCharacter;
  if (evaluations.length >= groups.length && groups.length > 0) {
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
    complete: groups.length > 0 && evaluations.length >= groups.length,
    result: resultPayload(
      { ...participant, voiceCharacter },
      evaluations,
      groups.length || STAGE2_SAMPLE_COUNT,
    ),
  });
}
