import { NextResponse } from 'next/server';
import { requireParticipant } from '@/lib/session';
import { getOrCreateAssignedSamples } from '@/lib/assignments';

export async function GET() {
  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;
  const samples = await getOrCreateAssignedSamples(participant.id);
  return NextResponse.json({ samples });
}
