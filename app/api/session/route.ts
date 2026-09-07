import { NextResponse } from 'next/server';
import { requireParticipant } from '@/lib/session';

export async function GET() {
  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;
  return NextResponse.json({
    profileId: participant.publicId,
    name: participant.name,
    username: participant.username,
  });
}
