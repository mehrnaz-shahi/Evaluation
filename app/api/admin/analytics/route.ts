import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function average(values: number[]) {
  if (!values.length) return 0;
  return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
}

function countBy<T>(items: T[], keyFn: (item: T) => string) {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = keyFn(item);
    map.set(key, (map.get(key) || 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const [
    evaluations,
    stage2Evaluations,
    participants,
    samples,
    genres,
    narrators,
  ] = await Promise.all([
    prisma.evaluation.findMany({
      select: {
        rating: true,
        comment: true,
        voiceUrl: true,
        createdAt: true,
        sample: {
          select: {
            id: true,
            title: true,
            stage: true,
            genre: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.stage2Evaluation.findMany({
      select: {
        participantId: true,
        freeMusic: true,
        freeNarrator: true,
        freeNarrative: true,
        premiumMusic: true,
        premiumNarrator: true,
        premiumNarrative: true,
        createdAt: true,
        preferredTier: true,
        group: { select: { id: true, title: true } },
      },
    }),
    prisma.participant.findMany({
      select: {
        gender: true,
        age: true,
        favoriteGenre: true,
        audiobooksListened: true,
        contactType: true,
        createdAt: true,
        _count: { select: { evaluations: true, stage2Evaluations: true } },
      },
    }),
    prisma.audiobookSample.findMany({
      select: {
        id: true,
        title: true,
        isActive: true,
        stage: true,
        genre: { select: { name: true } },
        _count: { select: { evaluations: true } },
      },
    }),
    prisma.genre.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { samples: true } },
      },
    }),
    prisma.narrator.findMany({
      select: { id: true, isActive: true },
    }),
  ]);

  const ratingDistribution = [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    count: evaluations.filter((item) => item.rating === rating).length,
  }));

  const genreMap = new Map<string, { name: string; ratings: number[]; count: number }>();
  for (const item of evaluations) {
    const key = item.sample.genre.id;
    const current = genreMap.get(key) || { name: item.sample.genre.name, ratings: [], count: 0 };
    current.ratings.push(item.rating);
    current.count += 1;
    genreMap.set(key, current);
  }
  const ratingsByGenre = [...genreMap.values()]
    .map((item) => ({
      name: item.name,
      count: item.count,
      average: average(item.ratings),
    }))
    .sort((a, b) => b.count - a.count);

  const sampleMap = new Map<string, { title: string; genre: string; ratings: number[]; count: number }>();
  for (const item of evaluations) {
    const key = item.sample.id;
    const current = sampleMap.get(key) || {
      title: item.sample.title,
      genre: item.sample.genre.name,
      ratings: [],
      count: 0,
    };
    current.ratings.push(item.rating);
    current.count += 1;
    sampleMap.set(key, current);
  }
  const topSamples = [...sampleMap.values()]
    .map((item) => ({
      title: item.title,
      genre: item.genre,
      count: item.count,
      average: average(item.ratings),
    }))
    .sort((a, b) => b.count - a.count || b.average - a.average)
    .slice(0, 8);

  const now = new Date();
  const days = 30;
  const timelineStart = new Date(now);
  timelineStart.setUTCDate(timelineStart.getUTCDate() - (days - 1));
  timelineStart.setUTCHours(0, 0, 0, 0);

  const timelineMap = new Map<string, number>();
  for (let i = 0; i < days; i += 1) {
    const day = new Date(timelineStart);
    day.setUTCDate(timelineStart.getUTCDate() + i);
    timelineMap.set(dayKey(day), 0);
  }
  for (const item of evaluations) {
    const key = dayKey(item.createdAt);
    if (timelineMap.has(key)) timelineMap.set(key, (timelineMap.get(key) || 0) + 1);
  }
  const evaluationsTimeline = [...timelineMap.entries()].map(([date, count]) => ({ date, count }));

  const ageBuckets = [
    { label: 'زیر ۱۸', min: 0, max: 17 },
    { label: '۱۸–۲۴', min: 18, max: 24 },
    { label: '۲۵–۳۴', min: 25, max: 34 },
    { label: '۳۵–۴۴', min: 35, max: 44 },
    { label: '۴۵+', min: 45, max: 200 },
  ].map((bucket) => ({
    label: bucket.label,
    count: participants.filter((p) => p.age != null && p.age >= bucket.min && p.age <= bucket.max).length,
  }));

  const genderDistribution = countBy(
    participants.filter((p) => p.gender),
    (p) => p.gender || 'unknown',
  );

  const favoriteGenres = countBy(
    participants.filter((p) => p.favoriteGenre?.trim()),
    (p) => p.favoriteGenre!.trim(),
  ).slice(0, 8);

  const contactTypes = countBy(
    participants.filter((p) => p.contactType),
    (p) => p.contactType || 'other',
  );

  const stage2ScoreValues = stage2Evaluations.flatMap((item) => [
    item.freeMusic,
    item.freeNarrator,
    item.freeNarrative,
    item.premiumMusic,
    item.premiumNarrator,
    item.premiumNarrative,
  ]);

  function stage2Side(
    tier: 'premium' | 'free',
    musicKey: 'premiumMusic' | 'freeMusic',
    narratorKey: 'premiumNarrator' | 'freeNarrator',
    narrativeKey: 'premiumNarrative' | 'freeNarrative',
  ) {
    const chosen = stage2Evaluations.filter((item) => item.preferredTier === tier);
    return {
      music: average(stage2Evaluations.map((item) => item[musicKey])),
      narrator: average(stage2Evaluations.map((item) => item[narratorKey])),
      narrative: average(stage2Evaluations.map((item) => item[narrativeKey])),
      users: new Set(chosen.map((item) => item.participantId)).size,
      selections: chosen.length,
    };
  }

  const stage2Comparison = {
    personalized: stage2Side('premium', 'premiumMusic', 'premiumNarrator', 'premiumNarrative'),
    formal: stage2Side('free', 'freeMusic', 'freeNarrator', 'freeNarrative'),
  };

  const participantsWithEvals = participants.filter((p) => p._count.evaluations > 0).length;
  const participantsWithStage2 = participants.filter((p) => p._count.stage2Evaluations > 0).length;

  return NextResponse.json({
    overview: {
      totalEvaluations: evaluations.length,
      totalStage2Evaluations: stage2Evaluations.length,
      totalParticipants: participants.length,
      activeParticipants: participantsWithEvals,
      stage2Participants: participantsWithStage2,
      averageRating: average(evaluations.map((item) => item.rating)),
      averageStage2Rating: average(stage2ScoreValues),
      totalSamples: samples.length,
      activeSamples: samples.filter((s) => s.isActive).length,
      stage1Samples: samples.filter((s) => s.stage === 1).length,
      stage2Samples: samples.filter((s) => s.stage === 2).length,
      totalGenres: genres.length,
      totalNarrators: narrators.length,
      activeNarrators: narrators.filter((n) => n.isActive).length,
      voiceComments: evaluations.filter((item) => item.voiceUrl).length,
      textComments: evaluations.filter((item) => item.comment.trim().length > 0).length,
    },
    ratingDistribution,
    ratingsByGenre,
    topSamples,
    evaluationsTimeline,
    genderDistribution,
    ageBuckets,
    favoriteGenres,
    contactTypes,
    stage2Comparison,
    samplesByStage: [
      { label: 'مرحله ۱', count: samples.filter((s) => s.stage === 1).length },
      { label: 'مرحله ۲', count: samples.filter((s) => s.stage === 2).length },
    ],
    sampleCoverage: samples
      .map((sample) => ({
        title: sample.title,
        genre: sample.genre.name,
        stage: sample.stage,
        evaluations: sample._count.evaluations,
        stage2Evaluations: 0,
      }))
      .sort((a, b) => b.evaluations - a.evaluations)
      .slice(0, 10),
  });
}
