import { STAGE1_OPEN } from './evaluation-flow';

export const GENDER_OPTIONS = [
  { value: 'female', label: 'زن' },
  { value: 'male', label: 'مرد' },
  { value: 'prefer_not', label: 'ترجیح می‌دهم نگویم' },
] as const;

export const FALLBACK_GENRES = ['داستانی', 'عاشقانه', 'جنایی', 'تاریخی', 'خودیاری', 'سایر'];

export type Gender = (typeof GENDER_OPTIONS)[number]['value'];

export function genderLabel(value?: string | null) {
  return GENDER_OPTIONS.find((item) => item.value === value)?.label || value || '—';
}

export function hasDemographics(participant: object) {
  const profile = participant as {
    age?: number | null;
    audiobooksListened?: number | null;
    favoriteGenre?: string | null;
    gender?: string | null;
  };
  return (
    profile.age != null &&
    profile.audiobooksListened != null &&
    Boolean(profile.favoriteGenre?.trim()) &&
    Boolean(profile.gender)
  );
}

export function needsProfileSetup(participant: object, setupDoneFor?: string | null) {
  // Demographics were collected in stage 1; skip when stage 1 is closed.
  if (!STAGE1_OPEN) return false;

  const profile = participant as { publicId?: string };
  if (setupDoneFor && profile.publicId && setupDoneFor === profile.publicId) return false;
  return !hasDemographics(participant);
}
