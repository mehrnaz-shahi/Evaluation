import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { prisma } from '../lib/prisma';
import { VOICE_CHARACTERS } from '../lib/characters';

const CSV_PATH = resolve(
  process.cwd(),
  'data/recommendation/user_voice_character_and_book_recommendations_enriched.csv',
);

const characterNames = new Set(VOICE_CHARACTERS.map((item) => item.name));

type CsvRow = Record<string, string>;

function parseCsv(content: string): CsvRow[] {
  const text = content.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ',') {
      row.push(field);
      field = '';
      continue;
    }
    if (char === '\n' || (char === '\r' && next === '\n')) {
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim().length > 0)) rows.push(row);
      row = [];
      if (char === '\r') i += 1;
      continue;
    }
    if (char === '\r') {
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim().length > 0)) rows.push(row);
      row = [];
      continue;
    }
    field += char;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim().length > 0)) rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0].map((header) => header.trim());
  return rows.slice(1).map((cells) => {
    const record: CsvRow = {};
    headers.forEach((header, index) => {
      record[header] = (cells[index] ?? '').trim();
    });
    return record;
  });
}

function cleanOptional(value: string | undefined) {
  const trimmed = value?.trim() || '';
  return trimmed ? trimmed : null;
}

type CatalogBook = {
  name: string;
  narrator: string | null;
  translator: string | null;
  url: string | null;
  description: string | null;
};

function collectCatalogBooks(rows: CsvRow[]) {
  const byName = new Map<string, CatalogBook>();

  for (const row of rows) {
    for (const slot of [1, 2, 3] as const) {
      const name = cleanOptional(row[`recommendation_${slot}_name`]);
      if (!name) continue;

      const next: CatalogBook = {
        name,
        narrator: cleanOptional(row[`recommendation_${slot}_author`]),
        translator: cleanOptional(row[`recommendation_${slot}_translator`]),
        url: cleanOptional(row[`recommendation_${slot}_url`]),
        description: cleanOptional(row[`recommendation_${slot}_description`]),
      };

      const existing = byName.get(name);
      if (!existing) {
        byName.set(name, next);
        continue;
      }

      byName.set(name, {
        name,
        narrator: existing.narrator || next.narrator,
        translator: existing.translator || next.translator,
        url: existing.url || next.url,
        description:
          (existing.description?.length || 0) >= (next.description?.length || 0)
            ? existing.description
            : next.description,
      });
    }
  }

  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'fa'));
}

async function upsertSuggestedBooks(catalog: CatalogBook[]) {
  let created = 0;
  let updated = 0;

  for (const [index, book] of catalog.entries()) {
    const existing = await prisma.suggestedBook.findFirst({
      where: { name: book.name },
      select: { id: true },
    });

    if (existing) {
      await prisma.suggestedBook.update({
        where: { id: existing.id },
        data: {
          narrator: book.narrator,
          translator: book.translator,
          url: book.url,
          description: book.description,
          characterName: null,
          order: index,
          isActive: true,
        },
      });
      updated += 1;
      console.log(`catalog update: ${book.name}`);
    } else {
      await prisma.suggestedBook.create({
        data: {
          name: book.name,
          narrator: book.narrator,
          translator: book.translator,
          url: book.url,
          description: book.description,
          characterName: null,
          order: index,
          isActive: true,
        },
      });
      created += 1;
      console.log(`catalog create: ${book.name}`);
    }
  }

  return { created, updated };
}

async function main() {
  const rows = parseCsv(readFileSync(CSV_PATH, 'utf8'));
  const catalog = collectCatalogBooks(rows);
  console.log(`catalog books from CSV: ${catalog.length}`);
  const catalogResult = await upsertSuggestedBooks(catalog);

  let updated = 0;
  let skippedMissing = 0;
  let skippedInvalidCharacter = 0;

  for (const row of rows) {
    const username = row.user_name?.trim();
    if (!username) continue;

    const matchedCharacter = row.matched_character?.trim() || '';
    if (!characterNames.has(matchedCharacter)) {
      console.warn(`skip invalid character: ${username} → ${matchedCharacter || '(empty)'}`);
      skippedInvalidCharacter += 1;
      continue;
    }

    const participant = await prisma.participant.findUnique({
      where: { username },
      select: { id: true, username: true },
    });

    if (!participant) {
      console.warn(`skip missing user: ${username}`);
      skippedMissing += 1;
      continue;
    }

    const books = [1, 2, 3]
      .map((slot, index) => {
        const name = cleanOptional(row[`recommendation_${slot}_name`]);
        if (!name) return null;
        return {
          participantId: participant.id,
          name,
          author: cleanOptional(row[`recommendation_${slot}_author`]),
          translator: cleanOptional(row[`recommendation_${slot}_translator`]),
          url: cleanOptional(row[`recommendation_${slot}_url`]),
          description: cleanOptional(row[`recommendation_${slot}_description`]),
          order: index,
        };
      })
      .filter((book): book is NonNullable<typeof book> => Boolean(book));

    await prisma.$transaction(async (tx) => {
      await tx.participant.update({
        where: { id: participant.id },
        data: { voiceCharacter: matchedCharacter },
      });
      await tx.participantBookRecommendation.deleteMany({
        where: { participantId: participant.id },
      });
      if (books.length > 0) {
        await tx.participantBookRecommendation.createMany({ data: books });
      }
    });

    updated += 1;
    console.log(`updated ${username} → ${matchedCharacter} (${books.length} books)`);
  }

  console.log('\nSummary');
  console.log(`  suggested books created: ${catalogResult.created}`);
  console.log(`  suggested books updated: ${catalogResult.updated}`);
  console.log(`  users updated: ${updated}`);
  console.log(`  skipped (missing user): ${skippedMissing}`);
  console.log(`  skipped (invalid character): ${skippedInvalidCharacter}`);
  console.log(`  csv rows: ${rows.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
