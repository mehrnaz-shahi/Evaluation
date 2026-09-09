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

  const sampleResponseStats = useMemo(() => {
    const maxCount = Math.max(1, ...samples.map((sample) => sample._count.evaluations));
    return [...samples]
      .map((sample) => {
        const sampleEvals = evaluations.filter((item) => item.sample.id === sample.id);
        const average = sampleEvals.length
          ? Number((sampleEvals.reduce((sum, item) => sum + item.rating, 0) / sampleEvals.length).toFixed(1))
          : 0;
        return { sample, count: sample._count.evaluations, average, maxCount };
      })
      .sort((a, b) => b.count - a.count || a.sample.title.localeCompare(b.sample.title, 'fa'));
  }, [samples, evaluations]);

  const genreSampleStats = useMemo(() => {
    const counts = genres.map((genre) => ({
      genre,
      count: genre._count?.samples ?? samples.filter((sample) => sample.genre.id === genre.id).length,
    }));
    const maxCount = Math.max(1, ...counts.map((item) => item.count));
    return counts
      .map((item) => ({ ...item, maxCount }))
      .sort((a, b) => b.count - a.count || a.genre.name.localeCompare(b.genre.name, 'fa'));
  }, [genres, samples]);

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
<main
  dir="rtl"
  className="min-h-screen bg-[#F6F7FB] text-[#111827]"
