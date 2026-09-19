'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AudioLines,
  BookOpen,
  Headphones,
  Loader2,
  MessageSquareText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import AdminShell from '@/components/AdminShell';
import SampleModal, { type EditableSample, type SampleGenre } from '@/components/SampleModal';
import { toastError, toastSuccess } from '@/components/ToastHost';
import { sampleStageLabel } from '@/lib/sample-stage';

export default function SampleListClient() {
  const router = useRouter();
  const [samples, setSamples] = useState<EditableSample[]>([]);
  const [genres, setGenres] = useState<SampleGenre[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EditableSample | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch('/api/admin/samples');
        if (response.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!response.ok) throw new Error('خطا در دریافت نمونه‌های صوتی.');
        const data = await response.json();
        setSamples(data.samples || []);
        setGenres(data.genres || []);
      } catch (error) {
        toastError(error instanceof Error ? error.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const filteredSamples = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('fa');
    return samples.filter((sample) => {
      if (stageFilter !== 'all' && (sample.stage ?? 1) !== Number(stageFilter)) return false;
      if (!normalized) return true;
      return [sample.title, sample.author, sample.narrator, sample.genre.name]
        .some((value) => value?.toLocaleLowerCase('fa').includes(normalized));
    });
  }, [query, samples, stageFilter]);

  const totalEvaluations = samples.reduce((sum, sample) => sum + sample._count.evaluations, 0);
  const genresCount = new Set(samples.map((sample) => sample.genre.id)).size;

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(sample: EditableSample) {
    setEditing(sample);
    setModalOpen(true);
  }

  function saveSample(saved: EditableSample) {
    setSamples((current) => {
      const exists = current.some((sample) => sample.id === saved.id);
      return exists
        ? current.map((sample) => (sample.id === saved.id ? saved : sample))
        : [saved, ...current];
    });
  }

  async function deleteSample(sample: EditableSample) {
    const confirmed = window.confirm(
      sample._count.evaluations > 0
        ? `نمونه «${sample.title}» و ${sample._count.evaluations} نظر مرتبط با آن حذف می‌شود. ادامه می‌دهید؟`
        : `نمونه «${sample.title}» از پایگاه داده حذف شود؟`,
    );
    if (!confirmed) return;
    setBusyId(sample.id);
    try {
      const response = await fetch(`/api/admin/samples/${sample.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'حذف نمونه انجام نشد.');
      setSamples((current) => current.filter((item) => item.id !== sample.id));
      toastSuccess('نمونه صوتی حذف شد.');
    } catch (error) {
      toastError(error instanceof Error ? error.message : 'حذف نمونه انجام نشد.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <AdminShell active="samples" title="نمونه‌های صوتی">
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-3xl bg-linear-to-l from-[#1D2458] via-[#3949AB] to-[#6977DB] p-5 text-white shadow-[0_24px_60px_rgba(57,73,171,.2)] sm:p-8">
          <div className="absolute -top-20 -left-12 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -right-20 -bottom-28 h-60 w-60 rounded-full bg-indigo-300/15 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.22em] text-white/55">
                <AudioLines size={15} />
                AUDIO LIBRARY
              </div>
              <h2 className="mt-3 text-2xl font-black sm:text-3xl">کتابخانه نمونه‌های صوتی</h2>
              <p className="mt-2 max-w-xl text-sm leading-7 text-white/65">
                فایل‌ها، اطلاعات کتاب و بازخوردهای شنوندگان را از یک نمای یکپارچه مدیریت کنید.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-black text-[#303A8C] shadow-xl transition hover:-translate-y-0.5"
            >
              <Plus size={19} />
              افزودن نمونه
            </button>
          </div>
        </section>

        {!loading && (
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: 'کل نمونه‌ها', value: samples.length, icon: Headphones, color: 'bg-indigo-50 text-indigo-600' },
              { label: 'بازخوردها', value: totalEvaluations, icon: MessageSquareText, color: 'bg-emerald-50 text-emerald-600' },
              { label: 'ژانرهای فعال', value: genresCount, icon: BookOpen, color: 'bg-amber-50 text-amber-600' },
              { label: 'مرحله دوم', value: samples.filter((item) => item.stage === 2).length, icon: AudioLines, color: 'bg-rose-50 text-rose-600' },
            ].map(({ label, value, icon: Icon, color }) => (
              <article key={label} className="rounded-2xl border border-[#E8EAF0] bg-white p-4 shadow-[0_8px_26px_rgba(16,24,40,.035)] sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-[#98A2B3]">{label}</p>
                    <p className="mt-2 text-2xl font-black text-[#101828]">{value}</p>
                  </div>
                  <span className={`grid h-10 w-10 place-items-center rounded-2xl ${color}`}>
                    <Icon size={19} />
                  </span>
                </div>
              </article>
            ))}
          </section>
        )}

        <section className="flex flex-col gap-3 rounded-2xl border border-[#E8EAF0] bg-white p-3 shadow-[0_8px_30px_rgba(16,24,40,.035)] sm:flex-row">
          <label className="relative flex-1">
            <Search className="absolute top-1/2 right-4 -translate-y-1/2 text-[#98A2B3]" size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست‌وجو در عنوان، نویسنده، راوی یا ژانر..."
              className="h-12 w-full rounded-xl border border-transparent bg-[#F7F8FA] pr-11 pl-4 text-sm outline-none transition focus:border-[#3949AB]/30 focus:bg-white focus:ring-4 focus:ring-[#3949AB]/8"
            />
          </label>
          <select
            value={stageFilter}
            onChange={(event) => setStageFilter(event.target.value)}
            className="h-12 rounded-xl border border-transparent bg-[#F7F8FA] px-4 text-sm font-bold text-[#475467] outline-none focus:border-[#3949AB]/30"
          >
            <option value="all">همه مراحل</option>
            <option value="1">مرحله اول</option>
            <option value="2">مرحله دوم</option>
          </select>
        </section>

        {loading ? (
          <div className="grid min-h-72 place-items-center rounded-3xl border border-[#E8EAF0] bg-white">
            <div className="text-center text-[#667085]">
              <Loader2 className="mx-auto animate-spin text-[#3949AB]" size={28} />
              <p className="mt-3 text-sm font-bold">در حال آماده‌سازی کتابخانه...</p>
            </div>
          </div>
        ) : filteredSamples.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D9DDE7] bg-white px-5 py-16 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#EEF0FF] text-[#3949AB]">
              <AudioLines size={28} />
            </span>
            <h3 className="mt-5 font-black text-[#101828]">
              {samples.length === 0 ? 'هنوز نمونه‌ای ثبت نشده است' : 'نمونه‌ای پیدا نشد'}
            </h3>
            <p className="mt-2 text-sm text-[#98A2B3]">
              {samples.length === 0 ? 'اولین فایل صوتی را به کتابخانه اضافه کنید.' : 'عبارت جست‌وجو یا فیلتر را تغییر دهید.'}
            </p>
            {samples.length === 0 && (
              <button type="button" onClick={openCreate} className="mt-5 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white">
                افزودن اولین نمونه
              </button>
            )}
          </div>
        ) : (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredSamples.map((sample, index) => {
              const gradients = [
                'from-indigo-500 to-violet-500',
                'from-rose-500 to-orange-400',
                'from-emerald-500 to-teal-400',
                'from-sky-500 to-blue-500',
              ];
              return (
                <article
                  key={sample.id}
                  className="group overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white shadow-[0_8px_30px_rgba(31,41,55,.04)] transition hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(31,41,55,.09)]"
                >
                  <div className={`relative h-24 bg-linear-to-l ${gradients[index % gradients.length]}`}>
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(255,255,255,.3),transparent_45%)]" />
                    <span className="absolute right-5 bottom-4 grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/15 text-white backdrop-blur">
                      <AudioLines size={21} />
                    </span>
                    <span className="absolute top-4 left-4 rounded-full bg-black/15 px-3 py-1 text-[10px] font-bold text-white backdrop-blur">
                      {sampleStageLabel(sample.stage ?? 1)}
                    </span>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-black text-[#101828]">{sample.title}</h3>
                        <p className="mt-1 truncate text-xs text-[#98A2B3]">
                          {[sample.author, sample.narrator].filter(Boolean).join(' · ') || 'بدون اطلاعات تکمیلی'}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-[#F2F4F7] px-2.5 py-1 text-[10px] font-bold text-[#475467]">
                        {sample.genre.name}
                      </span>
                    </div>

                    <audio controls preload="none" src={sample.audioUrl} className="mt-4 h-9 w-full" />

                    <div className="mt-4 flex items-center justify-between border-t border-[#F0F1F5] pt-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#667085]">
                        <MessageSquareText size={14} />
                        {sample._count.evaluations} بازخورد
                      </span>
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/admin/samples/${sample.id}`}
                          className="rounded-xl px-3 py-2 text-xs font-bold text-[#3949AB] transition hover:bg-[#EEF0FF]"
                        >
                          جزئیات
                        </Link>
                        <button
                          type="button"
                          aria-label={`ویرایش ${sample.title}`}
                          onClick={() => openEdit(sample)}
                          className="grid h-9 w-9 place-items-center rounded-xl text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#344054]"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          aria-label={`حذف ${sample.title}`}
                          disabled={busyId === sample.id}
                          onClick={() => deleteSample(sample)}
                          className="grid h-9 w-9 place-items-center rounded-xl text-red-500 transition hover:bg-red-50 disabled:opacity-40"
                        >
                          {busyId === sample.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      <SampleModal
        open={modalOpen}
        sample={editing}
        genres={genres}
        onClose={() => setModalOpen(false)}
        onSaved={saveSample}
      />
    </AdminShell>
  );
}