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

  let books: Array<{
    id: string;
    name: string;
    author: string | null;
    translator: string | null;
    url: string | null;
    description: string | null;
    characterName: string | null;
  }>;

  if (personalBooks.length > 0) {
    const missingAuthorNames = [
      ...new Set(
        personalBooks
          .filter((book) => !book.author?.trim())
          .map((book) => book.name),
      ),
    ];
    const catalog =
      missingAuthorNames.length > 0
        ? await prisma.suggestedBook.findMany({
            where: { name: { in: missingAuthorNames } },
            select: { name: true, narrator: true },
          })
        : [];
    const authorByName = new Map(
      catalog
        .filter((book) => book.narrator?.trim())
        .map((book) => [book.name, book.narrator!.trim()]),
    );

    books = personalBooks.map((book) => ({
      id: book.id,
      name: book.name,
      author: book.author?.trim() || authorByName.get(book.name) || null,
      translator: book.translator,
      url: book.url,
      description: book.description,
      characterName: characterName,
    }));
  } else {
    books = (await listSuggestedBooksForCharacter(characterName)).map((book) => ({
      id: book.id,
      name: book.name,
      author: book.narrator,
      translator: book.translator,
      url: book.url,
      description: book.description,
      characterName: book.characterName,
    }));
  }

  return NextResponse.json({
    character: character
      ? { name: character.name, desc: character.desc, src: character.src, tint: character.tint }
      : null,
    books,
  });
}
