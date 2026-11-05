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

function buildTimeline(items: { createdAt: Date }[], days = 30) {
  const now = new Date();
  const timelineStart = new Date(now);
  timelineStart.setUTCDate(timelineStart.getUTCDate() - (days - 1));
  timelineStart.setUTCHours(0, 0, 0, 0);

  const timelineMap = new Map<string, number>();
  for (let i = 0; i < days; i += 1) {
    const day = new Date(timelineStart);
    day.setUTCDate(timelineStart.getUTCDate() + i);
    timelineMap.set(dayKey(day), 0);
  }
  for (const item of items) {
    const key = dayKey(item.createdAt);
    if (timelineMap.has(key)) timelineMap.set(key, (timelineMap.get(key) || 0) + 1);
  }
  return [...timelineMap.entries()].map(([date, count]) => ({ date, count }));
}

type Stage2Row = {
  participantId: string;
  freeMusic: number;
  freeNarrator: number;
  freeNarrative: number;
  premiumMusic: number;
  premiumNarrator: number;
  premiumNarrative: number;
  createdAt: Date;
  preferredTier: string;
  comment: string;
  group: {
    id: string;
    title: string;
    genre: { id: string; name: string };
  };
};

function freeAvg(item: Stage2Row) {
  return average([item.freeMusic, item.freeNarrator, item.freeNarrative]);
}

