import { unlink } from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export const runtime = 'nodejs';

function localAudioPath(audioUrl: string) {
  if (!audioUrl.startsWith('/audio/')) return null;
  const filename = path.basename(audioUrl);
  if (filename !== audioUrl.slice('/audio/'.length)) return null;
  return path.join(process.cwd(), 'public', 'audio', filename);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'شناسه نمونه معتبر نیست.' }, { status: 400 });

  const sample = await prisma.audiobookSample.findUnique({
    where: { id },
    select: { id: true, audioUrl: true },
  });
  if (!sample) return NextResponse.json({ error: 'نمونه صوتی پیدا نشد.' }, { status: 404 });

  await prisma.audiobookSample.delete({ where: { id: sample.id } });

  const filePath = localAudioPath(sample.audioUrl);
  if (filePath) {
    try {
      await unlink(filePath);
    } catch {
      // The database row is already removed even if the file is missing.
    }
  }

  return NextResponse.json({ ok: true, id: sample.id });
}
