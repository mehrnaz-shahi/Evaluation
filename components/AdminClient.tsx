'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { upload } from '@vercel/blob/client';

type EvaluationRow = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  participant: { publicId: string; name: string };
  sample: { id: string; title: string; audioUrl: string; genre: { name: string } };
};

type SampleRow = {
  id: string;
  title: string;
  description: string | null;
  audioUrl: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  genre: { id: string; name: string };
  _count: { evaluations: number };
};

type Genre = { id: string; name: string; _count?: { samples: number } };

const ratingLabels = ['', 'خیلی ضعیف', 'ضعیف', 'متوسط', 'خوب', 'عالی'];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
    numberingSystem: 'latn',
  }).format(new Date(value));
}

function isLocalHost() {
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}

function blobClientError(error: unknown) {
  const raw = error instanceof Error ? error.message : '';
  const jsonStart = raw.indexOf('{');
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart)) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) return parsed.error;
    } catch {
      // Fall through to the generic message.
    }
  }
  if (raw.includes('ENOENT') || raw.includes('/var/task')) {
    return 'ذخیره فایل روی سرور Vercel ممکن نیست. یک Blob Store بسازید و دوباره دیپلوی کنید.';
  }
  if (/public access on a private store|private access on a public store|400/i.test(raw)) {
    return 'بارگذاری با سطح دسترسی فروشگاه Blob هم‌خوان نیست. فایل را دوباره اضافه کنید.';
  }
  return raw || 'بارگذاری فایل صوتی انجام نشد.';
}

