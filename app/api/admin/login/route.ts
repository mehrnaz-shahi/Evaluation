import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_COOKIE, adminCookieOptions, createAdminToken, verifyAdminPassword } from '@/lib/admin';

const schema = z.object({ password: z.string().min(1).max(200) });

export async function POST(request: NextRequest) {
  if (!process.env.ADMIN_PASSWORD?.trim()) {
    return NextResponse.json({ error: 'رمز ادمین در تنظیمات سرور تعریف نشده است.' }, { status: 503 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'رمز عبور معتبر نیست.' }, { status: 400 });
  }

  if (!verifyAdminPassword(parsed.data.password)) {
    return NextResponse.json({ error: 'رمز عبور نادرست است.' }, { status: 401 });
  }

  const token = createAdminToken();
  if (!token) {
    return NextResponse.json({ error: 'ورود انجام نشد.' }, { status: 500 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
  return response;
}
