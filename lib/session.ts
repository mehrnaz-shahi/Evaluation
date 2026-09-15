import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from './prisma';

export const PARTICIPANT_COOKIE = 'audiobook_participant';
export const PROFILE_SETUP_COOKIE = 'audiobook_profile_setup';

export function participantCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 180,
  };
}

export function makeProfileId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export async function getParticipant() {
  const cookieStore = await cookies();
  const publicId = cookieStore.get(PARTICIPANT_COOKIE)?.value?.trim().toUpperCase();
  if (!publicId) return null;
  return prisma.participant.findUnique({ where: { publicId } });
}

export async function requireParticipant() {
  const participant = await getParticipant();
  if (!participant || !participant.username) {
    return {
      participant: null,
      error: NextResponse.json({ error: 'لطفاً وارد شوید.' }, { status: 401 }),
    };
  }
  return { participant, error: null };
}

export async function createUniqueProfileId() {
  for (let i = 0; i < 8; i += 1) {
    const publicId = makeProfileId();
    const existing = await prisma.participant.findUnique({ where: { publicId }, select: { id: true } });
    if (!existing) return publicId;
  }
  return `${makeProfileId()}${Date.now().toString(36).slice(-4)}`.slice(0, 12).toUpperCase();
}
