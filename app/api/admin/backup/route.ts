import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { collectDatabaseBackup } from '@/lib/backup';

export const runtime = 'nodejs';

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const format = request.nextUrl.searchParams.get('format')?.trim() || 'restore';
  if (format !== 'readable' && format !== 'restore') {
    return NextResponse.json({ error: 'فرمت پشتیبان معتبر نیست.' }, { status: 400 });
  }

  try {
    const { restore, readable } = await collectDatabaseBackup();
    const payload = format === 'readable' ? readable : restore;
    const filename =
      format === 'readable'
        ? `evaluation-backup-readable-${stamp()}.json`
        : `evaluation-backup-restore-${stamp()}.json`;

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'تهیه پشتیبان انجام نشد.' },
      { status: 500 },
    );
  }
}
