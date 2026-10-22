import { prisma } from '@/lib/prisma';
import { PERSONAL_STAGE } from '@/lib/sample-stage';
import { playableAudioUrl } from '@/lib/audio';

export type Stage2Tier = 'free' | 'premium';

const sampleSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  author: true,
  narrator: true,
  audioUrl: true,
  genre: { select: { id: true, name: true } },
} as const;

const groupInclude = {
  genre: { select: { id: true, name: true } },
  freeSample: { select: sampleSelect },
  premiumSample: { select: sampleSelect },
  _count: { select: { assignments: true, evaluations: true } },
} as const;

async function resolveStage2Samples(freeSampleId: string, premiumSampleId: string) {
  if (freeSampleId === premiumSampleId) {
    throw new Error('نسخه رایگان و ویژه باید دو نمونه متفاوت باشند.');
  }

  const [freeSample, premiumSample] = await Promise.all([
    prisma.audiobookSample.findFirst({
      where: { id: freeSampleId, stage: PERSONAL_STAGE, isActive: true },
      select: { id: true, genreId: true },
    }),
    prisma.audiobookSample.findFirst({
      where: { id: premiumSampleId, stage: PERSONAL_STAGE, isActive: true },
      select: { id: true, genreId: true },
    }),
  ]);

  if (!freeSample || !premiumSample) {
    throw new Error('فقط نمونه‌های فعال مرحله دوم قابل انتخاب هستند.');
  }

  return { freeSample, premiumSample };
}

async function assertSamplesAvailable(
  freeSampleId: string,
  premiumSampleId: string,
  excludeGroupId?: string,
) {
  const [freeUsed, premiumUsed] = await Promise.all([
    prisma.stage2Group.findFirst({
      where: {
        ...(excludeGroupId ? { id: { not: excludeGroupId } } : {}),
        OR: [{ freeSampleId }, { premiumSampleId: freeSampleId }],
      },
      select: { id: true, title: true },
    }),
    prisma.stage2Group.findFirst({
      where: {
        ...(excludeGroupId ? { id: { not: excludeGroupId } } : {}),
        OR: [{ freeSampleId: premiumSampleId }, { premiumSampleId }],
      },
      select: { id: true, title: true },
    }),
  ]);
  if (freeUsed) throw new Error(`نمونه شخصی‌سازی‌نشده قبلاً در گروه «${freeUsed.title}» استفاده شده است.`);
  if (premiumUsed) throw new Error(`نمونه شخصی‌سازی‌شده قبلاً در گروه «${premiumUsed.title}» استفاده شده است.`);
}

export async function listStage2Groups() {
  return prisma.stage2Group.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    include: groupInclude,
  });
}

export async function listStage2SampleOptions() {
  return prisma.audiobookSample.findMany({
    where: { isActive: true, stage: PERSONAL_STAGE },
    orderBy: [{ order: 'asc' }, { title: 'asc' }],
    select: {
      id: true,
      title: true,
      author: true,
      narrator: true,
      audioUrl: true,
      genreId: true,
      genre: { select: { id: true, name: true } },
    },
  });
}

export async function listActiveStage2Groups() {
  return prisma.stage2Group.findMany({
    where: { isActive: true },
    orderBy: [{ order: 'asc' }, { title: 'asc' }],
    include: {
      genre: { select: { id: true, name: true } },
      freeSample: { select: sampleSelect },
      premiumSample: { select: sampleSelect },
    },
  });
}

