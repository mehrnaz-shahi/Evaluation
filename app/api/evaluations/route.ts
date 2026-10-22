import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { isAllowedAudioUrl, playableAudioUrl } from '@/lib/audio';
import { STAGE1_OPEN } from '@/lib/evaluation-flow';
import { requireParticipant } from '@/lib/session';
import { EVALUATION_STAGE } from '@/lib/sample-stage';

const evaluationSchema = z
  .object({
    sampleId: z.string().min(1).max(100),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(3000).optional().default(''),
    voiceUrl: z.string().trim().max(500).optional().nullable(),
  })
  .refine(
    (data) => data.comment.length >= 5 || Boolean(data.voiceUrl && isAllowedAudioUrl(data.voiceUrl)),
    { message: 'نظر متنی یا ضبط صوتی لازم است.' },
  );

async function withPlayableVoice<T extends { voiceUrl: string | null }>(evaluation: T) {
  if (!evaluation.voiceUrl) return { ...evaluation, playableVoiceUrl: null as string | null };
  return { ...evaluation, playableVoiceUrl: await playableAudioUrl(evaluation.voiceUrl) };
}

export async function GET() {
  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;
  try {
    const evaluations = await prisma.evaluation.findMany({
      where: { participantId: participant.id },
      orderBy: { createdAt: 'asc' },
      select: { id: true, sampleId: true, rating: true, comment: true, voiceUrl: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({
      evaluations: await Promise.all(evaluations.map(withPlayableVoice)),
    });
  } catch {
    const evaluations = await prisma.evaluation.findMany({
      where: { participantId: participant.id },
      orderBy: { createdAt: 'asc' },
      select: { id: true, sampleId: true, rating: true, comment: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({
      evaluations: evaluations.map((item) => ({ ...item, voiceUrl: null, playableVoiceUrl: null })),
    });
  }
}

export async function POST(request: NextRequest) {
  if (!STAGE1_OPEN) {
    return NextResponse.json(
      { error: 'مرحله اول ارزیابی بسته شده است. لطفاً وارد مرحله دوم شوید.' },
      { status: 403 },
    );
  }

  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = evaluationSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات واردشده معتبر نیست.', details: parsed.error.flatten() }, { status: 400 });
  const { sampleId, rating, comment, voiceUrl } = parsed.data;
  const assigned = await prisma.participantAssignment.findFirst({
    where: { participantId: participant.id, sampleId, sample: { isActive: true, stage: EVALUATION_STAGE } },
    select: { id: true },
  });
  if (!assigned) return NextResponse.json({ error: 'این نمونه برای ارزیابی شما انتخاب نشده است.' }, { status: 404 });
  const storedVoiceUrl = voiceUrl && isAllowedAudioUrl(voiceUrl) ? voiceUrl : null;
  const evaluation = await prisma.evaluation.upsert({
    where: { participantId_sampleId: { participantId: participant.id, sampleId } },
    create: { participantId: participant.id, sampleId, rating, comment, voiceUrl: storedVoiceUrl },
    update: { rating, comment, voiceUrl: storedVoiceUrl },
    select: { id: true, sampleId: true, rating: true, comment: true, voiceUrl: true, createdAt: true, updatedAt: true },
  });
  return NextResponse.json({ evaluation: await withPlayableVoice(evaluation) }, { status: 201 });
}