function premiumAvg(item: Stage2Row) {
  return average([item.premiumMusic, item.premiumNarrator, item.premiumNarrative]);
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
    stage2Groups,
    stage2Assignments,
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
        comment: true,
        group: {
          select: {
            id: true,
            title: true,
            genre: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.participant.findMany({
      select: {
        id: true,
        gender: true,
        age: true,
        favoriteGenre: true,
        audiobooksListened: true,
        contactType: true,
        voiceCharacter: true,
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
    prisma.stage2Group.findMany({
      select: {
        id: true,
        title: true,
        isActive: true,
        genre: { select: { name: true } },
        _count: { select: { evaluations: true, assignments: true } },
      },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.participantStage2GroupAssignment.findMany({
      select: { participantId: true },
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

  const evaluationsTimeline = buildTimeline(evaluations);
  const stage2Timeline = buildTimeline(stage2Evaluations);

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

  const stage2Rows = stage2Evaluations as Stage2Row[];

  const stage2ScoreValues = stage2Rows.flatMap((item) => [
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
    const chosen = stage2Rows.filter((item) => item.preferredTier === tier);
    return {
      music: average(stage2Rows.map((item) => item[musicKey])),
      narrator: average(stage2Rows.map((item) => item[narratorKey])),
      narrative: average(stage2Rows.map((item) => item[narrativeKey])),
      overall: average(
        stage2Rows.flatMap((item) => [item[musicKey], item[narratorKey], item[narrativeKey]]),
      ),
      users: new Set(chosen.map((item) => item.participantId)).size,
      selections: chosen.length,
    };
  }

  const stage2Comparison = {
    personalized: stage2Side('premium', 'premiumMusic', 'premiumNarrator', 'premiumNarrative'),
    formal: stage2Side('free', 'freeMusic', 'freeNarrator', 'freeNarrative'),
  };

  const stage2Preference = {
    personalized: stage2Comparison.personalized.selections,
    formal: stage2Comparison.formal.selections,
  };

  const stage2ScoreDistribution = [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    free:
      itemCount(stage2Rows, (item) => item.freeMusic === rating) +
      itemCount(stage2Rows, (item) => item.freeNarrator === rating) +
      itemCount(stage2Rows, (item) => item.freeNarrative === rating),
    premium:
      itemCount(stage2Rows, (item) => item.premiumMusic === rating) +
      itemCount(stage2Rows, (item) => item.premiumNarrator === rating) +
      itemCount(stage2Rows, (item) => item.premiumNarrative === rating),
  }));

  const stage2AspectDeltas = [
    {
      key: 'music' as const,
      label: 'موسیقی',
      freeAverage: average(stage2Rows.map((item) => item.freeMusic)),
      premiumAverage: average(stage2Rows.map((item) => item.premiumMusic)),
      delta: average(stage2Rows.map((item) => item.premiumMusic - item.freeMusic)),
      premiumWins: itemCount(stage2Rows, (item) => item.premiumMusic > item.freeMusic),
      freeWins: itemCount(stage2Rows, (item) => item.freeMusic > item.premiumMusic),
      ties: itemCount(stage2Rows, (item) => item.premiumMusic === item.freeMusic),
    },
    {
      key: 'narrator' as const,
      label: 'راوی',
      freeAverage: average(stage2Rows.map((item) => item.freeNarrator)),
      premiumAverage: average(stage2Rows.map((item) => item.premiumNarrator)),
      delta: average(stage2Rows.map((item) => item.premiumNarrator - item.freeNarrator)),
      premiumWins: itemCount(stage2Rows, (item) => item.premiumNarrator > item.freeNarrator),
      freeWins: itemCount(stage2Rows, (item) => item.freeNarrator > item.premiumNarrator),
      ties: itemCount(stage2Rows, (item) => item.premiumNarrator === item.freeNarrator),
    },
    {
      key: 'narrative' as const,
      label: 'لحن و ویژگی‌های روایی',
      freeAverage: average(stage2Rows.map((item) => item.freeNarrative)),
      premiumAverage: average(stage2Rows.map((item) => item.premiumNarrative)),
      delta: average(stage2Rows.map((item) => item.premiumNarrative - item.freeNarrative)),
      premiumWins: itemCount(stage2Rows, (item) => item.premiumNarrative > item.freeNarrative),
      freeWins: itemCount(stage2Rows, (item) => item.freeNarrative > item.premiumNarrative),
      ties: itemCount(stage2Rows, (item) => item.premiumNarrative === item.freeNarrative),
    },
  ];

  const groupStatsMap = new Map<
    string,
    {
      title: string;
      genre: string;
      evaluations: number;
      premiumSelections: number;
      freeSelections: number;
      freeScores: number[];
      premiumScores: number[];
    }
  >();

  for (const item of stage2Rows) {
    const key = item.group.id;
    const current = groupStatsMap.get(key) || {
      title: item.group.title,
      genre: item.group.genre.name,
      evaluations: 0,
      premiumSelections: 0,
      freeSelections: 0,
      freeScores: [],
      premiumScores: [],
    };
    current.evaluations += 1;
    if (item.preferredTier === 'premium') current.premiumSelections += 1;
    else current.freeSelections += 1;
    current.freeScores.push(item.freeMusic, item.freeNarrator, item.freeNarrative);
    current.premiumScores.push(item.premiumMusic, item.premiumNarrator, item.premiumNarrative);
    groupStatsMap.set(key, current);
  }

  const stage2ByGroup = [...groupStatsMap.values()]
    .map((item) => ({
      title: item.title,
      genre: item.genre,
      evaluations: item.evaluations,
      premiumSelections: item.premiumSelections,
      freeSelections: item.freeSelections,
      premiumShare: item.evaluations
        ? Number(((item.premiumSelections / item.evaluations) * 100).toFixed(1))
        : 0,
      freeAverage: average(item.freeScores),
      premiumAverage: average(item.premiumScores),
    }))
    .sort((a, b) => b.evaluations - a.evaluations);

  const genrePrefMap = new Map<
    string,
    { name: string; premium: number; free: number; freeScores: number[]; premiumScores: number[] }
  >();
  for (const item of stage2Rows) {
    const key = item.group.genre.id;
    const current = genrePrefMap.get(key) || {
      name: item.group.genre.name,
      premium: 0,
      free: 0,
      freeScores: [],
      premiumScores: [],
    };
    if (item.preferredTier === 'premium') current.premium += 1;
    else current.free += 1;
    current.freeScores.push(item.freeMusic, item.freeNarrator, item.freeNarrative);
    current.premiumScores.push(item.premiumMusic, item.premiumNarrator, item.premiumNarrative);
    genrePrefMap.set(key, current);
  }

  const stage2ByGenre = [...genrePrefMap.values()]
    .map((item) => {
      const total = item.premium + item.free;
      return {
        name: item.name,
        premium: item.premium,
        free: item.free,
        total,
        premiumShare: total ? Number(((item.premium / total) * 100).toFixed(1)) : 0,
        freeAverage: average(item.freeScores),
        premiumAverage: average(item.premiumScores),
      };
    })
    .sort((a, b) => b.total - a.total);

  const voiceCharacters = countBy(
    participants.filter((p) => p.voiceCharacter?.trim()),
    (p) => p.voiceCharacter!.trim(),
  );

  const assignedParticipantIds = new Set(stage2Assignments.map((item) => item.participantId));
  const participantsWithEvals = participants.filter((p) => p._count.evaluations > 0).length;
  const participantsWithStage2 = participants.filter((p) => p._count.stage2Evaluations > 0).length;
  const stage2CommentCount = stage2Rows.filter((item) => item.comment.trim().length > 0).length;
  const scoreLeadPremium = itemCount(stage2Rows, (item) => premiumAvg(item) > freeAvg(item));
  const scoreLeadFree = itemCount(stage2Rows, (item) => freeAvg(item) > premiumAvg(item));
  const scoreLeadTie = itemCount(stage2Rows, (item) => freeAvg(item) === premiumAvg(item));

  return NextResponse.json({
    overview: {
      totalEvaluations: evaluations.length,
      totalStage2Evaluations: stage2Evaluations.length,
      totalParticipants: participants.length,
      activeParticipants: participantsWithEvals,
      stage2Participants: participantsWithStage2,
      stage2AssignedParticipants: assignedParticipantIds.size,
      averageRating: average(evaluations.map((item) => item.rating)),
      averageStage2Rating: average(stage2ScoreValues),
      averageStage2Free: stage2Comparison.formal.overall,
      averageStage2Premium: stage2Comparison.personalized.overall,
      totalSamples: samples.length,
      activeSamples: samples.filter((s) => s.isActive).length,
      stage1Samples: samples.filter((s) => s.stage === 1).length,
      stage2Samples: samples.filter((s) => s.stage === 2).length,
      totalStage2Groups: stage2Groups.length,
      activeStage2Groups: stage2Groups.filter((g) => g.isActive).length,
      totalGenres: genres.length,
      totalNarrators: narrators.length,
      activeNarrators: narrators.filter((n) => n.isActive).length,
      voiceComments: evaluations.filter((item) => item.voiceUrl).length,
      textComments: evaluations.filter((item) => item.comment.trim().length > 0).length,
      stage2Comments: stage2CommentCount,
      voiceCharacterCount: voiceCharacters.reduce((sum, item) => sum + item.count, 0),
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
    stage2Preference,
    stage2Timeline,
    stage2ScoreDistribution,
    stage2AspectDeltas,
    stage2ByGroup,
    stage2ByGenre,
    stage2ScoreLeads: {
      premium: scoreLeadPremium,
      free: scoreLeadFree,
      tie: scoreLeadTie,
    },
    voiceCharacters,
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
    stage2GroupCoverage: stage2Groups
      .map((group) => ({
        title: group.title,
        genre: group.genre.name,
        assignments: group._count.assignments,
        evaluations: group._count.evaluations,
      }))
      .sort((a, b) => b.evaluations - a.evaluations || b.assignments - a.assignments)
      .slice(0, 10),
  });
}

function itemCount<T>(items: T[], predicate: (item: T) => boolean) {
  let count = 0;
  for (const item of items) {
    if (predicate(item)) count += 1;
  }
  return count;
}
