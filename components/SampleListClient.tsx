'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AudioLines,
  BarChart4,
  BookOpen,
  ChevronLeft,
  Headphones,
  Loader2,
  MessageSquareText,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import AdminShell from '@/components/AdminShell';
import ConfirmModal from '@/components/ConfirmModal';
import SampleModal, { type EditableSample, type SampleGenre } from '@/components/SampleModal';
import SelectInput from '@/components/SelectInput';
import { toastError, toastSuccess } from '@/components/ToastHost';
import { sampleStageLabel } from '@/lib/sample-stage';

const WAVEFORM = [
  34, 52, 28, 68, 41, 58, 22, 74, 46, 63, 31, 79,
  38, 55, 25, 71, 44, 60, 29, 76, 49, 66, 35, 72,
  40, 57, 27, 69, 43, 61, 33, 77, 47, 64, 30, 73,
  36, 54, 24, 70, 45, 59, 32, 75, 48, 65, 37, 78,
];

const HERO_WAVE = [
  18, 34, 52, 28, 66, 41, 78, 55, 32, 70, 46, 84,
  38, 62, 24, 74, 49, 88, 35, 68, 44, 80, 29, 72,
  51, 86, 40, 64, 33, 76, 47, 82, 36, 69, 42, 79,
];

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00';
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
}

function WaveBars({
  bars,
  progress = 0,
  activeClassName,
  idleClassName,
  align = 'center',
  className = '',
}: {
  bars: number[];
  progress?: number;
  activeClassName: string;
  idleClassName: string;
  align?: 'center' | 'end';
  className?: string;
}) {
  return (
    <div
      className={`flex h-full w-full gap-px ${align === 'end' ? 'items-end' : 'items-center'} ${className}`}
      dir="ltr"
    >
      {bars.map((height, index) => {
        const active = progress > 0 && index / Math.max(bars.length - 1, 1) <= progress;
        return (
          <span
            key={index}
            className={`min-w-0 flex-1 rounded-full transition-colors ${active ? activeClassName : idleClassName}`}
            style={{ height: `${height}%` }}
          />
        );
      })}
    </div>
  );
}

let activePreviewAudio: HTMLAudioElement | null = null;

function claimPreviewAudio(audio: HTMLAudioElement) {
  if (activePreviewAudio && activePreviewAudio !== audio && !activePreviewAudio.paused) {
    activePreviewAudio.pause();
  }
  activePreviewAudio = audio;
}

