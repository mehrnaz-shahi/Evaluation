import { cookies } from 'next/headers';
import { prisma } from './prisma';

export const PARTICIPANT_COOKIE = 'audiobook_participant';

export async function getOrCreateParticipant() {
  const cookieStore = await cookies();
  const publicId = cookieStore.get(PARTICIPANT_COOKIE)?.value;
  if (publicId) {
    const existing = await prisma.participant.findUnique({ where: { publicId } });
    if (existing) return existing;
  }

  const participant = await prisma.participant.create({
    data: { publicId: crypto.randomUUID() },
  });
  return participant;
}
