const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** Convert Latin digits in a string/number to Persian digits. */
export function toFaDigits(value: string | number | Array<string | number> | null | undefined) {
  if (value == null) return '';
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null) return '';
  return String(raw).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)] ?? digit);
}

/** Format a number with Persian digits (optional fixed fraction digits). */
export function formatFaNumber(
  value: string | number | null | undefined,
  options?: { fallback?: string; maximumFractionDigits?: number },
) {
  if (value == null || value === '') return options?.fallback ?? '—';
  const numeric = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(numeric)) return toFaDigits(value);

  const formatted = numeric.toLocaleString('en-US', {
    maximumFractionDigits: options?.maximumFractionDigits ?? 2,
  });
  return toFaDigits(formatted);
}
