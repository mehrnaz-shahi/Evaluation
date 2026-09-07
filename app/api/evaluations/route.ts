import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getOrCreateParticipant } from '@/lib/session';

const evaluationSchema = z.object({ sampleId: z.string().min(1).max(100), rating: z.number().int().min(1).max(5), comment: z.string().trim().min(5).max(3000) });

export async function GET() {
  const participant = await getOrCreateParticipant();
  const evaluations = await prisma.evaluation.findMany({ where: { participantId: participant.id }, orderBy: { createdAt: 'asc' }, select: { id: true, sampleId: true, rating: true, comment: true, createdAt: true, updatedAt: true } });
  return NextResponse.json({ evaluations });
}

export async function POST(request: NextRequest) {
  const participant = await getOrCreateParticipant();
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  const parsed = evaluationSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات واردشده معتبر نیست.', details: parsed.error.flatten() }, { status: 400 });
  const { sampleId, rating, comment } = parsed.data;
  const sample = await prisma.audiobookSample.findFirst({ where: { id: sampleId, isActive: true }, select: { id: true } });
  if (!sample) return NextResponse.json({ error: 'Sample not found.' }, { status: 404 });
  const evaluation = await prisma.evaluation.upsert({ where: { participantId_sampleId: { participantId: participant.id, sampleId } }, create: { participantId: participant.id, sampleId, rating, comment }, update: { rating, comment }, select: { id: true, sampleId: true, rating: true, comment: true, createdAt: true, updatedAt: true } });
  return NextResponse.json({ evaluation }, { status: 201 });
}