function AudioPreview({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio && activePreviewAudio === audio) activePreviewAudio = null;
    };
  }, []);

  function blobHint(url: string) {
    return url.includes('blob.vercel-storage.com') || url.includes('/api/audio/play');
  }

  async function ensureSrc(audio: HTMLAudioElement) {
    if (!src) throw new Error('missing');
    const absolute = new URL(src, window.location.href).href;
    if (audio.src === absolute) return;
    setLoading(true);
    setCurrentTime(0);
    setDuration(0);
    audio.src = src;
    audio.load();
    await new Promise<void>((resolve, reject) => {
      const onReady = () => {
        cleanup();
        resolve();
      };
      const onFail = () => {
        cleanup();
        reject(new Error('load'));
      };
      const cleanup = () => {
        audio.removeEventListener('canplay', onReady);
        audio.removeEventListener('error', onFail);
      };
      audio.addEventListener('canplay', onReady, { once: true });
      audio.addEventListener('error', onFail, { once: true });
    });
  }

  async function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      claimPreviewAudio(audio);
      await ensureSrc(audio);
      claimPreviewAudio(audio);
      await audio.play();
    } catch {
      const message = !src
        ? 'آدرس فایل صوتی موجود نیست.'
        : blobHint(src)
          ? 'پخش فایل Blob ممکن نیست. BLOB_READ_WRITE_TOKEN را در .env.local بگذارید (vercel env pull) و سرور را ری‌استارت کنید.'
          : 'پخش این فایل صوتی ممکن نیست. مسیر فایل را بررسی کنید.';
      toastError(message);
    } finally {
      setLoading(false);
    }
  }

  function seek(event: MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current;
    if (!audio || !duration || !audio.src) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrentTime(audio.currentTime);
  }

  const progress = duration > 0 ? currentTime / duration : 0;

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#EEF0F4] bg-[#F8F9FC] p-3">
      <audio
        ref={audioRef}
        preload="none"
        onPlay={(event) => {
          claimPreviewAudio(event.currentTarget);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          if (!audioRef.current?.src) return;
          toastError(
            blobHint(src)
              ? 'فایل صوتی بارگذاری نشد. توکن Blob را در .env.local تنظیم کنید.'
              : 'فایل صوتی پیدا نشد یا فرمت آن پشتیبانی نمی‌شود.',
          );
        }}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
      />
      <div className="min-w-0 flex-1">
        <div
          role="slider"
          aria-label="موقعیت پخش"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 0)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onClick={seek}
          className="h-7 w-full cursor-pointer"
        >
          <WaveBars
            bars={WAVEFORM}
            progress={progress}
            activeClassName="bg-[#3949AB]"
            idleClassName="bg-[#D8DCE6]"
          />
        </div>
        <div className="mt-1 flex justify-between text-[9px] font-bold text-[#98A2B3]">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={loading}
        aria-label={playing ? 'توقف پخش' : 'پخش نمونه'}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#3949AB] text-white shadow-lg shadow-indigo-500/20 transition hover:scale-105 disabled:opacity-60"
      >
        {loading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : playing ? (
          <Pause size={16} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" className="-translate-x-px" />
        )}
      </button>
    </div>
  );
}

