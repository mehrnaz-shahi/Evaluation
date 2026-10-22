import { NextRequest, NextResponse } from 'next/server';
import { listSuggestedBooksForCharacter } from '@/lib/suggested-books';
import { getParticipant } from '@/lib/session';
import { getVoiceCharacter } from '@/lib/characters';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const characterParam = request.nextUrl.searchParams.get('character')?.trim() || null;
  const participant = await getParticipant().catch(() => null);
  const characterName = characterParam || participant?.voiceCharacter || null;

  const books = await listSuggestedBooksForCharacter(characterName);
  const character = getVoiceCharacter(characterName);

  return NextResponse.json({
    character: character
      ? { name: character.name, desc: character.desc, src: character.src, tint: character.tint }
      : null,
    books: books.map((book) => ({
      id: book.id,
      name: book.name,
      narrator: book.narrator,
      translator: book.translator,
      url: book.url,
      description: book.description,
      characterName: book.characterName,
    })),
  });
}
