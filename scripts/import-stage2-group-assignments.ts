import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { prisma } from '../lib/prisma';
import { setStage2GroupAssignments } from '../lib/stage2-groups';

const CSV_PATH = resolve(process.cwd(), 'data/recommendation/eval_user_suggested_book.csv');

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

/** Strip diacritics / ZWNJ so CSV titles match DB group titles. */
function normalizeTitle(value: string) {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/\u200c/g, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  const rows = parseCsv(readFileSync(CSV_PATH, 'utf8'));
  const groups = await prisma.stage2Group.findMany({
    where: { isActive: true },
    select: { id: true, title: true },
  });

  const groupsByTitle = new Map<string, { id: string; title: string }>();
  for (const group of groups) {
    groupsByTitle.set(normalizeTitle(group.title), group);
  }

  console.log(`active stage-2 groups: ${groups.length}`);
  for (const group of groups) {
    console.log(`  · ${group.title}`);
  }

  let assigned = 0;
  let skippedMissingUser = 0;
  let skippedMissingGroup = 0;

  for (const row of rows) {
    const username = row.user_name?.trim();
    const bookName = row.suggested_book_name?.trim();
    if (!username || !bookName) continue;

    const group = groupsByTitle.get(normalizeTitle(bookName));
    if (!group) {
      console.warn(`skip missing group: ${username} → ${bookName}`);
      skippedMissingGroup += 1;
      continue;
    }

    const participant = await prisma.participant.findUnique({
      where: { username },
      select: { id: true, username: true },
    });
    if (!participant) {
      console.warn(`skip missing user: ${username}`);
      skippedMissingUser += 1;
      continue;
    }

    await setStage2GroupAssignments(participant.id, [group.id]);
    assigned += 1;
    console.log(`assigned ${username} → ${group.title}`);
  }

  console.log('\nSummary');
  console.log(`  assigned: ${assigned}`);
  console.log(`  skipped (missing user): ${skippedMissingUser}`);
  console.log(`  skipped (missing group): ${skippedMissingGroup}`);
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
