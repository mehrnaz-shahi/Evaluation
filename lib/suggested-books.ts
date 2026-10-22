import { prisma } from '@/lib/prisma';
import { VOICE_CHARACTERS } from '@/lib/characters';

const characterNames = new Set(VOICE_CHARACTERS.map((item) => item.name));

export function normalizeCharacterName(value: string | null | undefined) {
  const name = value?.trim() || null;
  if (!name) return null;
  if (!characterNames.has(name)) {
    throw new Error('شخصیت صوتی انتخاب‌شده معتبر نیست.');
  }
  return name;
}

export async function listSuggestedBooks(includeInactive = true) {
  return prisma.suggestedBook.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function listSuggestedBooksForCharacter(characterName?: string | null) {
  const character = characterName?.trim() || null;
  return prisma.suggestedBook.findMany({
    where: {
      isActive: true,
      ...(character
        ? { OR: [{ characterName: character }, { characterName: null }] }
        : {}),
    },
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function createSuggestedBook(input: {
  name: string;
  narrator?: string;
  translator?: string;
  url?: string;
  description?: string;
  characterName?: string | null;
  order?: number;
  isActive?: boolean;
}) {
  const name = input.name.trim();
  if (name.length < 2) throw new Error('نام کتاب باید حداقل ۲ کاراکتر باشد.');

  return prisma.suggestedBook.create({
    data: {
      name,
      narrator: input.narrator?.trim() || null,
      translator: input.translator?.trim() || null,
      url: input.url?.trim() || null,
      description: input.description?.trim() || null,
      characterName: normalizeCharacterName(input.characterName),
      order: input.order ?? 0,
      isActive: input.isActive ?? true,
    },
  });
}

export async function updateSuggestedBook(
  id: string,
  input: {
    name?: string;
    narrator?: string | null;
    translator?: string | null;
    url?: string | null;
    description?: string | null;
    characterName?: string | null;
    order?: number;
    isActive?: boolean;
  },
) {
  const current = await prisma.suggestedBook.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new Error('کتاب پیدا نشد.');

  const name = input.name?.trim();
  if (name !== undefined && name.length < 2) {
    throw new Error('نام کتاب باید حداقل ۲ کاراکتر باشد.');
  }

  return prisma.suggestedBook.update({
    where: { id },
    data: {
      ...(name ? { name } : {}),
      ...(input.narrator !== undefined ? { narrator: input.narrator?.trim() || null } : {}),
      ...(input.translator !== undefined ? { translator: input.translator?.trim() || null } : {}),
      ...(input.url !== undefined ? { url: input.url?.trim() || null } : {}),
      ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
      ...(input.characterName !== undefined
        ? { characterName: normalizeCharacterName(input.characterName) }
        : {}),
      ...(input.order !== undefined ? { order: input.order } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}

export async function deleteSuggestedBook(id: string) {
  const current = await prisma.suggestedBook.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new Error('کتاب پیدا نشد.');
  await prisma.suggestedBook.delete({ where: { id } });
}

export async function listParticipantBookRecommendations(participantId: string) {
  return prisma.participantBookRecommendation.findMany({
    where: { participantId },
    orderBy: { order: 'asc' },
  });
}

export async function listActiveSuggestedBookOptions() {
  return prisma.suggestedBook.findMany({
    where: { isActive: true },
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      narrator: true,
      translator: true,
      url: true,
      description: true,
      order: true,
    },
  });
}

/** Match assigned personal recs back to catalog books by name (then url). */
export function matchAssignedSuggestedBookIds(
  assigned: { name: string; url: string | null }[],
  catalog: { id: string; name: string; url: string | null }[],
) {
  const byName = new Map(catalog.map((book) => [book.name.trim(), book.id]));
  const byUrl = new Map(
    catalog.filter((book) => book.url).map((book) => [book.url!.trim(), book.id]),
  );
  const ids: string[] = [];
  for (const item of assigned) {
    const byExactName = byName.get(item.name.trim());
    const byExactUrl = item.url ? byUrl.get(item.url.trim()) : undefined;
    const id = byExactName || byExactUrl;
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

export async function setParticipantBookRecommendations(
  participantId: string,
  suggestedBookIds: string[],
) {
  const uniqueIds = [...new Set(suggestedBookIds.map((id) => id.trim()).filter(Boolean))];
  const books = await prisma.suggestedBook.findMany({
    where: { id: { in: uniqueIds }, isActive: true },
    select: {
      id: true,
      name: true,
      narrator: true,
      translator: true,
      url: true,
      description: true,
    },
  });
  if (books.length !== uniqueIds.length) {
    throw new Error('یکی از کتاب‌های پیشنهادی انتخاب‌شده معتبر یا فعال نیست.');
  }

  const byId = new Map(books.map((book) => [book.id, book]));
  const ordered = uniqueIds
    .map((id) => byId.get(id))
    .filter((book): book is NonNullable<typeof book> => Boolean(book));

  await prisma.$transaction(async (tx) => {
    await tx.participantBookRecommendation.deleteMany({ where: { participantId } });
    if (ordered.length === 0) return;
    await tx.participantBookRecommendation.createMany({
      data: ordered.map((book, index) => ({
        participantId,
        name: book.name,
        author: book.narrator,
        translator: book.translator,
        url: book.url,
        description: book.description,
        order: index,
      })),
    });
  });

  return listParticipantBookRecommendations(participantId);
}

/** Copy author from catalog SuggestedBook.narrator onto personal recommendations. */
export async function backfillParticipantRecommendationAuthors() {
  const [catalog, personal] = await Promise.all([
    prisma.suggestedBook.findMany({ select: { name: true, narrator: true } }),
    prisma.participantBookRecommendation.findMany({
      select: { id: true, name: true, author: true },
    }),
  ]);

  const authorByName = new Map(
    catalog
      .filter((book) => book.narrator?.trim())
      .map((book) => [book.name.trim(), book.narrator!.trim()]),
  );

  let updated = 0;
  for (const row of personal) {
    const author = authorByName.get(row.name.trim());
    if (!author || row.author === author) continue;
    await prisma.participantBookRecommendation.update({
      where: { id: row.id },
      data: { author },
    });
    updated += 1;
  }
  return { checked: personal.length, updated };
}