function audioFileName(file: File) {
  const extension = (file.name.split('.').pop() || 'mp3').toLowerCase();
  const ext = ['mp3', 'wav', 'ogg', 'm4a', 'webm', 'aac'].includes(extension) ? extension : 'mp3';
  const base = file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'sample'}.${ext}`;
}

async function storeAudio(file: File) {
  if (!isLocalHost()) {
    const pathname = `audio/${audioFileName(file)}`;
    const options = {
      handleUploadUrl: '/api/admin/audio/upload',
      multipart: true,
      contentType: file.type || undefined,
    } as const;
    let lastError: unknown;
    for (const access of ['private', 'public'] as const) {
      try {
        const blob = await upload(pathname, file, { ...options, access });
        return blob.url;
      } catch (error) {
        lastError = error;
      }
    }
    throw new Error(blobClientError(lastError));
  }

  const body = new FormData();
  body.set('audio', file);
  const res = await fetch('/api/admin/audio/local', { method: 'POST', body });
  const data = await res.json().catch(() => ({ error: '' }));
  if (!res.ok || typeof data.url !== 'string' || !data.url) {
    throw new Error(typeof data.error === 'string' && data.error ? data.error : 'بارگذاری فایل صوتی انجام نشد.');
  }
  return data.url;
}

export default function AdminClient() {
  const router = useRouter();
  const [tab, setTab] = useState<'submissions' | 'samples' | 'genres'>('submissions');
  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [stats, setStats] = useState({ totalEvaluations: 0, uniqueParticipants: 0, averageRating: 0 });
  const [samples, setSamples] = useState<SampleRow[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [sampleFilter, setSampleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitLabel, setSubmitLabel] = useState('');
  const [title, setTitle] = useState('');
  const [genreId, setGenreId] = useState('');
  const [description, setDescription] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioInputKey, setAudioInputKey] = useState(0);
  const [deletingId, setDeletingId] = useState('');
  const [editingSampleId, setEditingSampleId] = useState('');
  const [newGenreName, setNewGenreName] = useState('');
  const [editingGenreId, setEditingGenreId] = useState('');
  const [editingGenreName, setEditingGenreName] = useState('');
  const [genreBusy, setGenreBusy] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [evaluationsRes, samplesRes] = await Promise.all([
          fetch('/api/admin/evaluations'),
          fetch('/api/admin/samples'),
        ]);
        if (evaluationsRes.status === 401 || samplesRes.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!evaluationsRes.ok || !samplesRes.ok) throw new Error('خطا در دریافت اطلاعات پنل.');
        const evaluationData = await evaluationsRes.json();
        const sampleData = await samplesRes.json();
        setEvaluations(evaluationData.evaluations);
        setStats(evaluationData.stats);
        setSamples(sampleData.samples);
        setGenres(sampleData.genres);
        if (sampleData.genres[0]) setGenreId(sampleData.genres[0].id);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const filteredEvaluations = useMemo(
    () => (sampleFilter === 'all' ? evaluations : evaluations.filter((item) => item.sample.id === sampleFilter)),
    [evaluations, sampleFilter],
  );

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  }

  function computeStats(items: EvaluationRow[]) {
    const uniqueParticipants = new Set(items.map((item) => item.participant.publicId)).size;
    const averageRating = items.length
      ? Number((items.reduce((sum, item) => sum + item.rating, 0) / items.length).toFixed(2))
      : 0;
    return { totalEvaluations: items.length, uniqueParticipants, averageRating };
  }

  async function deleteSample(sample: SampleRow) {
    const confirmed = window.confirm(
      sample._count.evaluations > 0
        ? `نمونه «${sample.title}» و ${sample._count.evaluations} نظر مرتبط با آن حذف می‌شود. ادامه می‌دهید؟`
        : `نمونه «${sample.title}» از پایگاه داده حذف شود؟`,
    );
    if (!confirmed) return;

    setDeletingId(sample.id);
    setFormError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/admin/samples/${sample.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حذف نمونه انجام نشد.');
      const remainingEvaluations = evaluations.filter((item) => item.sample.id !== sample.id);
      setSamples((prev) => prev.filter((item) => item.id !== sample.id));
      setEvaluations(remainingEvaluations);
      setStats(computeStats(remainingEvaluations));
      setGenres((prev) => prev.map((genre) => (
        genre.id === sample.genre.id && genre._count
          ? { ...genre, _count: { samples: Math.max(0, genre._count.samples - 1) } }
          : genre
      )));
      if (sampleFilter === sample.id) setSampleFilter('all');
      if (editingSampleId === sample.id) resetSampleForm();
      setSuccess('نمونه صوتی از پایگاه داده حذف شد.');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setDeletingId('');
    }
  }

  function resetSampleForm() {
    setEditingSampleId('');
    setTitle('');
    setDescription('');
    setAudioFile(null);
    setAudioInputKey((key) => key + 1);
  }

  function startEditSample(sample: SampleRow) {
    setEditingSampleId(sample.id);
    setTitle(sample.title);
    setGenreId(sample.genre.id);
    setDescription(sample.description ?? '');
    setAudioFile(null);
    setAudioInputKey((key) => key + 1);
    setFormError('');
    setSuccess('');
  }

  async function saveSample(event: FormEvent) {
    event.preventDefault();
    if (!editingSampleId && !audioFile) {
      setFormError('فایل صوتی را انتخاب کنید.');
      return;
    }
    if (!genreId) {
      setFormError('ابتدا یک ژانر تعریف و انتخاب کنید.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    setSuccess('');
    try {
      let audioUrl: string | undefined;
      if (audioFile) {
        setSubmitLabel('در حال بارگذاری فایل...');
        audioUrl = await storeAudio(audioFile);
      }
      setSubmitLabel('در حال ذخیره...');
      const res = await fetch(editingSampleId ? `/api/admin/samples/${editingSampleId}` : '/api/admin/samples', {
        method: editingSampleId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          genreId,
          description: description.trim(),
          audioUrl,
        }),
      });
      const data = await res.json().catch(() => ({ error: '' }));
      if (!res.ok) throw new Error(typeof data.error === 'string' && data.error ? data.error : (editingSampleId ? 'ویرایش نمونه انجام نشد.' : 'افزودن نمونه انجام نشد.'));
      if (editingSampleId) {
        const previous = samples.find((item) => item.id === editingSampleId);
        setSamples((prev) => prev.map((item) => (item.id === data.sample.id ? data.sample : item)).sort((a, b) => a.order - b.order));
        if (previous && previous.genre.id !== data.sample.genre.id) {
          setGenres((prev) => prev.map((genre) => {
            if (!genre._count) return genre;
            if (genre.id === previous.genre.id) return { ...genre, _count: { samples: Math.max(0, genre._count.samples - 1) } };
            if (genre.id === data.sample.genre.id) return { ...genre, _count: { samples: genre._count.samples + 1 } };
            return genre;
          }));
        }
        setSuccess('نمونه صوتی ویرایش شد.');
      } else {
        setSamples((prev) => [...prev, data.sample].sort((a, b) => a.order - b.order));
        setGenres((prev) => prev.map((genre) => (
          genre.id === data.sample.genre.id && genre._count
            ? { ...genre, _count: { samples: genre._count.samples + 1 } }
            : genre
        )));
        setSuccess('نمونه صوتی با موفقیت اضافه شد.');
      }
      resetSampleForm();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
      setSubmitLabel('');
    }
  }

  async function addGenre(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    setSuccess('');
    setGenreBusy('create');
    try {
      const res = await fetch('/api/admin/genres', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newGenreName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'افزودن ژانر انجام نشد.');
      setGenres((prev) => [...prev, data.genre].sort((a, b) => a.name.localeCompare(b.name, 'fa')));
      if (!genreId) setGenreId(data.genre.id);
      setNewGenreName('');
      setSuccess('ژانر اضافه شد.');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setGenreBusy('');
    }
  }

  async function saveGenre(genre: Genre) {
    setFormError('');
    setSuccess('');
    setGenreBusy(genre.id);
    try {
      const res = await fetch(`/api/admin/genres/${genre.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editingGenreName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ویرایش ژانر انجام نشد.');
      setGenres((prev) => prev.map((item) => (item.id === genre.id ? { ...item, ...data.genre } : item)).sort((a, b) => a.name.localeCompare(b.name, 'fa')));
      setSamples((prev) => prev.map((item) => (item.genre.id === genre.id ? { ...item, genre: { ...item.genre, name: data.genre.name } } : item)));
      setEditingGenreId('');
      setSuccess('ژانر ویرایش شد.');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setGenreBusy('');
    }
  }

  async function deleteGenre(genre: Genre) {
    const sampleCount = genre._count?.samples ?? 0;
    if (sampleCount > 0) {
      setFormError('ابتدا نمونه‌های این ژانر را حذف کنید.');
      return;
    }
    if (!window.confirm(`ژانر «${genre.name}» حذف شود؟`)) return;
    setFormError('');
    setSuccess('');
    setGenreBusy(genre.id);
    try {
      const res = await fetch(`/api/admin/genres/${genre.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حذف ژانر انجام نشد.');
      const remaining = genres.filter((item) => item.id !== genre.id);
      setGenres(remaining);
      if (genreId === genre.id) setGenreId(remaining[0]?.id ?? '');
      setSuccess('ژانر حذف شد.');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setGenreBusy('');
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <p className="text-[#6B7280]">در حال بارگذاری پنل مدیریت...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <div className="rounded-3xl bg-white p-8 text-center soft-shadow">
          <p className="text-[#1F2937]">{error}</p>
          <button onClick={() => location.reload()} className="mt-5 rounded-2xl bg-[#3949AB] px-6 py-3 font-bold text-white">تلاش دوباره</button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8 md:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#3949AB]">Audiobook Evaluation</p>
            <h1 className="mt-1 text-3xl font-bold text-[#1F2937]">پنل مدیریت</h1>
          </div>
          <button onClick={logout} className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-3 font-bold text-[#1F2937] transition hover:bg-[#F7F8FA]">خروج</button>
        </header>

        <div className="mb-6 flex flex-wrap gap-2 rounded-2xl bg-white p-2 soft-shadow">
          {[
            ['submissions', 'نظرات کاربران'],
            ['samples', 'نمونه‌های صوتی'],
            ['genres', 'ژانرها'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => { setTab(id as typeof tab); setFormError(''); setSuccess(''); }}
              className={`flex-1 rounded-xl px-4 py-3 font-bold transition ${tab === id ? 'bg-[#3949AB] text-white' : 'text-[#6B7280] hover:bg-[#F7F8FA]'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'submissions' ? (
          <section className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <article className="soft-shadow rounded-3xl bg-white p-5">
                <p className="text-sm text-[#6B7280]">تعداد نظرات</p>
                <p className="mt-2 text-3xl font-bold text-[#1F2937]">{stats.totalEvaluations}</p>
              </article>
              <article className="soft-shadow rounded-3xl bg-white p-5">
                <p className="text-sm text-[#6B7280]">شرکت‌کنندگان</p>
                <p className="mt-2 text-3xl font-bold text-[#1F2937]">{stats.uniqueParticipants}</p>
              </article>
              <article className="soft-shadow rounded-3xl bg-white p-5">
                <p className="text-sm text-[#6B7280]">میانگین امتیاز</p>
                <p className="mt-2 text-3xl font-bold text-[#1F2937]">{stats.averageRating || '—'}</p>
              </article>
            </div>

            <div className="soft-shadow rounded-3xl p-5 gap-4 flex items-center">
              <label className="text-sm font-bold text-[#1F2937] min-w-fit" htmlFor="sample-filter">فیلتر بر اساس نمونه</label>
              <select
                id="sample-filter"
                value={sampleFilter}
                onChange={(e) => setSampleFilter(e.target.value)}
                className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10 md:max-w-sm"
              >
                <option value="all">همه نمونه‌ها</option>
                {samples.map((sample) => (
                  <option key={sample.id} value={sample.id}>{sample.title}</option>
                ))}
              </select>
            </div>

            {filteredEvaluations.length === 0 ? (
              <div className="soft-shadow rounded-3xl bg-white p-10 text-center text-[#6B7280]">هنوز نظری ثبت نشده است.</div>
            ) : (
              <div className="space-y-4">
                {filteredEvaluations.map((item) => (
                  <article key={item.id} className="soft-shadow rounded-3xl bg-white p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="rounded-full bg-[#3949AB]/10 px-3 py-1.5 text-sm font-medium text-[#3949AB]">{item.sample.genre.name}</span>
                        <h2 className="mt-3 text-xl font-bold text-[#1F2937]">{item.sample.title}</h2>
                        <p className="mt-1 text-sm text-[#6B7280]">
                          {item.participant.name || 'کاربر'} · شناسه {item.participant.publicId} · {formatDate(item.createdAt)}
                        </p>
                      </div>
                      <div className="text-left" dir="ltr">
                        <div className="text-2xl text-[#F5B942]">{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</div>
                        <p className="mt-1 text-sm text-[#6B7280]">{ratingLabels[item.rating]}</p>
                      </div>
                    </div>
                    <p className="mt-5 leading-8 whitespace-pre-wrap text-[#1F2937]">{item.comment}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : tab === 'samples' ? (
          <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <form onSubmit={saveSample} className="soft-shadow rounded-3xl bg-white p-6 md:p-8">
              <h2 className="text-2xl font-bold text-[#1F2937]">{editingSampleId ? 'ویرایش نمونه صوتی' : 'افزودن نمونه صوتی'}</h2>
              <p className="mt-2 leading-8 text-[#6B7280]">
                {editingSampleId ? 'عنوان، ژانر، توضیحات یا فایل صوتی را تغییر دهید.' : 'ژانر را از فهرست تعریف‌شده انتخاب کنید و فایل صوتی را اضافه کنید.'}
              </p>

              <label className="mt-6 block font-bold text-[#1F2937]" htmlFor="title">عنوان</label>
              <input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={2}
                maxLength={200}
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />

              <label className="mt-5 block font-bold text-[#1F2937]" htmlFor="genreId">ژانر</label>
              <select
                id="genreId"
                value={genreId}
                onChange={(e) => setGenreId(e.target.value)}
                required
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              >
                {genres.length === 0 && <option value="">ابتدا ژانر بسازید</option>}
                {genres.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>

              <label className="mt-5 block font-bold text-[#1F2937]" htmlFor="description">توضیحات</label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={2000}
                rows={4}
                className="mt-2 w-full resize-none rounded-2xl border border-[#E5E7EB] p-4 leading-8 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />

              <label className="mt-5 block font-bold text-[#1F2937]" htmlFor="audio">فایل صوتی</label>
              <input
                key={audioInputKey}
                id="audio"
                type="file"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/webm,audio/aac,.mp3,.wav,.ogg,.m4a,.webm,.aac"
                onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
                required={!editingSampleId}
                className="mt-2 w-full rounded-2xl border border-dashed border-[#D1D5DB] bg-[#F7F8FA] px-4 py-4 text-sm file:ml-4 file:rounded-xl file:border-0 file:bg-[#3949AB] file:px-4 file:py-2 file:font-bold file:text-white"
              />
              {audioFile && <p className="mt-2 text-sm text-[#6B7280]">{audioFile.name}</p>}
              {editingSampleId && !audioFile && <p className="mt-2 text-sm text-[#6B7280]">اگر فایل جدیدی انتخاب نکنید، فایل فعلی باقی می‌ماند.</p>}

              {formError && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
              {success && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}

              <button
                disabled={submitting || genres.length === 0}
                className="mt-6 w-full rounded-2xl bg-[#FF6B5E] px-6 py-4 font-bold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? (submitLabel || 'در حال ذخیره...') : editingSampleId ? 'ذخیره تغییرات' : 'افزودن نمونه'}
              </button>
              {editingSampleId && (
                <button type="button" onClick={resetSampleForm} className="mt-3 w-full rounded-2xl border border-[#E5E7EB] px-6 py-3 font-bold text-[#1F2937]">
                  انصراف از ویرایش
                </button>
              )}
            </form>

            <div className="space-y-4">
              {formError && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
              {success && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
              {samples.length === 0 ? (
                <div className="soft-shadow rounded-3xl bg-white p-10 text-center text-[#6B7280]">هنوز نمونه صوتی‌ای ثبت نشده است.</div>
              ) : (
                samples.map((sample) => (
                  <article key={sample.id} className="soft-shadow rounded-3xl bg-white p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="rounded-full bg-[#3949AB]/10 px-3 py-1.5 text-sm font-medium text-[#3949AB]">{sample.genre.name}</span>
                        <h3 className="mt-3 text-lg font-bold text-[#1F2937]">{sample.title}</h3>
                        {sample.description && <p className="mt-2 text-sm leading-7 text-[#6B7280]">{sample.description}</p>}
                      </div>
                      <span className="rounded-full bg-[#F7F8FA] px-3 py-1 text-sm text-[#6B7280]">{sample._count.evaluations} نظر</span>
                    </div>
                    <audio key={sample.audioUrl} controls className="mt-4 w-full" src={sample.audioUrl} />
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEditSample(sample)}
                        className="flex-1 rounded-2xl border border-[#E5E7EB] px-4 py-3 font-bold text-[#1F2937]"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === sample.id}
                        onClick={() => deleteSample(sample)}
                        className="flex-1 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {deletingId === sample.id ? 'در حال حذف...' : 'حذف'}
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        ) : (
          <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <form onSubmit={addGenre} className="soft-shadow rounded-3xl bg-white p-6 md:p-8">
              <h2 className="text-2xl font-bold text-[#1F2937]">افزودن ژانر</h2>
              <p className="mt-2 leading-8 text-[#6B7280]">ژانرهای مشخص را اینجا تعریف کنید. هر کاربر یک نمونه تصادفی از هر ژانر می‌شنود.</p>
              <label className="mt-6 block font-bold text-[#1F2937]" htmlFor="new-genre">نام ژانر</label>
              <input
                id="new-genre"
                value={newGenreName}
                onChange={(e) => setNewGenreName(e.target.value)}
                required
                minLength={2}
                maxLength={80}
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />
              {formError && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
              {success && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
              <button
                disabled={genreBusy === 'create'}
                className="mt-6 w-full rounded-2xl bg-[#3949AB] px-6 py-4 font-bold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {genreBusy === 'create' ? 'در حال ذخیره...' : 'افزودن ژانر'}
              </button>
            </form>

            <div className="space-y-4">
              {genres.length === 0 ? (
                <div className="soft-shadow rounded-3xl bg-white p-10 text-center text-[#6B7280]">هنوز ژانری تعریف نشده است.</div>
              ) : (
                genres.map((genre) => (
                  <article key={genre.id} className="soft-shadow rounded-3xl bg-white p-5">
                    {editingGenreId === genre.id ? (
                      <div className="flex flex-col gap-3">
                        <input
                          value={editingGenreName}
                          onChange={(e) => setEditingGenreName(e.target.value)}
                          className="w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
                        />
                        <div className="flex gap-2">
                          <button type="button" disabled={genreBusy === genre.id} onClick={() => saveGenre(genre)} className="flex-1 rounded-2xl bg-[#3949AB] px-4 py-3 font-bold text-white">ذخیره</button>
                          <button type="button" onClick={() => setEditingGenreId('')} className="flex-1 rounded-2xl border border-[#E5E7EB] px-4 py-3 font-bold">انصراف</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-lg font-bold text-[#1F2937]">{genre.name}</h3>
                          <span className="rounded-full bg-[#F7F8FA] px-3 py-1 text-sm text-[#6B7280]">{genre._count?.samples ?? 0} نمونه</span>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <button
                            type="button"
                            onClick={() => { setEditingGenreId(genre.id); setEditingGenreName(genre.name); setFormError(''); }}
                            className="flex-1 rounded-2xl border border-[#E5E7EB] px-4 py-3 font-bold text-[#1F2937]"
                          >
                            ویرایش
                          </button>
                          <button
                            type="button"
                            disabled={genreBusy === genre.id}
                            onClick={() => deleteGenre(genre)}
                            className="flex-1 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-bold text-red-700 disabled:opacity-40"
                          >
                            {genreBusy === genre.id ? '...' : 'حذف'}
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                ))
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
