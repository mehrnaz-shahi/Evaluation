import { NextResponse } from 'next/server';
import { getOrCreateParticipant, PARTICIPANT_COOKIE } from '@/lib/session';

export async function POST() {
  const participant = await getOrCreateParticipant();
  const response = NextResponse.json({ participantId: participant.publicId });
  response.cookies.set(PARTICIPANT_COOKIE, participant.publicId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 180,
  });
  return response;
}
