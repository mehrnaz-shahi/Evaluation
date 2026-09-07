'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type EvaluationRow = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  participant: { publicId: string };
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

type Genre = { id: string; name: string };

const ratingLabels = ['', 'خیلی ضعیف', 'ضعیف', 'متوسط', 'خوب', 'عالی'];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function AdminClient() {
  const router = useRouter();
  const [tab, setTab] = useState<'submissions' | 'samples'>('submissions');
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
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [description, setDescription] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioInputKey, setAudioInputKey] = useState(0);
  const [deletingId, setDeletingId] = useState('');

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
      if (sampleFilter === sample.id) setSampleFilter('all');
      setSuccess('نمونه صوتی از پایگاه داده حذف شد.');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setDeletingId('');
    }
  }

  async function addSample(event: FormEvent) {
    event.preventDefault();
    if (!audioFile) {
      setFormError('فایل صوتی را انتخاب کنید.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    setSuccess('');
    try {
      const body = new FormData();
      body.set('title', title.trim());
      body.set('genre', genre.trim());
      body.set('description', description.trim());
      body.set('audio', audioFile);
      const res = await fetch('/api/admin/samples', { method: 'POST', body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'افزودن نمونه انجام نشد.');
      setSamples((prev) => [...prev, data.sample].sort((a, b) => a.order - b.order));
      if (!genres.some((item) => item.name === data.sample.genre.name)) {
        setGenres((prev) => [...prev, data.sample.genre].sort((a, b) => a.name.localeCompare(b.name, 'fa')));
      }
      setTitle('');
      setGenre('');
      setDescription('');
      setAudioFile(null);
      setAudioInputKey((key) => key + 1);
      setSuccess('نمونه صوتی با موفقیت اضافه شد.');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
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

        <div className="mb-6 flex gap-2 rounded-2xl bg-white p-2 soft-shadow">
          <button
            onClick={() => setTab('submissions')}
            className={`flex-1 rounded-xl px-4 py-3 font-bold transition ${tab === 'submissions' ? 'bg-[#3949AB] text-white' : 'text-[#6B7280] hover:bg-[#F7F8FA]'}`}
          >
            نظرات کاربران
          </button>
          <button
            onClick={() => setTab('samples')}
            className={`flex-1 rounded-xl px-4 py-3 font-bold transition ${tab === 'samples' ? 'bg-[#3949AB] text-white' : 'text-[#6B7280] hover:bg-[#F7F8FA]'}`}
          >
            نمونه‌های صوتی
          </button>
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

            <div className="soft-shadow rounded-3xl bg-white p-5">
              <label className="text-sm font-bold text-[#1F2937]" htmlFor="sample-filter">فیلتر بر اساس نمونه</label>
              <select
                id="sample-filter"
                value={sampleFilter}
                onChange={(e) => setSampleFilter(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10 md:max-w-sm"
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
                        <p className="mt-1 text-sm text-[#6B7280]">شرکت‌کننده {item.participant.publicId.slice(0, 8)} · {formatDate(item.createdAt)}</p>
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
        ) : (
          <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <form onSubmit={addSample} className="soft-shadow rounded-3xl bg-white p-6 md:p-8">
              <h2 className="text-2xl font-bold text-[#1F2937]">افزودن نمونه صوتی</h2>
              <p className="mt-2 leading-8 text-[#6B7280]">عنوان، ژانر و فایل صوتی را وارد کنید تا در ارزیابی کاربران نمایش داده شود.</p>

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

              <label className="mt-5 block font-bold text-[#1F2937]" htmlFor="genre">ژانر</label>
              <input
                id="genre"
                list="genre-options"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                required
                minLength={2}
                maxLength={80}
                placeholder="مثلاً داستانی"
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />
              <datalist id="genre-options">
                {genres.map((item) => <option key={item.id} value={item.name} />)}
              </datalist>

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
                required
                className="mt-2 w-full rounded-2xl border border-dashed border-[#D1D5DB] bg-[#F7F8FA] px-4 py-4 text-sm file:ml-4 file:rounded-xl file:border-0 file:bg-[#3949AB] file:px-4 file:py-2 file:font-bold file:text-white"
              />
              {audioFile && <p className="mt-2 text-sm text-[#6B7280]">{audioFile.name}</p>}

              {formError && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
              {success && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}

              <button
                disabled={submitting}
                className="mt-6 w-full rounded-2xl bg-[#FF6B5E] px-6 py-4 font-bold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? 'در حال ذخیره...' : 'افزودن نمونه'}
              </button>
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
                    <audio controls className="mt-4 w-full" src={sample.audioUrl} />
                    <button
                      type="button"
                      disabled={deletingId === sample.id}
                      onClick={() => deleteSample(sample)}
                      className="mt-4 w-full rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {deletingId === sample.id ? 'در حال حذف...' : 'حذف از پایگاه داده'}
                    </button>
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
