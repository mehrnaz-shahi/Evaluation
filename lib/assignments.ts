import { prisma } from './prisma';
import { EVALUATION_STAGE, PERSONAL_STAGE } from './sample-stage';

export const REQUIRED_SAMPLE_COUNT = 4;
export const OPTIONAL_SAMPLE_COUNT = 2;
export const MAX_ASSIGNED_SAMPLES = REQUIRED_SAMPLE_COUNT + OPTIONAL_SAMPLE_COUNT;

const sampleSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  author: true,
  translator: true,
  narrator: true,
  coverImage: true,
  audioUrl: true,
  order: true,
  genre: { select: { id: true, name: true } },
} as const;

type SampleLoad = {
  id: string;
  genreId: string;
  evaluations: number;
  assignments: number;
};

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function weightedPick<T>(items: T[], weightOf: (item: T) => number) {
  if (items.length === 1) return items[0];
  const weights = items.map((item) => Math.max(weightOf(item), 0.0001));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = Math.random() * total;
  for (let i = 0; i < items.length; i += 1) {
    cursor -= weights[i];
    if (cursor <= 0) return items[i];
  }
  return items[items.length - 1];
}

function sampleWeight(sample: SampleLoad) {
  const load = sample.evaluations + sample.assignments * 0.35;
  return 1 / (1 + load) ** 2;
}

function pickBalancedSample(candidates: SampleLoad[]) {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  const reviewCounts = candidates.map((item) => item.evaluations);
  const minReviews = Math.min(...reviewCounts);
  const maxReviews = Math.max(...reviewCounts);
  const slack = Math.max(1, Math.floor((maxReviews - minReviews) / 2));
  const preferred = candidates.filter((item) => item.evaluations <= minReviews + slack);
  const pool = preferred.length > 0 ? preferred : candidates;

  return weightedPick(pool, sampleWeight);
}

function selectBalancedSamples(samples: SampleLoad[], limit: number) {
  const byGenre = new Map<string, SampleLoad[]>();
  for (const sample of samples) {
    const list = byGenre.get(sample.genreId) ?? [];
    list.push(sample);
    byGenre.set(sample.genreId, list);
  }

  const picked: SampleLoad[] = [];
  const pickedIds = new Set<string>();

  for (const genreId of shuffle([...byGenre.keys()])) {
    if (picked.length >= limit) break;
    const chosen = pickBalancedSample((byGenre.get(genreId) ?? []).filter((item) => !pickedIds.has(item.id)));
    if (!chosen) continue;
    picked.push(chosen);
    pickedIds.add(chosen.id);
  }

  const remaining = samples.filter((item) => !pickedIds.has(item.id));
  while (picked.length < limit && remaining.length > 0) {
    const chosen = pickBalancedSample(remaining);
    if (!chosen) break;
    picked.push(chosen);
    pickedIds.add(chosen.id);
    const index = remaining.findIndex((item) => item.id === chosen.id);
    if (index >= 0) remaining.splice(index, 1);
  }

  return shuffle(picked).slice(0, limit);
}

export async function getOrCreateAssignedSamples(participantId: string) {
  const existing = await prisma.participantAssignment.findMany({
    where: { participantId, sample: { isActive: true, stage: EVALUATION_STAGE } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    select: {
      sample: { select: sampleSelect },
    },
  });

  if (existing.length > 0) {
    return existing.map((item) => item.sample);
  }

  const activeSamples = await prisma.audiobookSample.findMany({
    where: { isActive: true, stage: EVALUATION_STAGE },
    select: {
      id: true,
      genreId: true,
      _count: { select: { evaluations: true, assignments: true } },
    },
  });

  const selected = selectBalancedSamples(
    activeSamples.map((sample) => ({
      id: sample.id,
      genreId: sample.genreId,
      evaluations: sample._count.evaluations,
      assignments: sample._count.assignments,
    })),
    MAX_ASSIGNED_SAMPLES,
  );

  if (selected.length > 0) {
    await prisma.participantAssignment.createMany({
      data: selected.map((sample, index) => ({
        participantId,
        genreId: sample.genreId,
        sampleId: sample.id,
        isOptional: index >= REQUIRED_SAMPLE_COUNT,
        sortOrder: index,
      })),
    });
  }

  const assignments = await prisma.participantAssignment.findMany({
    where: { participantId, sample: { isActive: true, stage: EVALUATION_STAGE } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    select: {
      sample: { select: sampleSelect },
    },
  });

  return assignments.map((item) => item.sample);
}

const stage2Select = {
  id: true,
  slug: true,
  title: true,
  description: true,
  author: true,
  narrator: true,
  audioUrl: true,
  genre: { select: { name: true } },
} as const;

/** Stage-2 samples shown to a user — only those assigned by admin. */
export async function getStage2Samples(participantId: string) {
  const existing = await prisma.participantAssignment.findMany({
    where: { participantId, sample: { isActive: true, stage: PERSONAL_STAGE } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    select: { sample: { select: stage2Select } },
  });
  return existing.map((item) => item.sample);
}

/** @deprecated Use getStage2Samples — auto-assign removed; admin assigns stage 2 audio. */
export async function getOrCreateStage2Samples(participantId: string) {
  return getStage2Samples(participantId);
}

export async function listStage2AssignmentOptions() {
  return prisma.audiobookSample.findMany({
    where: { isActive: true, stage: PERSONAL_STAGE },
    orderBy: [{ order: 'asc' }, { title: 'asc' }],
    select: {
      id: true,
      title: true,
      author: true,
      narrator: true,
      audioUrl: true,
      genre: { select: { id: true, name: true } },
    },
  });
}

export async function setStage2Assignments(participantId: string, sampleIds: string[]) {
  const uniqueIds = [...new Set(sampleIds.map((id) => id.trim()).filter(Boolean))];
  const samples = await prisma.audiobookSample.findMany({
    where: { id: { in: uniqueIds }, stage: PERSONAL_STAGE, isActive: true },
    select: { id: true, genreId: true },
  });

  if (samples.length !== uniqueIds.length) {
    throw new Error('یکی از نمونه‌های انتخاب‌شده برای مرحله دوم معتبر یا فعال نیست.');
  }

  const byId = new Map(samples.map((sample) => [sample.id, sample]));
  const ordered = uniqueIds.map((id) => byId.get(id)!);

  await prisma.$transaction(async (tx) => {
    await tx.participantAssignment.deleteMany({
      where: { participantId, sample: { stage: PERSONAL_STAGE } },
    });
    if (ordered.length === 0) return;
    await tx.participantAssignment.createMany({
      data: ordered.map((sample, index) => ({
        participantId,
        genreId: sample.genreId,
        sampleId: sample.id,
        isOptional: false,
        sortOrder: 100 + index,
      })),
    });
  });

  return getStage2Samples(participantId);
}