>
  <div className="flex min-h-screen">

    {/* Sidebar */}
    <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 border-l border-[#E8EAF0] bg-white lg:flex lg:flex-col">

      {/* Brand */}
      <div className="flex h-[76px] items-center border-b border-[#F0F1F5] px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3949AB] text-lg font-black text-white shadow-sm">
            A
          </div>

          <div>
            <p className="text-sm font-extrabold tracking-tight text-[#111827]">
              Audiobook
            </p>
            <p className="text-[11px] font-medium text-[#9CA3AF]">
              Evaluation Panel
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-6">

        <p className="mb-3 px-3 text-[10px] font-bold tracking-widest text-[#9CA3AF]">
          مدیریت
        </p>

        <div className="space-y-1">

          <button
            type="button"
            onClick={() => {
              setTab('submissions');
              setFormError('');
              setSuccess('');
            }}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold transition ${
              tab === 'submissions'
                ? 'bg-[#3949AB]/10 text-[#3949AB]'
                : 'text-[#667085] hover:bg-[#F7F8FC] hover:text-[#1F2937]'
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs ${
                tab === 'submissions'
                  ? 'bg-[#3949AB] text-white'
                  : 'bg-[#F3F4F7] text-[#667085]'
              }`}
            >
              ✓
            </span>

            <span>نظرات کاربران</span>

            {tab === 'submissions' && (
              <span className="mr-auto h-1.5 w-1.5 rounded-full bg-[#3949AB]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('samples');
              setFormError('');
              setSuccess('');
            }}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold transition ${
              tab === 'samples'
                ? 'bg-[#3949AB]/10 text-[#3949AB]'
                : 'text-[#667085] hover:bg-[#F7F8FC] hover:text-[#1F2937]'
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs ${
                tab === 'samples'
                  ? 'bg-[#3949AB] text-white'
                  : 'bg-[#F3F4F7] text-[#667085]'
              }`}
            >
              ♪
            </span>

            <span>نمونه‌های صوتی</span>

            {tab === 'samples' && (
              <span className="mr-auto h-1.5 w-1.5 rounded-full bg-[#3949AB]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('genres');
              setFormError('');
              setSuccess('');
            }}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold transition ${
              tab === 'genres'
                ? 'bg-[#3949AB]/10 text-[#3949AB]'
                : 'text-[#667085] hover:bg-[#F7F8FC] hover:text-[#1F2937]'
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs ${
                tab === 'genres'
                  ? 'bg-[#3949AB] text-white'
                  : 'bg-[#F3F4F7] text-[#667085]'
              }`}
            >
              ◈
            </span>

            <span>ژانرها</span>

            {tab === 'genres' && (
              <span className="mr-auto h-1.5 w-1.5 rounded-full bg-[#3949AB]" />
            )}
          </button>

        </div>

        <div className="my-7 h-px bg-[#F0F1F5]" />

        <p className="mb-3 px-3 text-[10px] font-bold tracking-widest text-[#9CA3AF]">
          وضعیت
        </p>

        <div className="rounded-2xl bg-[#F8F9FC] p-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold text-[#667085]">
              سیستم فعال است
            </span>
          </div>

          <p className="mt-2 text-[11px] leading-5 text-[#98A2B3]">
            پنل ارزیابی نمونه‌های کتاب صوتی
          </p>
        </div>
      </nav>

      {/* Sidebar footer */}
      <div className="border-t border-[#F0F1F5] p-4">
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-[#667085] transition hover:bg-red-50 hover:text-red-600"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5F6F8] text-xs">
            ↪
          </span>

          خروج از حساب
        </button>
      </div>
    </aside>

    {/* Main */}
    <div className="min-w-0 flex-1">

      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-[#E8EAF0] bg-[#F6F7FB]/90 backdrop-blur-xl">
        <div className="flex h-[76px] items-center justify-between px-5 md:px-8">

          <div>
            <p className="text-[11px] font-bold tracking-wide text-[#9CA3AF]">
              AUDIOBOOK EVALUATION
            </p>

            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#111827] md:text-2xl">
              {tab === 'submissions'
                ? 'مرور ارزیابی‌ها'
                : tab === 'samples'
                  ? 'مدیریت نمونه‌های صوتی'
                  : 'مدیریت ژانرها'}
            </h1>
          </div>

          <div className="flex items-center gap-3">

            <div className="hidden items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 md:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-[#667085]">
                پنل فعال
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-bold text-[#475467] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              خروج
            </button>

          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-5 py-7 md:px-8 md:py-9">

        {/* Mobile navigation */}
        <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-[#E8EAF0] bg-white p-1.5 lg:hidden">
          {[
            ['submissions', 'نظرات'],
            ['samples', 'نمونه‌ها'],
            ['genres', 'ژانرها'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id as typeof tab);
                setFormError('');
                setSuccess('');
              }}
              className={`min-w-fit flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                tab === id
                  ? 'bg-[#3949AB] text-white shadow-sm'
                  : 'text-[#667085] hover:bg-[#F7F8FC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ========================================================= */}
        {/* SUBMISSIONS */}
        {/* ========================================================= */}

        {tab === 'submissions' ? (
          <section className="space-y-6">

            {/* KPI */}
            <div className="grid gap-4 md:grid-cols-3">

              <article className="group rounded-2xl border border-[#E7E9EF] bg-white p-5 transition hover:border-[#D9DCEF]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#98A2B3]">
                      کل ارزیابی‌ها
                    </p>

                    <p className="mt-3 text-3xl font-black tracking-tight text-[#111827]">
                      {stats.totalEvaluations}
                    </p>

                    <p className="mt-2 text-xs text-[#98A2B3]">
                      ثبت‌شده در سیستم
                    </p>
                  </div>

                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3949AB]/10 text-sm font-black text-[#3949AB]">
                    #
                  </span>
                </div>
              </article>

              <article className="group rounded-2xl border border-[#E7E9EF] bg-white p-5 transition hover:border-[#D9DCEF]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#98A2B3]">
                      شرکت‌کنندگان
                    </p>

                    <p className="mt-3 text-3xl font-black tracking-tight text-[#111827]">
                      {stats.uniqueParticipants}
                    </p>

                    <p className="mt-2 text-xs text-[#98A2B3]">
                      کاربر منحصربه‌فرد
                    </p>
                  </div>

                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3949AB]/10 text-sm font-black text-[#3949AB]">
                    ◎
                  </span>
                </div>
              </article>

              <article className="group rounded-2xl border border-[#E7E9EF] bg-white p-5 transition hover:border-[#D9DCEF]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#98A2B3]">
                      میانگین امتیاز
                    </p>

                    <p className="mt-3 text-3xl font-black tracking-tight text-[#111827]">
                      {stats.averageRating || '—'}
                    </p>

                    <p className="mt-2 text-xs text-[#98A2B3]">
                      از ۵ امتیاز
                    </p>
                  </div>

                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5B942]/15 text-sm font-black text-[#D99A00]">
                    ★
                  </span>
                </div>
              </article>

            </div>

            {/* Samples overview */}
            <div className="rounded-2xl border border-[#E7E9EF] bg-white">

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F4] px-5 py-5 md:px-6">
                <div>
                  <h2 className="font-extrabold text-[#111827]">
                    عملکرد نمونه‌های صوتی
                  </h2>

                  <p className="mt-1 text-xs text-[#98A2B3]">
                    تعداد ارزیابی‌های ثبت‌شده برای هر نمونه
                  </p>
                </div>

                <span className="rounded-lg bg-[#F5F6F8] px-3 py-1.5 text-xs font-bold text-[#667085]">
                  {samples.length} نمونه
                </span>
              </div>

              <div className="p-5 md:p-6">

                {sampleResponseStats.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#DDE1E8] bg-[#FAFBFC] px-5 py-12 text-center">
                    <p className="text-sm font-bold text-[#667085]">
                      هنوز نمونه صوتی‌ای ثبت نشده است.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">

                    {sampleResponseStats.map(
                      ({ sample, count, average, maxCount }) => (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => setSampleFilter(sample.id)}
                          className={`group rounded-xl border p-4 text-right transition ${
                            sampleFilter === sample.id
                              ? 'border-[#3949AB]/40 bg-[#3949AB]/5'
                              : 'border-[#E8EAF0] bg-white hover:border-[#C9CCDC] hover:bg-[#FAFBFF]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">

                            <div className="min-w-0">
                              <p className="truncate font-bold text-[#1F2937]">
                                {sample.title}
                              </p>

                              <div className="mt-1.5 flex items-center gap-2">
                                <span className="text-xs text-[#98A2B3]">
                                  {sample.genre.name}
                                </span>

                                {average && (
                                  <>
                                    <span className="text-[#D0D5DD]">•</span>
                                    <span className="text-xs font-semibold text-[#667085]">
                                      ★ {average}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            <span className="shrink-0 text-2xl font-black tracking-tight text-[#3949AB]">
                              {count}
                            </span>
                          </div>

                          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#EEF0F4]">
                            <div
                              className="h-full rounded-full bg-[#3949AB] transition-all"
                              style={{
                                width: `${Math.round(
                                  (count / maxCount) * 100
                                )}%`,
                              }}
                            />
                          </div>

                          <p className="mt-2 text-[11px] font-medium text-[#98A2B3]">
                            {count} ارزیابی
                          </p>
                        </button>
                      )
                    )}

                  </div>
                )}

              </div>
            </div>

            {/* Filter */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[#E7E9EF] bg-white p-4 md:flex-row md:items-center">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3949AB]/10 text-xs font-black text-[#3949AB]">
                  ≡
                </span>

                <label
                  className="text-sm font-bold text-[#344054]"
                  htmlFor="sample-filter"
                >
                  فیلتر ارزیابی‌ها
                </label>
              </div>

              <select
                id="sample-filter"
                value={sampleFilter}
                onChange={(e) => setSampleFilter(e.target.value)}
                className="w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm font-medium text-[#344054] outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10 md:max-w-sm"
              >
                <option value="all">همه نمونه‌ها</option>

                {samples.map((sample) => (
                  <option key={sample.id} value={sample.id}>
                    {sample.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Evaluations */}
            {filteredEvaluations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                <p className="text-sm font-bold text-[#667085]">
                  هنوز نظری ثبت نشده است.
                </p>
              </div>
            ) : (
              <div className="space-y-3">

                {filteredEvaluations.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#E7E9EF] bg-white p-5 transition hover:border-[#D9DCEF] md:p-6"
                  >
                    <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">

                      <div className="min-w-0">

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-[#3949AB]/10 px-2.5 py-1 text-[11px] font-bold text-[#3949AB]">
                            {item.sample.genre.name}
                          </span>

                          <span className="text-xs text-[#98A2B3]">
                            {formatDate(item.createdAt)}
                          </span>
                        </div>

                        <h2 className="mt-3 text-lg font-extrabold text-[#111827]">
                          {item.sample.title}
                        </h2>

                        <p className="mt-1 text-xs text-[#98A2B3]">
                          {item.participant.name || 'کاربر'} · شناسه{' '}
                          {item.participant.publicId}
                        </p>

                      </div>

                      <div
                        className="shrink-0 rounded-xl bg-[#FFFBEB] px-4 py-3 text-right"
                        dir="ltr"
                      >
                        <div className="text-lg tracking-widest text-[#F5B942]">
                          {'★'.repeat(item.rating)}
                          <span className="text-[#E5E7EB]">
                            {'★'.repeat(5 - item.rating)}
                          </span>
                        </div>

                        <p className="mt-1 text-right text-[11px] font-semibold text-[#8A6A14]">
                          {ratingLabels[item.rating]}
                        </p>
                      </div>

                    </div>

                    <div className="mt-5 border-t border-[#F0F1F5] pt-5">
                      <p className="whitespace-pre-wrap text-sm leading-8 text-[#475467]">
                        {item.comment}
                      </p>
                    </div>

                  </article>
                ))}

              </div>
            )}

          </section>

        ) : tab === 'samples' ? (

          /* ========================================================= */
          /* SAMPLES */
          /* ========================================================= */

          <section className="space-y-6">

            <div className="grid gap-4 md:grid-cols-3">

              <div className="rounded-2xl border border-[#E7E9EF] bg-white p-5">
                <p className="text-xs font-bold text-[#98A2B3]">
                  تعداد نمونه‌ها
                </p>

                <p className="mt-2 text-3xl font-black text-[#111827]">
                  {samples.length}
                </p>

                <p className="mt-1 text-xs text-[#98A2B3]">
                  فایل صوتی فعال
                </p>
              </div>

              <div className="rounded-2xl border border-[#E7E9EF] bg-white p-5">
                <p className="text-xs font-bold text-[#98A2B3]">
                  ژانرهای فعال
                </p>

                <p className="mt-2 text-3xl font-black text-[#111827]">
                  {genres.length}
                </p>

                <p className="mt-1 text-xs text-[#98A2B3]">
                  دسته‌بندی موجود
                </p>
              </div>

              <div className="rounded-2xl border border-[#E7E9EF] bg-[#3949AB] p-5 text-white">
                <p className="text-xs font-bold text-white/60">
                  وضعیت محتوا
                </p>

                <p className="mt-2 text-lg font-extrabold">
                  آماده ارزیابی
                </p>

                <p className="mt-1 text-xs text-white/60">
                  نمونه‌ها برای کاربران قابل استفاده‌اند
                </p>
              </div>

            </div>

            <div className="rounded-2xl border border-[#E7E9EF] bg-white p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-sm font-extrabold text-[#111827]">نمونه‌ها در هر ژانر</h2>
                <p className="text-xs font-bold text-[#98A2B3]">
                  {samples.length} نمونه در {genres.length} ژانر
                </p>
              </div>
              {genreSampleStats.length === 0 ? (
                <p className="text-sm text-[#98A2B3]">هنوز ژانری تعریف نشده است.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {genreSampleStats.map(({ genre, count, maxCount }) => (
                    <article key={genre.id} className="rounded-xl border border-[#E7E9EF] bg-[#F8F9FC] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-extrabold text-[#111827]">{genre.name}</p>
                        <p className="text-2xl font-black text-[#3949AB]">{count}</p>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
                        <div
                          className="h-full rounded-full bg-[#3949AB]"
                          style={{ width: `${Math.round((count / maxCount) * 100)}%` }}
                        />
                      </div>
                      <p className="mt-2 text-[11px] font-bold text-[#98A2B3]">{count} نمونه صوتی</p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-6 xl:grid-cols-[420px_1fr]">

              {/* Add sample */}
              <form
                onSubmit={saveSample}
                className="h-fit rounded-2xl border border-[#E7E9EF] bg-white"
              >

                <div className="border-b border-[#EEF0F4] px-6 py-5">
                  <p className="text-xs font-bold text-[#3949AB]">
                    CONTENT MANAGEMENT
                  </p>

                  <h2 className="mt-1 text-xl font-extrabold text-[#111827]">
                    {editingSampleId
                      ? 'ویرایش نمونه صوتی'
                      : 'افزودن نمونه صوتی'}
                  </h2>

                  <p className="mt-2 text-xs leading-6 text-[#98A2B3]">
                    {editingSampleId
                      ? 'اطلاعات و فایل نمونه صوتی را ویرایش کنید.'
                      : 'یک نمونه صوتی برای استفاده در ارزیابی کاربران اضافه کنید.'}
                  </p>
                </div>

                <div className="space-y-5 p-6">

                  <div>
                    <label
                      className="text-xs font-bold text-[#344054]"
                      htmlFor="title"
                    >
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
                    <label
                      className="text-xs font-bold text-[#344054]"
                      htmlFor="genreId"
                    >
                      ژانر
                    </label>

                    <select
                      id="genreId"
                      value={genreId}
                      onChange={(e) => setGenreId(e.target.value)}
                      required
                      className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
                    >
                      {genres.length === 0 && (
                        <option value="">
                          ابتدا ژانر بسازید
                        </option>
                      )}

                      {genres.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      className="text-xs font-bold text-[#344054]"
                      htmlFor="description"
                    >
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
                    <label
                      className="text-xs font-bold text-[#344054]"
                      htmlFor="audio"
                    >
                      فایل صوتی
                    </label>

                    <div className="mt-2 rounded-xl border border-dashed border-[#CDD2DA] bg-[#FAFBFC] p-4 transition hover:border-[#3949AB]/50 hover:bg-[#F8F9FF]">
                      <input
                        key={audioInputKey}
                        id="audio"
                        type="file"
                        accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/webm,audio/aac,.mp3,.wav,.ogg,.m4a,.webm,.aac"
                        onChange={(e) =>
                          setAudioFile(e.target.files?.[0] ?? null)
                        }
                        required={!editingSampleId}
                        className="w-full text-xs text-[#667085] file:ml-3 file:rounded-lg file:border-0 file:bg-[#3949AB] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                      />

                      {audioFile && (
                        <p className="mt-3 truncate text-xs font-medium text-[#667085]">
                          {audioFile.name}
                        </p>
                      )}

                      {editingSampleId && !audioFile && (
                        <p className="mt-3 text-xs leading-5 text-[#98A2B3]">
                          در صورت انتخاب نکردن فایل جدید، فایل فعلی حفظ می‌شود.
                        </p>
                      )}
                    </div>
                  </div>

                  {formError && (
                    <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-medium leading-6 text-red-700">
                      {formError}
                    </p>
                  )}

                  {success && (
                    <p className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs font-medium leading-6 text-emerald-700">
                      {success}
                    </p>
                  )}

                  <button
                    disabled={submitting || genres.length === 0}
                    className="w-full rounded-xl bg-[#3949AB] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {submitting
                      ? submitLabel || 'در حال ذخیره...'
                      : editingSampleId
                        ? 'ذخیره تغییرات'
                        : 'افزودن نمونه'}
                  </button>

                  {editingSampleId && (
                    <button
                      type="button"
                      onClick={resetSampleForm}
                      className="w-full rounded-xl border border-[#E2E5EB] px-5 py-3 text-sm font-bold text-[#475467] transition hover:bg-[#F8F9FC]"
                    >
                      انصراف از ویرایش
                    </button>
                  )}

                </div>
              </form>

              {/* Samples list */}
              <div className="space-y-3">

                {samples.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                    <p className="text-sm font-bold text-[#667085]">
                      هنوز نمونه صوتی‌ای ثبت نشده است.
                    </p>
                  </div>
                ) : (
                  samples.map((sample) => (
                    <article
                      key={sample.id}
                      className="rounded-2xl border border-[#E7E9EF] bg-white p-5 transition hover:border-[#D9DCEF]"
                    >
                      <div className="flex flex-col gap-4">

                        <div className="flex items-start justify-between gap-4">

                          <div className="min-w-0">
                            <span className="rounded-lg bg-[#3949AB]/10 px-2.5 py-1 text-[11px] font-bold text-[#3949AB]">
                              {sample.genre.name}
                            </span>

                            <h3 className="mt-3 truncate text-base font-extrabold text-[#111827]">
                              {sample.title}
                            </h3>

                            {sample.description && (
                              <p className="mt-1.5 line-clamp-2 text-xs leading-6 text-[#98A2B3]">
                                {sample.description}
                              </p>
                            )}
                          </div>

                          <span className="shrink-0 rounded-lg bg-[#F5F6F8] px-2.5 py-1.5 text-[11px] font-bold text-[#667085]">
                            {sample._count.evaluations} نظر
                          </span>

                        </div>

                        <div className="rounded-xl bg-[#F8F9FC] p-2">
                          <audio
                            key={sample.audioUrl}
                            controls
                            className="h-10 w-full"
                            src={sample.audioUrl}
                          />
                        </div>

                        <div className="flex gap-2">

                          <button
                            type="button"
                            onClick={() => startEditSample(sample)}
                            className="flex-1 rounded-xl border border-[#E2E5EB] px-4 py-2.5 text-xs font-bold text-[#344054] transition hover:border-[#3949AB]/30 hover:bg-[#F8F9FF] hover:text-[#3949AB]"
                          >
                            ویرایش
                          </button>

                          <button
                            type="button"
                            disabled={deletingId === sample.id}
                            onClick={() => deleteSample(sample)}
                            className="flex-1 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {deletingId === sample.id
                              ? 'در حال حذف...'
                              : 'حذف'}
                          </button>

                        </div>

                      </div>
                    </article>
                  ))
                )}

              </div>
            </div>

          </section>

        ) : (

          /* ========================================================= */
          /* GENRES */
          /* ========================================================= */

          <section className="space-y-6">

            <div className="grid gap-4 md:grid-cols-3">

              <div className="rounded-2xl border border-[#E7E9EF] bg-white p-5">
                <p className="text-xs font-bold text-[#98A2B3]">
                  تعداد ژانرها
                </p>

                <p className="mt-2 text-3xl font-black text-[#111827]">
                  {genres.length}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E7E9EF] bg-white p-5">
                <p className="text-xs font-bold text-[#98A2B3]">
                  نمونه‌های صوتی
                </p>

                <p className="mt-2 text-3xl font-black text-[#111827]">
                  {samples.length}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E7E9EF] bg-[#3949AB] p-5 text-white">
                <p className="text-xs font-bold text-white/60">
                  ساختار ارزیابی
                </p>

                <p className="mt-2 text-lg font-extrabold">
                  ژانر محور
                </p>

                <p className="mt-1 text-xs text-white/60">
                  هر کاربر نمونه‌ای از هر ژانر دریافت می‌کند.
                </p>
              </div>

            </div>

            <div className="grid gap-6 xl:grid-cols-[420px_1fr]">

              {/* Create genre */}
              <form
                onSubmit={addGenre}
                className="h-fit rounded-2xl border border-[#E7E9EF] bg-white"
              >

                <div className="border-b border-[#EEF0F4] px-6 py-5">
                  <p className="text-xs font-bold text-[#3949AB]">
                    CONTENT MANAGEMENT
                  </p>

                  <h2 className="mt-1 text-xl font-extrabold text-[#111827]">
                    افزودن ژانر
                  </h2>

                  <p className="mt-2 text-xs leading-6 text-[#98A2B3]">
                    ژانرهای مورد استفاده در مطالعه را مدیریت کنید.
                  </p>
                </div>

                <div className="p-6">

                  <label
                    className="text-xs font-bold text-[#344054]"
                    htmlFor="new-genre"
                  >
                    نام ژانر
                  </label>

                  <input
                    id="new-genre"
                    value={newGenreName}
                    onChange={(e) => setNewGenreName(e.target.value)}
                    required
                    minLength={2}
                    maxLength={80}
                    className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
                  />

                  {formError && (
                    <p className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-medium text-red-700">
                      {formError}
                    </p>
                  )}

                  {success && (
                    <p className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                      {success}
                    </p>
                  )}

                  <button
                    disabled={genreBusy === 'create'}
                    className="mt-5 w-full rounded-xl bg-[#3949AB] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {genreBusy === 'create'
                      ? 'در حال ذخیره...'
                      : 'افزودن ژانر'}
                  </button>

                </div>
              </form>

              {/* Genres */}
              <div className="space-y-3">

                {genres.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                    <p className="text-sm font-bold text-[#667085]">
                      هنوز ژانری تعریف نشده است.
                    </p>
                  </div>
                ) : (
                  genres.map((genre) => (
                    <article
                      key={genre.id}
                      className="rounded-2xl border border-[#E7E9EF] bg-white p-5 transition hover:border-[#D9DCEF]"
                    >
                      {editingGenreId === genre.id ? (
                        <div className="space-y-3">

                          <input
                            value={editingGenreName}
                            onChange={(e) =>
                              setEditingGenreName(e.target.value)
                            }
                            className="w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
                          />

                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={genreBusy === genre.id}
                              onClick={() => saveGenre(genre)}
                              className="flex-1 rounded-xl bg-[#3949AB] px-4 py-3 text-sm font-bold text-white"
                            >
                              ذخیره
                            </button>

                            <button
                              type="button"
                              onClick={() => setEditingGenreId('')}
                              className="flex-1 rounded-xl border border-[#E2E5EB] px-4 py-3 text-sm font-bold text-[#475467]"
                            >
                              انصراف
                            </button>
                          </div>

                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-4">

                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3949AB]/10 text-sm font-black text-[#3949AB]">
                                ◈
                              </div>

                              <div>
                                <h3 className="font-extrabold text-[#111827]">
                                  {genre.name}
                                </h3>

                                <p className="mt-0.5 text-[11px] text-[#98A2B3]">
                                  {genre._count?.samples ?? 0} نمونه صوتی
                                </p>
                              </div>
                            </div>

                            <span className="rounded-lg bg-[#F5F6F8] px-2.5 py-1.5 text-[11px] font-bold text-[#667085]">
                              {genre._count?.samples ?? 0}
                            </span>

                          </div>

                          <div className="mt-4 flex gap-2 border-t border-[#F0F1F5] pt-4">

                            <button
                              type="button"
                              onClick={() => {
                                setEditingGenreId(genre.id);
                                setEditingGenreName(genre.name);
                                setFormError('');
                              }}
                              className="flex-1 rounded-xl border border-[#E2E5EB] px-4 py-2.5 text-xs font-bold text-[#344054] transition hover:bg-[#F8F9FC]"
                            >
                              ویرایش
                            </button>

                            <button
                              type="button"
                              disabled={genreBusy === genre.id}
                              onClick={() => deleteGenre(genre)}
                              className="flex-1 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-40"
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

            </div>

          </section>
        )}

      </div>
    </div>
  </div>
</main>
  );
}
