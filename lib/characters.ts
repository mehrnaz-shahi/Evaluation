export type AspectKey = 'tone' | 'pace' | 'energy' | 'mood' | 'music';

export type AspectValues = Record<AspectKey, number>;

export type VoiceCharacter = {
  name: string;
  src: string;
  desc: string;
  tint: string;
  ideal: AspectValues;
};

export const VOICE_CHARACTERS: VoiceCharacter[] = [
  {
    name: 'Nova',
    src: '/images/characters/NOVA.png',
    desc: 'نمایشی و سینمایی',
    tint: 'bg-fuchsia-50 text-fuchsia-800',
    ideal: { tone: 82, pace: 55, energy: 62, mood: 72, music: 90 },
  },
  {
    name: 'Luna',
    src: '/images/characters/LUNA.png',
    desc: 'لطیف و احساسی',
    tint: 'bg-violet-50 text-violet-800',
    ideal: { tone: 38, pace: 32, energy: 28, mood: 82, music: 48 },
  },
  {
    name: 'Pip',
    src: '/images/characters/PIP.png',
    desc: 'طبیعی و صمیمی',
    tint: 'bg-emerald-50 text-emerald-800',
    ideal: { tone: 50, pace: 48, energy: 46, mood: 52, music: 34 },
  },
  {
    name: 'Rex',
    src: '/images/characters/REX.png',
    desc: 'عمیق و مقتدر',
    tint: 'bg-indigo-50 text-indigo-800',
    ideal: { tone: 72, pace: 38, energy: 58, mood: 28, music: 24 },
  },
  {
    name: 'Zia',
    src: '/images/characters/ZIA.png',
    desc: 'پرانرژی و سرزنده',
    tint: 'bg-orange-50 text-orange-800',
    ideal: { tone: 58, pace: 82, energy: 90, mood: 60, music: 52 },
  },
  {
    name: 'Milo',
    src: '/images/characters/MILO.png',
    desc: 'گرم و آرام',
    tint: 'bg-amber-50 text-amber-800',
    ideal: { tone: 32, pace: 28, energy: 22, mood: 42, music: 30 },
  },
];

export const UNKNOWN_CHARACTER: VoiceCharacter = {
  name: 'Unknown',
  src: '/images/characters/UNKNOWN.png?v=2',
  desc: 'هنوز کشف نشده',
  tint: 'bg-slate-100 text-slate-700',
  ideal: { tone: 50, pace: 50, energy: 50, mood: 50, music: 50 },
};

export const DISPLAY_CHARACTERS: VoiceCharacter[] = [
  ...VOICE_CHARACTERS,
  UNKNOWN_CHARACTER,
];

export const AUDIO_ASPECTS: {
  key: AspectKey;
  label: string;
  low: string;
  high: string;
}[] = [
  { key: 'tone', label: 'لحن', low: 'آرام', high: 'نمایشی' },
  { key: 'pace', label: 'سرعت', low: 'آهسته', high: 'تند' },
  { key: 'energy', label: 'انرژی', low: 'ملایم', high: 'پرانرژی' },
  { key: 'mood', label: 'حالت صدا', low: 'جدی', high: 'احساسی' },
  { key: 'music', label: 'موسیقی', low: 'کم', high: 'غنی' },
];

export function clampAspect(value: number) {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function emptyAspects(): AspectValues {
  return { tone: 50, pace: 50, energy: 50, mood: 50, music: 50 };
}

function hashString(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function sampleAspects(sampleId: string): AspectValues {
  const hash = hashString(sampleId);
  const slot = (index: number) => 24 + ((hash >> (index * 5)) % 57);
  return {
    tone: slot(0),
    pace: slot(1),
    energy: slot(2),
    mood: slot(3),
    music: slot(4),
  };
}

export function parseAspects(raw: unknown): AspectValues {
  const fallback = emptyAspects();
  if (!raw || typeof raw !== 'object') return fallback;
  const record = raw as Record<string, unknown>;
  return {
    tone: clampAspect(Number(record.tone ?? fallback.tone)),
    pace: clampAspect(Number(record.pace ?? fallback.pace)),
    energy: clampAspect(Number(record.energy ?? fallback.energy)),
    mood: clampAspect(Number(record.mood ?? fallback.mood)),
    music: clampAspect(Number(record.music ?? fallback.music)),
  };
}

export function averageAspects(
  items: { aspects: AspectValues; rating: number }[],
): AspectValues {
  if (items.length === 0) return emptyAspects();
  const totals = emptyAspects();
  let weight = 0;
  for (const item of items) {
    const itemWeight = Math.max(1, item.rating);
    weight += itemWeight;
    (Object.keys(totals) as AspectKey[]).forEach((key) => {
      totals[key] += item.aspects[key] * itemWeight;
    });
  }
  (Object.keys(totals) as AspectKey[]).forEach((key) => {
    totals[key] = clampAspect(totals[key] / weight);
  });
  return totals;
}

export function pickVoiceCharacter(preference: AspectValues): VoiceCharacter {
  return VOICE_CHARACTERS.reduce((best, character) => {
    const bestDistance = aspectDistance(preference, best.ideal);
    const nextDistance = aspectDistance(preference, character.ideal);
    return nextDistance < bestDistance ? character : best;
  });
}

function aspectDistance(a: AspectValues, b: AspectValues) {
  return (Object.keys(a) as AspectKey[]).reduce((sum, key) => {
    const delta = a[key] - b[key];
    return sum + delta * delta;
  }, 0);
}

export function getVoiceCharacter(name?: string | null) {
  if (!name || name === UNKNOWN_CHARACTER.name) return null;
  return VOICE_CHARACTERS.find((item) => item.name === name) ?? null;
}

export function getDisplayCharacter(name?: string | null) {
  return getVoiceCharacter(name) ?? UNKNOWN_CHARACTER;
}

export function isUnknownCharacter(character?: Pick<VoiceCharacter, 'name'> | null) {
  return !character || character.name === UNKNOWN_CHARACTER.name;
}

export function preferenceSummary(preference: AspectValues) {
  return AUDIO_ASPECTS.map((aspect) => {
    const value = preference[aspect.key];
    const leaning = value < 45 ? aspect.low : value > 55 ? aspect.high : 'متعادل';
    return { ...aspect, value, leaning };
  });
}
