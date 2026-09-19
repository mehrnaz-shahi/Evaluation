'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AdminShell from '@/components/AdminShell';
import { storeAudio } from '@/lib/admin-audio-client';

type Genre = { id: string; name: string };

type SampleFormValues = {
  title: string;
  description: string;
  author: string;
  translator: string;
  narrator: string;
  genreId: string;
  stage: number;
};

export default function SampleFormClient({
  mode,
  sampleId,
  initial,
}: {
  mode: 'create' | 'edit';
  sampleId?: string;
  initial?: Partial<SampleFormValues>;
}) {
  const router = useRouter();
  const [genres, setGenres] = useState<Genre[]>([]);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [genreId, setGenreId] = useState(initial?.genreId ?? '');
  const [stage, setStage] = useState(initial?.stage === 2 ? 2 : 1);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [author, setAuthor] = useState(initial?.author ?? '');
  const [translator, setTranslator] = useState(initial?.translator ?? '');
  const [narrator, setNarrator] = useState(initial?.narrator ?? '');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitLabel, setSubmitLabel] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/genres');
        if (res.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!res.ok) throw new Error('خطا در دریافت ژانرها.');
        const data = await res.json();
        const nextGenres: Genre[] = data.genres || [];
        setGenres(nextGenres);
        setGenreId((current) => current || nextGenres[0]?.id || '');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'خطای ناشناخته');
      }
    })();
  }, [router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (mode === 'create' && !audioFile) {
      setError('فایل صوتی را انتخاب کنید.');
      return;
    }
    if (!genreId) {
      setError('ابتدا یک ژانر تعریف و انتخاب کنید.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      let audioUrl: string | undefined;
      if (audioFile) {
        setSubmitLabel('در حال بارگذاری فایل...');
        audioUrl = await storeAudio(audioFile);
      }
      setSubmitLabel('در حال ذخیره...');
      const res = await fetch(mode === 'create' ? '/api/admin/samples' : `/api/admin/samples/${sampleId}`, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          genreId,
          description: description.trim(),
          author: author.trim(),
          translator: translator.trim(),
          narrator: narrator.trim(),
          audioUrl,
          stage,
        }),
      });
      const data = await res.json().catch(() => ({ error: '' }));
      if (!res.ok) {
        throw new Error(
          typeof data.error === 'string' && data.error
            ? data.error
            : mode === 'create'
              ? 'افزودن نمونه انجام نشد.'
              : 'ویرایش نمونه انجام نشد.',
        );
      }
      router.push(mode === 'create' ? '/admin/samples' : `/admin/samples/${sampleId}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
      setSubmitLabel('');
    }
  }

  return (
    <AdminShell active="samples" title={mode === 'create' ? 'افزودن نمونه صوتی' : 'ویرایش نمونه صوتی'}>
      <form onSubmit={onSubmit} className="mx-auto max-w-lg rounded-2xl border border-[#E7E9EF] bg-white">
        <div className="border-b border-[#EEF0F4] px-6 py-5">
          <Link href="/admin/samples" className="text-xs font-bold text-[#3949AB] hover:text-[#303F9F]">
            ← بازگشت به فهرست نمونه‌ها
          </Link>
          <h2 className="mt-3 text-xl font-extrabold text-[#111827]">
            {mode === 'create' ? 'نمونه صوتی جدید' : 'ویرایش نمونه صوتی'}
          </h2>
          <p className="mt-2 text-xs leading-6 text-[#98A2B3]">
            {mode === 'create'
              ? 'یک نمونه صوتی برای استفاده در ارزیابی کاربران اضافه کنید.'
              : 'اطلاعات و فایل نمونه صوتی را ویرایش کنید.'}
          </p>
        </div>
        <div className="space-y-5 p-6">
          <div>
            <label className="text-xs font-bold text-[#344054]" htmlFor="title">
              عنوان
            </label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              minLength={2}
              maxLength={200}
              className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#344054]" htmlFor="genreId">
              ژانر
            </label>
            <select
              id="genreId"
              value={genreId}
              onChange={(e) => setGenreId(e.target.value)}
              required
              className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
            >
              {genres.length === 0 && <option value="">ابتدا ژانر بسازید</option>}
              {genres.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            {genres.length === 0 && (
              <Link href="/admin/genres/new" className="mt-2 inline-flex text-xs font-bold text-[#3949AB]">
                افزودن ژانر
              </Link>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-[#344054]" htmlFor="stage">
              مرحله استفاده
            </label>
            <select
              id="stage"
              value={stage}
              onChange={(e) => setStage(Number(e.target.value) === 2 ? 2 : 1)}
              className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
            >
              <option value={1}>مرحله اول · ارزیابی</option>
              <option value={2}>مرحله دوم · نسخه شخصی</option>
            </select>
            <p className="mt-2 text-[11px] leading-5 text-[#98A2B3]">
              فایل‌های مرحله اول فقط در ارزیابی اولیه پخش می‌شوند و فایل‌های مرحله دوم فقط در نسخه شخصی.
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-[#344054]" htmlFor="description">
              توضیحات
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              rows={4}
              className="mt-2 w-full resize-none rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] p-4 text-sm leading-7 outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#344054]" htmlFor="author">
              نویسنده
            </label>
            <input
              id="author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              maxLength={120}
              className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#344054]" htmlFor="translator">
              مترجم
            </label>
            <input
              id="translator"
              value={translator}
              onChange={(e) => setTranslator(e.target.value)}
              maxLength={120}
              className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#344054]" htmlFor="narrator">
              راوی
            </label>
            <input
              id="narrator"
              value={narrator}
              onChange={(e) => setNarrator(e.target.value)}
              maxLength={120}
              className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#344054]" htmlFor="audio">
              فایل صوتی
            </label>
            <div className="mt-2 rounded-xl border border-dashed border-[#CDD2DA] bg-[#FAFBFC] p-4 transition hover:border-[#3949AB]/50 hover:bg-[#F8F9FF]">
              <input
                id="audio"
                type="file"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/webm,audio/aac,.mp3,.wav,.ogg,.m4a,.webm,.aac"
                onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
                required={mode === 'create'}
                className="w-full text-xs text-[#667085] file:ml-3 file:rounded-lg file:border-0 file:bg-[#3949AB] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
              />
              {audioFile && <p className="mt-3 truncate text-xs font-medium text-[#667085]">{audioFile.name}</p>}
              {mode === 'edit' && !audioFile && (
                <p className="mt-3 text-xs leading-5 text-[#98A2B3]">
                  در صورت انتخاب نکردن فایل جدید، فایل فعلی حفظ می‌شود.
                </p>
              )}
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-medium leading-6 text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || genres.length === 0}
            className="w-full rounded-xl bg-[#3949AB] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting
              ? submitLabel || 'در حال ذخیره...'
              : mode === 'create'
                ? 'افزودن نمونه'
                : 'ذخیره تغییرات'}
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
