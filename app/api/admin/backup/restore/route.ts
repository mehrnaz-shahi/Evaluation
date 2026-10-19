import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { parseRestoreBackup, restoreDatabaseBackup } from '@/lib/backup';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const backup = parseRestoreBackup(body);
    const counts = await restoreDatabaseBackup(backup);
    return NextResponse.json({
      ok: true,
      message: 'بازگردانی پشتیبان با موفقیت انجام شد.',
      counts,
      exportedAt: backup.exportedAt,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'بازگردانی پشتیبان انجام نشد.' },
      { status: 400 },
    );
  }
}
