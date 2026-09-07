import { prisma } from './prisma';

const sampleSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  coverImage: true,
  audioUrl: true,
  order: true,
  genre: { select: { id: true, name: true } },
} as const;

function pickRandom<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

export async function getOrCreateAssignedSamples(participantId: string) {
  const genres = await prisma.genre.findMany({
    where: { samples: { some: { isActive: true } } },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      samples: { where: { isActive: true }, select: { id: true } },
    },
  });

  const existing = await prisma.participantAssignment.findMany({
    where: { participantId },
    select: { id: true, genreId: true, sample: { select: { id: true, isActive: true } } },
  });
  const byGenre = new Map(existing.map((item) => [item.genreId, item]));

  for (const genre of genres) {
    const current = byGenre.get(genre.id);
    if (current?.sample.isActive) continue;
    if (genre.samples.length === 0) continue;
    const sample = pickRandom(genre.samples);
    if (current) {
      await prisma.participantAssignment.update({
        where: { id: current.id },
        data: { sampleId: sample.id },
      });
    } else {
      await prisma.participantAssignment.create({
        data: { participantId, genreId: genre.id, sampleId: sample.id },
      });
    }
  }

  const assignments = await prisma.participantAssignment.findMany({
    where: { participantId, sample: { isActive: true } },
    orderBy: { genre: { name: 'asc' } },
    select: { sample: { select: sampleSelect } },
  });

  return assignments.map((item) => item.sample);
}