export default function SampleListClient() {
  const router = useRouter();
  const [samples, setSamples] = useState<EditableSample[]>([]);
  const [genres, setGenres] = useState<SampleGenre[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [genreFilter, setGenreFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EditableSample | null>(null);
  const [pendingDelete, setPendingDelete] = useState<EditableSample | null>(null);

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
      if (genreFilter !== 'all' && sample.genre.id !== genreFilter) return false;
      if (!normalized) return true;
      return [sample.title, sample.author, sample.narrator, sample.genre.name]
        .some((value) => value?.toLocaleLowerCase('fa').includes(normalized));
    });
  }, [genreFilter, query, samples, stageFilter]);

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

  async function confirmDeleteSample() {
    if (!pendingDelete) return;
    const sample = pendingDelete;
    setBusyId(sample.id);
    try {
      const response = await fetch(`/api/admin/samples/${sample.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'حذف نمونه انجام نشد.');
      setSamples((current) => current.filter((item) => item.id !== sample.id));
      setPendingDelete(null);
      toastSuccess('نمونه صوتی حذف شد.');
    } catch (error) {
      toastError(error instanceof Error ? error.message : 'حذف نمونه انجام نشد.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <AdminShell active="samples" title="نمونه‌های صوتی">
      <div className="space-y-5 sm:space-y-6">
        <section className="relative isolate overflow-hidden rounded-4xl bg-[#171D48] text-white shadow-[0_24px_70px_rgba(23,29,72,.22)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(118,132,255,.35),transparent_28%),radial-gradient(circle_at_80%_100%,rgba(93,76,210,.3),transparent_35%)]" />
          <div className="absolute inset-y-0 left-0 hidden w-[42%] items-center justify-center opacity-30 lg:flex">
            <div className="h-40 w-full max-w-sm px-8">
              <WaveBars
                bars={HERO_WAVE}
                progress={1}
                activeClassName="bg-white"
                idleClassName="bg-white"
              />
            </div>
          </div>
          <div className="relative grid min-h-66 gap-7 p-6 sm:p-8 lg:grid-cols-[1.15fr_.85fr] lg:p-10">
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.24em] text-indigo-200/55">
                <Sparkles size={14} />
                AUDIO CONTENT STUDIO
              </div>
              <h2 className="mt-4 max-w-xl text-3xl font-black leading-tight sm:text-4xl">
                کتابخانه صوتی،<br className="hidden sm:block" /> مرتب و آماده ارزیابی
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-indigo-100/55">
                نمونه‌ها را پخش، ویرایش و دسته‌بندی کنید و بازخورد شنوندگان را در یک نمای یکپارچه ببینید.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={openCreate}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-black text-[#273273] shadow-xl transition hover:-translate-y-0.5 hover:shadow-2xl"
                >
                  <Plus size={18} />
                  نمونه صوتی جدید
                </button>
                <span className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/6 px-4 py-4.5 text-xs font-bold text-indigo-100/65 backdrop-blur">
                  <Headphones size={16} />
                  {samples.length} فایل در کتابخانه
                </span>
              </div>
            </div>
          </div>
        </section>

        {!loading && (
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: 'کل نمونه‌ها', value: samples.length, icon: Headphones, color: 'bg-indigo-50 text-indigo-600', accent: 'bg-indigo-500' },
              { label: 'بازخوردها', value: totalEvaluations, icon: MessageSquareText, color: 'bg-emerald-50 text-emerald-600', accent: 'bg-emerald-500' },
              { label: 'ژانرهای فعال', value: genresCount, icon: BookOpen, color: 'bg-amber-50 text-amber-600', accent: 'bg-amber-500' },
              { label: 'مرحله دوم', value: samples.filter((item) => item.stage === 2).length, icon: BarChart4, color: 'bg-rose-50 text-rose-600', accent: 'bg-rose-500' },
            ].map(({ label, value, icon: Icon, color, accent }) => (
              <article key={label} className="group relative overflow-hidden rounded-2xl border border-[#E8EAF0] bg-white p-4 shadow-[0_8px_26px_rgba(16,24,40,.035)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(16,24,40,.07)] sm:p-5">
                <span className={`absolute inset-x-0 top-0 h-0.5 ${accent}`} />
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold tracking-wide text-[#98A2B3]">{label}</p>
                    <p className="mt-2 text-2xl font-black tracking-tight text-[#101828]">{value}</p>
                  </div>
                  <span className={`grid h-11 w-11 place-items-center rounded-2xl transition group-hover:scale-105 ${color}`}>
                    <Icon size={19} />
                  </span>
                </div>
              </article>
            ))}
          </section>
        )}

        <section className="rounded-2xl border border-[#E8EAF0] bg-white p-3 shadow-[0_8px_30px_rgba(16,24,40,.035)]">
          <div className="flex flex-col gap-3 lg:flex-row">
            <label className="relative flex-1">
              <Search className="absolute top-1/2 right-4 -translate-y-1/2 text-[#98A2B3]" size={17} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="جست‌وجو در عنوان، نویسنده، راوی یا ژانر..."
                className="h-12 w-full rounded-xl border border-transparent bg-[#F7F8FA] pr-11 pl-4 text-sm outline-none transition focus:border-[#3949AB]/30 focus:bg-white focus:ring-4 focus:ring-[#3949AB]/8"
              />
            </label>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <SelectInput
                value={genreFilter}
                onChange={(event) => setGenreFilter(event.target.value)}
                containerClassName="min-w-36"
                className="text-xs"
              >
                <option value="all">همه ژانرها</option>
                {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
              </SelectInput>
              <SelectInput
                value={stageFilter}
                onChange={(event) => setStageFilter(event.target.value)}
                containerClassName="min-w-32"
                className="text-xs"
              >
                <option value="all">همه مراحل</option>
                <option value="1">مرحله اول</option>
                <option value="2">مرحله دوم</option>
              </SelectInput>
            </div>
          </div>
          {!loading && (
            <div className="mt-3 flex items-center justify-between border-t border-[#F0F1F5] px-1 pt-3">
              <p className="text-[10px] font-bold text-[#98A2B3]">{filteredSamples.length} نتیجه نمایش داده می‌شود</p>
              {(query || stageFilter !== 'all' || genreFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setStageFilter('all');
                    setGenreFilter('all');
                  }}
                  className="text-[10px] font-bold text-[#3949AB]"
                >
                  پاک کردن فیلترها
                </button>
              )}
            </div>
          )}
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
          <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredSamples.map((sample, index) => {
              const gradients = [
                'from-[#3949AB] to-[#7776E7]',
                'from-[#E15B72] to-[#F49A62]',
                'from-[#199A83] to-[#67C4A5]',
                'from-[#2575B9] to-[#62A9E2]',
              ];
              return (
                <article
                  key={sample.id}
                  className="group overflow-hidden rounded-[1.75rem] border border-[#E7E9EF] bg-white shadow-[0_8px_30px_rgba(31,41,55,.04)] transition duration-300 hover:-translate-y-1 hover:border-[#D5D9E5] hover:shadow-[0_22px_50px_rgba(31,41,55,.1)]"
                >
                  <div className={`relative h-32 overflow-hidden bg-linear-to-l ${gradients[index % gradients.length]}`}>
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(255,255,255,.38),transparent_42%)]" />
                    <div className="absolute inset-x-5 bottom-0 h-16 opacity-25">
                      <WaveBars
                        bars={WAVEFORM.slice(0, 36)}
                        progress={1}
                        align="end"
                        activeClassName="bg-white"
                        idleClassName="bg-white"
                      />
                    </div>
                    <span className="absolute top-4 right-4 text-4xl font-black tracking-tighter text-white/15">
                      {(index + 1).toString().padStart(2, '0')}
                    </span>
                    <span className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/15 text-white backdrop-blur">
                      <AudioLines size={21} />
                    </span>
                    <span className="absolute top-4 left-4 rounded-full border border-white/10 bg-black/15 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur">
                      {sampleStageLabel(sample.stage ?? 1)}
                    </span>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-[15px] font-black text-[#101828]">{sample.title}</h3>
                        <p className="mt-1.5 truncate text-[11px] font-medium text-[#98A2B3]">
                          {[sample.author, sample.narrator].filter(Boolean).join(' · ') || 'بدون اطلاعات تکمیلی'}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-xl bg-[#F2F4F7] px-2.5 py-1.5 text-[10px] font-bold text-[#475467]">
                        {sample.genre.name}
                      </span>
                    </div>

                    <div className="mt-4">
                      <AudioPreview src={sample.audioUrl} />
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#F0F1F5] pt-4">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8F9FC] px-2.5 py-1.5 text-[10px] font-bold text-[#667085]">
                        <MessageSquareText size={14} />
                        {sample._count.evaluations} بازخورد
                      </span>
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/admin/samples/${sample.id}`}
                          className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-[#3949AB] transition hover:bg-[#EEF0FF]"
                        >
                          جزئیات
                          <ChevronLeft size={13} />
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
                          onClick={() => setPendingDelete(sample)}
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

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="حذف نمونه صوتی"
        description={
          pendingDelete
            ? pendingDelete._count.evaluations > 0
              ? `نمونه «${pendingDelete.title}» و ${pendingDelete._count.evaluations} نظر مرتبط با آن حذف می‌شود. این عمل قابل بازگشت نیست.`
              : `نمونه «${pendingDelete.title}» از پایگاه داده حذف شود؟ این عمل قابل بازگشت نیست.`
            : ''
        }
        confirmLabel="حذف نمونه"
        loading={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onConfirm={() => void confirmDeleteSample()}
        onCancel={() => {
          if (!busyId) setPendingDelete(null);
        }}
      />
    </AdminShell>
  );
}