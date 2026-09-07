import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const ADMIN_COOKIE = 'audiobook_admin';

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD?.trim() ?? '';
}

export function createAdminToken() {
  const password = getAdminPassword();
  if (!password) return null;
  return createHmac('sha256', password).update('audiobook-admin-v1').digest('hex');
}

export function isValidAdminToken(token: string | undefined) {
  const expected = createAdminToken();
  if (!expected || !token) return false;
  try {
    return timingSafeEqual(Buffer.from(token), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function verifyAdminPassword(password: string) {
  const expected = getAdminPassword();
  if (!expected) return false;
  const actualDigest = createHmac('sha256', 'audiobook-admin-password').update(password).digest();
  const expectedDigest = createHmac('sha256', 'audiobook-admin-password').update(expected).digest();
  return timingSafeEqual(actualDigest, expectedDigest);
}

export async function requireAdmin() {
  const cookieStore = await cookies();
  if (!isValidAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز است.' }, { status: 401 });
  }
  return null;
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  };
}
