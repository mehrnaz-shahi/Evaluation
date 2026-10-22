import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getParticipant } from '@/lib/session';
import {
  getAssignedStage2Groups,
  listActiveStage2Groups,
  withPlayableGroupAudioMany,
  type Stage2Tier,
} from '@/lib/stage2-groups';
import { genderLabel } from '@/lib/profile';
import {
  averageAspects,
  getVoiceCharacter,
  pickVoiceCharacter,
  preferenceSummary,
  type AspectValues,
} from '@/lib/characters';
import { isStage2DevPreview } from '@/lib/evaluation-flow';
import { STAGE2_SAMPLE_COUNT } from '@/lib/sample-stage';

const score = z.number().int().min(1).max(5);

const evaluationSchema = z.object({
  groupId: z.string().min(1).max(100),
  preferredTier: z.enum(['free', 'premium']),
  free: z.object({
    music: score,
    narrator: score,
    narrative: score,
  }),
  premium: z.object({
    music: score,
    narrator: score,
    narrative: score,
  }),
  comment: z.string().trim().max(3000).optional().default(''),
});

type Stage2EvalRow = {
  preferredTier: string;
  freeMusic: number;
  freeNarrator: number;
  freeNarrative: number;
  premiumMusic: number;
  premiumNarrator: number;
  premiumNarrative: number;
};

function scaleScore(value: number) {
  return Math.min(100, Math.max(0, Math.round((value - 1) * 25)));
}

function preferredAspects(item: Stage2EvalRow): AspectValues {
  const music = item.preferredTier === 'premium' ? item.premiumMusic : item.freeMusic;
  const narrator = item.preferredTier === 'premium' ? item.premiumNarrator : item.freeNarrator;
  const narrative = item.preferredTier === 'premium' ? item.premiumNarrative : item.freeNarrative;
  const tone = scaleScore(narrative);
  const voice = scaleScore(narrator);
  return {
    tone,
    pace: voice,
    energy: voice,
    mood: voice,
    music: scaleScore(music),
  };
}

function preferredWeight(item: Stage2EvalRow) {
  const music = item.preferredTier === 'premium' ? item.premiumMusic : item.freeMusic;
  const narrator = item.preferredTier === 'premium' ? item.premiumNarrator : item.freeNarrator;
  const narrative = item.preferredTier === 'premium' ? item.premiumNarrative : item.freeNarrative;
  return Math.round((music + narrator + narrative) / 3);
}

async function stage2Groups(participantId: string) {
  const groups = await getAssignedStage2Groups(participantId);
  return withPlayableGroupAudioMany(groups);
}

function mapGroupsResponse(
  groups: Awaited<ReturnType<typeof withPlayableGroupAudioMany>>,
) {
  return groups.map((group) => ({
    id: group.id,
    title: group.title,
    author: group.author,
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
  }));
}

async function previewGroupsPayload() {
  const groups = await withPlayableGroupAudioMany(await listActiveStage2Groups());
  return {
    preview: true as const,
    groups: mapGroupsResponse(groups),
    evaluations: [] as Array<{
      groupId: string;
      preferredTier: Stage2Tier;
      comment: string;
      free: { music: number; narrator: number; narrative: number };
      premium: { music: number; narrator: number; narrative: number };
    }>,
    result: null,
  };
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
  evaluations: Stage2EvalRow[],
  requiredCount = STAGE2_SAMPLE_COUNT,
) {
  const preference = averageAspects(
    evaluations.map((item) => ({
      rating: preferredWeight(item),
      aspects: preferredAspects(item),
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
  const participant = await getParticipant().catch(() => null);

  if (!participant) {
    if (!isStage2DevPreview()) {
      return NextResponse.json({ error: 'لطفاً وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json(await previewGroupsPayload());
  }

  const [groups, evaluations] = await Promise.all([
    stage2Groups(participant.id),
    prisma.stage2Evaluation.findMany({
      where: { participantId: participant.id },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const groupIds = new Set(groups.map((item) => item.id));
  const relevant = evaluations.filter((item) => groupIds.has(item.groupId));

  // Logged-in user with no assignments: in development, fall back to preview groups.
  if (groups.length === 0 && isStage2DevPreview()) {
    return NextResponse.json(await previewGroupsPayload());
  }

  return NextResponse.json({
    preview: false,
    groups: mapGroupsResponse(groups),
    evaluations: relevant.map((item) => ({
      groupId: item.groupId,
      preferredTier: item.preferredTier as Stage2Tier,
      comment: item.comment,
      free: {
        music: item.freeMusic,
        narrator: item.freeNarrator,
        narrative: item.freeNarrative,
      },
      premium: {
        music: item.premiumMusic,
        narrator: item.premiumNarrator,
        narrative: item.premiumNarrative,
      },
    })),
    result: resultPayload(participant, relevant, groups.length || STAGE2_SAMPLE_COUNT),
  });
}

export async function POST(request: NextRequest) {
  const participant = await getParticipant().catch(() => null);

  if (!participant) {
    if (!isStage2DevPreview()) {
      return NextResponse.json({ error: 'لطفاً وارد شوید.' }, { status: 401 });
    }

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
    }
    const parsed = evaluationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'لطفاً امتیاز هر دو نسخه و نسخه ترجیحی را کامل کنید.' },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      preview: true,
      complete: false,
      message: 'در حالت آزمایشی ذخیره نمی‌شود.',
    });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 400 });
  }

  const parsed = evaluationSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'لطفاً امتیاز هر دو نسخه و نسخه ترجیحی را کامل کنید.' },
      { status: 400 },
    );
  }

  const groups = await stage2Groups(participant.id);
  const group = groups.find((item) => item.id === parsed.data.groupId);
  if (!group) {
    if (isStage2DevPreview()) {
      return NextResponse.json({
        ok: true,
        preview: true,
        complete: false,
        message: 'در حالت آزمایشی ذخیره نمی‌شود.',
      });
    }
    return NextResponse.json({ error: 'این گروه برای مرحله دوم شما انتخاب نشده است.' }, { status: 404 });
  }

  const payload = {
    preferredTier: parsed.data.preferredTier,
    freeMusic: parsed.data.free.music,
    freeNarrator: parsed.data.free.narrator,
    freeNarrative: parsed.data.free.narrative,
    premiumMusic: parsed.data.premium.music,
    premiumNarrator: parsed.data.premium.narrator,
    premiumNarrative: parsed.data.premium.narrative,
    comment: parsed.data.comment,
  };

  await prisma.stage2Evaluation.upsert({
    where: {
      participantId_groupId: { participantId: participant.id, groupId: group.id },
    },
    create: {
      participantId: participant.id,
      groupId: group.id,
      ...payload,
    },
    update: payload,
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
        rating: preferredWeight(item),
        aspects: preferredAspects(item),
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
