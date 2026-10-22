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

function makeSlug(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function listStage2Groups() {
  return prisma.stage2Group.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    include: groupInclude,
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
}>(group: T) {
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
}>(groups: T[]) {
  return Promise.all(groups.map(withPlayableGroupAudio));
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
  description?: string;
  genreId: string;
  author?: string;
  narrator?: string;
  freeAudioUrl: string;
  premiumAudioUrl: string;
  order?: number;
}) {
  const title = input.title.trim();
  if (title.length < 2) throw new Error('عنوان گروه باید حداقل ۲ کاراکتر باشد.');

  const genre = await prisma.genre.findUnique({ where: { id: input.genreId }, select: { id: true } });
  if (!genre) throw new Error('ژانر انتخاب‌شده معتبر نیست.');

  return prisma.$transaction(async (tx) => {
    const freeSample = await tx.audiobookSample.create({
      data: {
        slug: makeSlug('stage2-free'),
        title: `${title} · رایگان`,
        description: input.description?.trim() || null,
        author: input.author?.trim() || null,
        narrator: input.narrator?.trim() || null,
        audioUrl: input.freeAudioUrl,
        stage: PERSONAL_STAGE,
        genreId: input.genreId,
        order: input.order ?? 0,
        isActive: true,
      },
    });
    const premiumSample = await tx.audiobookSample.create({
      data: {
        slug: makeSlug('stage2-premium'),
        title: `${title} · ویژه`,
        description: input.description?.trim() || null,
        author: input.author?.trim() || null,
        narrator: input.narrator?.trim() || null,
        audioUrl: input.premiumAudioUrl,
        stage: PERSONAL_STAGE,
        genreId: input.genreId,
        order: (input.order ?? 0) + 1,
        isActive: true,
      },
    });

    return tx.stage2Group.create({
      data: {
        title,
        description: input.description?.trim() || null,
        genreId: input.genreId,
        freeSampleId: freeSample.id,
        premiumSampleId: premiumSample.id,
        order: input.order ?? 0,
        isActive: true,
      },
      include: groupInclude,
    });
  });
}

export async function updateStage2Group(
  id: string,
  input: {
    title?: string;
    description?: string | null;
    genreId?: string;
    author?: string | null;
    narrator?: string | null;
    freeAudioUrl?: string;
    premiumAudioUrl?: string;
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

  if (input.genreId) {
    const genre = await prisma.genre.findUnique({ where: { id: input.genreId }, select: { id: true } });
    if (!genre) throw new Error('ژانر انتخاب‌شده معتبر نیست.');
  }

  return prisma.$transaction(async (tx) => {
    const title = input.title?.trim();
    const sharedSampleData = {
      ...(title ? { title } : {}),
      ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
      ...(input.author !== undefined ? { author: input.author?.trim() || null } : {}),
      ...(input.narrator !== undefined ? { narrator: input.narrator?.trim() || null } : {}),
      ...(input.genreId ? { genreId: input.genreId } : {}),
    };

    if (Object.keys(sharedSampleData).length > 0 || input.freeAudioUrl) {
      await tx.audiobookSample.update({
        where: { id: current.freeSampleId },
        data: {
          ...sharedSampleData,
          ...(title ? { title: `${title} · رایگان` } : {}),
          ...(input.freeAudioUrl ? { audioUrl: input.freeAudioUrl } : {}),
        },
      });
    }
    if (Object.keys(sharedSampleData).length > 0 || input.premiumAudioUrl) {
      await tx.audiobookSample.update({
        where: { id: current.premiumSampleId },
        data: {
          ...sharedSampleData,
          ...(title ? { title: `${title} · ویژه` } : {}),
          ...(input.premiumAudioUrl ? { audioUrl: input.premiumAudioUrl } : {}),
        },
      });
    }

    return tx.stage2Group.update({
      where: { id },
      data: {
        ...(title ? { title } : {}),
        ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
        ...(input.genreId ? { genreId: input.genreId } : {}),
        ...(input.order !== undefined ? { order: input.order } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      include: groupInclude,
    });
  });
}

export async function deleteStage2Group(id: string) {
  const group = await prisma.stage2Group.findUnique({
    where: { id },
    select: { id: true, freeSampleId: true, premiumSampleId: true },
  });
  if (!group) throw new Error('گروه پیدا نشد.');

  await prisma.$transaction(async (tx) => {
    await tx.stage2Evaluation.deleteMany({ where: { groupId: id } });
    await tx.participantStage2GroupAssignment.deleteMany({ where: { groupId: id } });
    await tx.stage2Group.delete({ where: { id } });
    await tx.audiobookSample.deleteMany({
      where: { id: { in: [group.freeSampleId, group.premiumSampleId] } },
    });
  });
}
