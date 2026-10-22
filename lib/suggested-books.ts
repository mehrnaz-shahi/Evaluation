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