export async function getAssignedStage2Groups(participantId: string) {
  const rows = await prisma.participantStage2GroupAssignment.findMany({
    where: { participantId, group: { isActive: true } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    include: {
      group: {
        include: {
          genre: { select: { id: true, name: true } },
          freeSample: { select: sampleSelect },
          premiumSample: { select: sampleSelect },
        },
      },
    },
  });
  return rows.map((row) => row.group);
}

export async function withPlayableGroupAudio<T extends {
  freeSample: { audioUrl: string };
  premiumSample: { audioUrl: string };
}>(group: T): Promise<T> {
  const [freeUrl, premiumUrl] = await Promise.all([
    playableAudioUrl(group.freeSample.audioUrl),
    playableAudioUrl(group.premiumSample.audioUrl),
  ]);
  return {
    ...group,
    freeSample: { ...group.freeSample, audioUrl: freeUrl },
    premiumSample: { ...group.premiumSample, audioUrl: premiumUrl },
  };
}

export async function withPlayableGroupAudioMany<T extends {
  freeSample: { audioUrl: string };
  premiumSample: { audioUrl: string };
}>(groups: T[]): Promise<T[]> {
  return Promise.all(groups.map((group) => withPlayableGroupAudio(group)));
}

export async function setStage2GroupAssignments(participantId: string, groupIds: string[]) {
  const uniqueIds = [...new Set(groupIds.map((id) => id.trim()).filter(Boolean))];
  const groups = await prisma.stage2Group.findMany({
    where: { id: { in: uniqueIds }, isActive: true },
    select: { id: true },
  });
  if (groups.length !== uniqueIds.length) {
    throw new Error('یکی از گروه‌های انتخاب‌شده برای مرحله دوم معتبر یا فعال نیست.');
  }

  const byId = new Set(groups.map((group) => group.id));
  const ordered = uniqueIds.filter((id) => byId.has(id));

  await prisma.$transaction(async (tx) => {
    await tx.participantStage2GroupAssignment.deleteMany({ where: { participantId } });
    if (ordered.length === 0) return;
    await tx.participantStage2GroupAssignment.createMany({
      data: ordered.map((groupId, index) => ({
        participantId,
        groupId,
        sortOrder: index,
      })),
    });
  });

  return getAssignedStage2Groups(participantId);
}

export async function createStage2Group(input: {
  title: string;
  author?: string;
  freeSampleId: string;
  premiumSampleId: string;
  order?: number;
}) {
  const title = input.title.trim();
  if (title.length < 2) throw new Error('نام کتاب باید حداقل ۲ کاراکتر باشد.');

  const { freeSample, premiumSample } = await resolveStage2Samples(
    input.freeSampleId,
    input.premiumSampleId,
  );
  await assertSamplesAvailable(freeSample.id, premiumSample.id);

  return prisma.stage2Group.create({
    data: {
      title,
      author: input.author?.trim() || null,
      genreId: freeSample.genreId,
      freeSampleId: freeSample.id,
      premiumSampleId: premiumSample.id,
      order: input.order ?? 0,
      isActive: true,
    },
    include: groupInclude,
  });
}

export async function updateStage2Group(
  id: string,
  input: {
    title?: string;
    author?: string | null;
    freeSampleId?: string;
    premiumSampleId?: string;
    order?: number;
    isActive?: boolean;
  },
) {
  const current = await prisma.stage2Group.findUnique({
    where: { id },
    select: {
      id: true,
      freeSampleId: true,
      premiumSampleId: true,
    },
  });
  if (!current) throw new Error('گروه پیدا نشد.');

  const title = input.title?.trim();
  if (title !== undefined && title.length < 2) {
    throw new Error('نام کتاب باید حداقل ۲ کاراکتر باشد.');
  }

  const nextFreeId = input.freeSampleId ?? current.freeSampleId;
  const nextPremiumId = input.premiumSampleId ?? current.premiumSampleId;
  const samplesChanged =
    nextFreeId !== current.freeSampleId || nextPremiumId !== current.premiumSampleId;

  let genreId: string | undefined;
  if (samplesChanged || input.freeSampleId || input.premiumSampleId) {
    const { freeSample, premiumSample } = await resolveStage2Samples(nextFreeId, nextPremiumId);
    await assertSamplesAvailable(freeSample.id, premiumSample.id, id);
    genreId = freeSample.genreId;
  }

  return prisma.stage2Group.update({
    where: { id },
    data: {
      ...(title ? { title } : {}),
      ...(input.author !== undefined ? { author: input.author?.trim() || null } : {}),
      ...(samplesChanged
        ? {
            freeSampleId: nextFreeId,
            premiumSampleId: nextPremiumId,
            ...(genreId ? { genreId } : {}),
          }
        : {}),
      ...(input.order !== undefined ? { order: input.order } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: groupInclude,
  });
}

export async function deleteStage2Group(id: string) {
  const group = await prisma.stage2Group.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!group) throw new Error('گروه پیدا نشد.');

  await prisma.$transaction(async (tx) => {
    await tx.stage2Evaluation.deleteMany({ where: { groupId: id } });
    await tx.participantStage2GroupAssignment.deleteMany({ where: { groupId: id } });
    await tx.stage2Group.delete({ where: { id } });
  });
}
