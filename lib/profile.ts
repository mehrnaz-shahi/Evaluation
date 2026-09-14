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
