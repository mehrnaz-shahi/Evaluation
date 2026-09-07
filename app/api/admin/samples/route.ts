import { mkdir, writeFile } from 'fs/promises';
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

function makeSlug() {
  return `sample-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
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

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const [samples, genres] = await Promise.all([
    prisma.audiobookSample.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: {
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
      },
    }),
    prisma.genre.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
  ]);

  return NextResponse.json({ samples, genres });
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'فرم ارسال‌شده معتبر نیست.' }, { status: 400 });
  }

  const title = String(formData.get('title') ?? '').trim();
  const genreName = String(formData.get('genre') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const orderRaw = String(formData.get('order') ?? '').trim();
  const audio = formData.get('audio');

  if (title.length < 2 || title.length > 200) {
    return NextResponse.json({ error: 'عنوان نمونه باید بین ۲ تا ۲۰۰ حرف باشد.' }, { status: 400 });
  }
  if (genreName.length < 2 || genreName.length > 80) {
    return NextResponse.json({ error: 'نام ژانر باید بین ۲ تا ۸۰ حرف باشد.' }, { status: 400 });
  }
  if (description.length > 2000) {
    return NextResponse.json({ error: 'توضیحات بیش از حد طولانی است.' }, { status: 400 });
  }
  if (!(audio instanceof File) || audio.size === 0) {
    return NextResponse.json({ error: 'فایل صوتی را انتخاب کنید.' }, { status: 400 });
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: 'حجم فایل صوتی نباید بیشتر از ۲۵ مگابایت باشد.' }, { status: 400 });
  }
  if (audio.type && audio.type !== 'application/octet-stream' && !AUDIO_MIME_TYPES.has(audio.type)) {
    return NextResponse.json({ error: 'فقط فایل‌های صوتی مجاز هستند.' }, { status: 400 });
  }

  const extension = getExtension(audio);
  if (!extension) {
    return NextResponse.json({ error: 'فرمت فایل صوتی پشتیبانی نمی‌شود.' }, { status: 400 });
  }

  let order = Number.parseInt(orderRaw, 10);
  if (!Number.isInteger(order) || order < 0) {
    const maxOrder = await prisma.audiobookSample.aggregate({ _max: { order: true } });
    order = (maxOrder._max.order ?? 0) + 1;
  }

  const slug = makeSlug();
  const filename = `${slug}.${extension}`;
  const audioDir = path.join(process.cwd(), 'public', 'audio');
  await mkdir(audioDir, { recursive: true });
  await writeFile(path.join(audioDir, filename), Buffer.from(await audio.arrayBuffer()));

  const genre = await prisma.genre.upsert({
    where: { name: genreName },
    update: {},
    create: { name: genreName },
  });

  const sample = await prisma.audiobookSample.create({
    data: {
      slug,
      title,
      description: description || null,
      audioUrl: `/audio/${filename}`,
      order,
      isActive: true,
      genreId: genre.id,
    },
    select: {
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
    },
  });

  return NextResponse.json({ sample }, { status: 201 });
}
