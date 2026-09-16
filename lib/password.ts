import { /* createHash, */ randomBytes, scryptSync, timingSafeEqual } from 'crypto';

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  try {
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function normalizeContact(value: string) {
  return value.trim().toLowerCase().replace(/[\s\u200c-]/g, '');
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

// Email password recovery is disabled.
// export function hashResetToken(token: string) {
//   return createHash('sha256').update(token).digest('hex');
// }
//
// export function createResetToken() {
//   return randomBytes(32).toString('hex');
// }
