import { NextResponse } from 'next/server';
import { requireParticipant } from '@/lib/session';
import { getOrCreateAssignedSamples } from '@/lib/assignments';
import { withPlayableAudioMany } from '@/lib/audio';

export async function GET() {
  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;
  const samples = await getOrCreateAssignedSamples(participant.id);
  return NextResponse.json({ samples: await withPlayableAudioMany(samples) });
}
