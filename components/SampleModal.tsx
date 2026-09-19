'use client';

import { FormEvent, useEffect, useState } from 'react';
import { FileAudio, Loader2, Upload, X } from 'lucide-react';
import { storeAudio } from '@/lib/admin-audio-client';
import { toastError, toastSuccess } from '@/components/ToastHost';

export type SampleGenre = { id: string; name: string };

export type EditableSample = {
  id: string;
  title: string;
  description: string | null;
  author: string | null;
  translator: string | null;
  narrator: string | null;
  audioUrl: string;
  stage?: number;
  genre: SampleGenre;
  _count: { evaluations: number };
};

export default function SampleModal({
  open,
  sample,
  genres,
  onClose,
  onSaved,
}: {
  open: boolean;
  sample: EditableSample | null;
  genres: SampleGenre[];
  onClose: () => void;
  onSaved: (sample: EditableSample) => void;
}) {
  const [title, setTitle] = useState('');
  const [genreId, setGenreId] = useState('');
  const [stage, setStage] = useState(1);
  const [description, setDescription] = useState('');
  const [author, setAuthor] = useState('');
  const [translator, setTranslator] = useState('');
  const [narrator, setNarrator] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitLabel, setSubmitLabel] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(sample?.title ?? '');
    setGenreId(sample?.genre.id ?? genres[0]?.id ?? '');
    setStage(sample?.stage === 2 ? 2 : 1);
    setDescription(sample?.description ?? '');
    setAuthor(sample?.author ?? '');
    setTranslator(sample?.translator ?? '');
    setNarrator(sample?.narrator ?? '');
    setAudioFile(null);
  }, [genres, open, sample]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open, submitting]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!sample && !audioFile) {
      toastError('فایل صوتی را انتخاب کنید.');
      return;
    }
    if (!genreId) {
      toastError('ابتدا یک ژانر تعریف و انتخاب کنید.');
      return;
    }

    setSubmitting(true);
    try {
      let audioUrl: string | undefined;
      if (audioFile) {
        setSubmitLabel('در حال بارگذاری فایل...');
        audioUrl = await storeAudio(audioFile);
      }
      setSubmitLabel('در حال ذخیره...');
      const response = await fetch(
        sample ? `/api/admin/samples/${sample.id}` : '/api/admin/samples',
        {
          method: sample ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            genreId,
            stage,
            description: description.trim(),
            author: author.trim(),
            translator: translator.trim(),
            narrator: narrator.trim(),
            audioUrl,
          }),
        },
      );
      const data = await response.json().catch(() => ({ error: '' }));
      if (!response.ok) {
        throw new Error(data.error || (sample ? 'ویرایش نمونه انجام نشد.' : 'افزودن نمونه انجام نشد.'));
      }
      onSaved(data.sample);
      toastSuccess(sample ? 'تغییرات نمونه ذخیره شد.' : 'نمونه صوتی افزوده شد.');
      onClose();
    } catch (error) {
      toastError(error instanceof Error ? error.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
      setSubmitLabel('');
    }
  }

  if (!open) return null;

  const fieldClass =
    'mt-2 w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10';
  const labelClass = 'text-xs font-extrabold text-[#344054]';

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#101322]/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div className="mx-auto my-3 w-full max-w-3xl overflow-hidden rounded-3xl border border-white/60 bg-white shadow-[0_30px_90px_rgba(16,19,34,.28)] sm:my-8">
        <div className="relative overflow-hidden bg-linear-to-l from-[#20275F] via-[#3949AB] to-[#6674D7] px-5 py-6 text-white sm:px-7">
          <div className="absolute -top-16 -left-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/10">
                <FileAudio size={21} />
              </span>
              <div>
                <p className="text-[10px] font-bold tracking-[.2em] text-white/55">AUDIO SAMPLE</p>
                <h2 className="mt-1 text-xl font-black">
                  {sample ? 'ویرایش نمونه صوتی' : 'افزودن نمونه صوتی'}
                </h2>
              </div>
            </div>
            <button
              type="button"
              aria-label="بستن"
              disabled={submitting}
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-40"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={submit}>
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
            <label className={`${labelClass} sm:col-span-2`}>
              عنوان نمونه
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                minLength={2}
                maxLength={200}
                autoFocus
                placeholder="مثلاً بخشی از کتاب شازده کوچولو"
                className={fieldClass}
              />
            </label>

            <label className={labelClass}>
              ژانر
              <select
                value={genreId}
                onChange={(event) => setGenreId(event.target.value)}
                required
                className={fieldClass}
              >
                {genres.length === 0 && <option value="">ابتدا ژانر بسازید</option>}
                {genres.map((genre) => (
                  <option key={genre.id} value={genre.id}>{genre.name}</option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              مرحله استفاده
              <select
                value={stage}
                onChange={(event) => setStage(Number(event.target.value) === 2 ? 2 : 1)}
                className={fieldClass}
              >
                <option value={1}>مرحله اول · ارزیابی</option>
                <option value={2}>مرحله دوم · نسخه شخصی</option>
              </select>
            </label>

            <label className={labelClass}>
              نویسنده
              <input value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={120} className={fieldClass} />
            </label>

            <label className={labelClass}>
              مترجم
              <input value={translator} onChange={(event) => setTranslator(event.target.value)} maxLength={120} className={fieldClass} />
            </label>

            <label className={`${labelClass} sm:col-span-2`}>
              راوی
              <input value={narrator} onChange={(event) => setNarrator(event.target.value)} maxLength={120} className={fieldClass} />
            </label>

            <label className={`${labelClass} sm:col-span-2`}>
              توضیحات
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={2000}
                rows={3}
                className={`${fieldClass} resize-none leading-7`}
              />
            </label>

            <label className={`${labelClass} sm:col-span-2`}>
              فایل صوتی
              <span className="mt-2 flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9CED8] bg-[#FAFBFC] px-5 py-4 text-center transition hover:border-[#3949AB]/60 hover:bg-[#F7F8FF]">
                <Upload size={22} className="text-[#3949AB]" />
                <span className="mt-2 text-xs font-bold text-[#475467]">
                  {audioFile ? audioFile.name : sample ? 'برای جایگزینی فایل کلیک کنید' : 'فایل صوتی را انتخاب کنید'}
                </span>
                <span className="mt-1 text-[10px] font-medium text-[#98A2B3]">MP3, WAV, M4A, OGG, WEBM</span>
                <input
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/webm,audio/aac,.mp3,.wav,.ogg,.m4a,.webm,.aac"
                  onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)}
                  required={!sample}
                  className="sr-only"
                />
              </span>
            </label>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[#EEF0F4] bg-[#FAFBFC] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[#DDE1E8] bg-white px-6 py-3 text-sm font-bold text-[#667085] disabled:opacity-40"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={submitting || genres.length === 0}
              className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-[#3949AB] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#3949AB]/15 transition hover:bg-[#303F9F] disabled:opacity-40"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? submitLabel || 'در حال ذخیره...' : sample ? 'ذخیره تغییرات' : 'افزودن نمونه'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
