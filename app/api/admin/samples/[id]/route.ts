import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export const runtime = 'nodejs';

const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'ogg', 'm4a', 'webm', 'aac']);
const AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/webm',
]);
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const sampleSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  coverImage: true,
  audioUrl: true,
  order: true,
  isActive: true,
  createdAt: true,
  genre: { select: { id: true, name: true } },
  _count: { select: { evaluations: true } },
} as const;

function localAudioPath(audioUrl: string) {
  if (!audioUrl.startsWith('/audio/')) return null;
  const filename = path.basename(audioUrl);
  if (filename !== audioUrl.slice('/audio/'.length)) return null;
  return path.join(process.cwd(), 'public', 'audio', filename);
}

function getExtension(file: File) {
  const fromName = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (AUDIO_EXTENSIONS.has(fromName)) return fromName;
  if (file.type === 'audio/mpeg' || file.type === 'audio/mp3') return 'mp3';
  if (file.type === 'audio/wav' || file.type === 'audio/x-wav') return 'wav';
  if (file.type === 'audio/ogg') return 'ogg';
  if (file.type === 'audio/mp4' || file.type === 'audio/x-m4a') return 'm4a';
  if (file.type === 'audio/aac') return 'aac';
  if (file.type === 'audio/webm') return 'webm';
  return null;
}

async function saveAudioFile(audio: File, slug: string) {
  if (audio.size > MAX_AUDIO_BYTES) {
    throw new Error('حجم فایل صوتی نباید بیشتر از ۲۵ مگابایت باشد.');
  }
  if (audio.type && audio.type !== 'application/octet-stream' && !AUDIO_MIME_TYPES.has(audio.type)) {
    throw new Error('فقط فایل‌های صوتی مجاز هستند.');
  }
  const extension = getExtension(audio);
  if (!extension) throw new Error('فرمت فایل صوتی پشتیبانی نمی‌شود.');
  const filename = `${slug}-${Date.now().toString(36)}.${extension}`;
  const audioDir = path.join(process.cwd(), 'public', 'audio');
  await mkdir(audioDir, { recursive: true });
  await writeFile(path.join(audioDir, filename), Buffer.from(await audio.arrayBuffer()));
  return `/audio/${filename}`;
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const current = await prisma.audiobookSample.findUnique({
    where: { id },
    select: { id: true, slug: true, audioUrl: true, genreId: true },
  });
  if (!current) return NextResponse.json({ error: 'نمونه صوتی پیدا نشد.' }, { status: 404 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'فرم ارسال‌شده معتبر نیست.' }, { status: 400 });
  }

  const title = String(formData.get('title') ?? '').trim();
  const genreId = String(formData.get('genreId') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const audio = formData.get('audio');

  if (title.length < 2 || title.length > 200) {
    return NextResponse.json({ error: 'عنوان نمونه باید بین ۲ تا ۲۰۰ حرف باشد.' }, { status: 400 });
  }
  const genre = await prisma.genre.findUnique({ where: { id: genreId }, select: { id: true } });
  if (!genre) {
    return NextResponse.json({ error: 'لطفاً یکی از ژانرهای تعریف‌شده را انتخاب کنید.' }, { status: 400 });
  }
  if (description.length > 2000) {
    return NextResponse.json({ error: 'توضیحات بیش از حد طولانی است.' }, { status: 400 });
  }

  let audioUrl = current.audioUrl;
  if (audio instanceof File && audio.size > 0) {
    try {
      audioUrl = await saveAudioFile(audio, current.slug);
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'بارگذاری فایل انجام نشد.' }, { status: 400 });
    }
  }

  const sample = await prisma.audiobookSample.update({
    where: { id: current.id },
    data: {
      title,
      description: description || null,
      genreId: genre.id,
      audioUrl,
    },
    select: sampleSelect,
  });

  if (audioUrl !== current.audioUrl) {
    const oldPath = localAudioPath(current.audioUrl);
    if (oldPath) {
      try { await unlink(oldPath); } catch { /* keep the updated row even if the old file is missing */ }
    }
  }

  return NextResponse.json({ sample });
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
