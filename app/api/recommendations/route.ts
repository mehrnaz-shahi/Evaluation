import { NextRequest, NextResponse } from 'next/server';
import { listSuggestedBooksForCharacter } from '@/lib/suggested-books';
import { getParticipant } from '@/lib/session';
import { getVoiceCharacter } from '@/lib/characters';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const characterParam = request.nextUrl.searchParams.get('character')?.trim() || null;
  const participant = await getParticipant().catch(() => null);
  const characterName = characterParam || participant?.voiceCharacter || null;
  const character = getVoiceCharacter(characterName);

  const personalBooks =
    !characterParam && participant
      ? await prisma.participantBookRecommendation.findMany({
          where: { participantId: participant.id },
          orderBy: { order: 'asc' },
        })
      : [];

  const books =
    personalBooks.length > 0
      ? personalBooks.map((book) => ({
          id: book.id,
          name: book.name,
          narrator: null as string | null,
          translator: book.translator,
          url: book.url,
          description: book.description,
          characterName: characterName,
        }))
      : (
          await listSuggestedBooksForCharacter(characterName)
        ).map((book) => ({
          id: book.id,
          name: book.name,
          narrator: book.narrator,
          translator: book.translator,
          url: book.url,
          description: book.description,
          characterName: book.characterName,
        }));

  return NextResponse.json({
    character: character
      ? { name: character.name, desc: character.desc, src: character.src, tint: character.tint }
      : null,
    books,
  });
}
