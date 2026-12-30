import type { Prisma } from '@prisma/client';

const sampleDetails = {
  id: true,
  title: true,
  narrator: true,
  translator: true,
} satisfies Prisma.AudiobookSampleSelect;

export const adminStage2EvaluationSelect = {
  id: true,
  preferredTier: true,
  freeMusic: true,
  freeNarrator: true,
  freeNarrative: true,
  premiumMusic: true,
  premiumNarrator: true,
  premiumNarrative: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
  group: {
    select: {
      id: true,
      title: true,
      author: true,
      genre: { select: { name: true } },
      freeSample: { select: sampleDetails },
      premiumSample: { select: sampleDetails },
    },
  },
} satisfies Prisma.Stage2EvaluationSelect;
