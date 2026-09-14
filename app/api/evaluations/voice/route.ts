import { NextRequest, NextResponse } from 'next/server';
import { audioExtension, audioMimeBase, saveVoiceRecording } from '@/lib/audio';
import { requireParticipant } from '@/lib/session';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const { participant, error } = await requireParticipant();
  if (error || !participant) return error;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'فرم ارسال‌شده معتبر نیست.' }, { status: 400 });
  }

  const audio = formData.get('audio');
  if (!(audio instanceof File) || audio.size === 0) {
    return NextResponse.json({ error: 'فایل صوتی را ضبط کنید.' }, { status: 400 });
  }

  const mime = audioMimeBase(audio.type) || 'audio/webm';
  const named = new File(
    [audio],
    `voice.${audioExtension(audio.name, mime) || 'webm'}`,
    { type: mime },
  );

  try {
    const slug = `voice-${participant.publicId.slice(0, 10)}`;
    const url = await saveVoiceRecording(named, slug);
    return NextResponse.json({ url });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'بارگذاری فایل صوتی انجام نشد.' },
      { status: 400 },
    );
  }
}
