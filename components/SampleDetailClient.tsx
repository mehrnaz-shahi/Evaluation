'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  CalendarDays,
  Headphones,
  Loader2,
  MessageSquareText,
  Pencil,
  Star,
  Trash2,
  UserRound,
} from 'lucide-react';
import AdminShell from '@/components/AdminShell';
import ConfirmModal from '@/components/ConfirmModal';
import SampleModal, { type EditableSample, type SampleGenre } from '@/components/SampleModal';
import { toastError, toastSuccess } from '@/components/ToastHost';
import { sampleStageLabel } from '@/lib/sample-stage';

type SampleDetail = {
  id: string;
  title: string;
  description: string | null;
  author: string | null;
  translator: string | null;
  narrator: string | null;
  audioUrl: string;
  stage?: number;
  createdAt: string;
  updatedAt?: string;
  genre: { id: string; name: string };
  _count: { evaluations: number };
  evaluations?: {
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
    participant: { username: string; name: string; publicId: string };
  }[];
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
    numberingSystem: 'latn',
  }).format(new Date(value));
}

export default function SampleDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [sample, setSample] = useState<SampleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [genres, setGenres] = useState<SampleGenre[]>([]);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [res, genresRes] = await Promise.all([
          fetch(`/api/admin/samples/${id}`),
          fetch('/api/admin/genres'),
        ]);
        if (res.status === 401 || genresRes.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (res.status === 404) throw new Error('نمونه صوتی پیدا نشد.');
        if (!res.ok || !genresRes.ok) throw new Error('خطا در دریافت جزئیات نمونه.');
        const data = await res.json();
        const genreData = await genresRes.json();
        setSample(data.sample);
        setGenres(genreData.genres || []);
      } catch (e) {
        setLoadFailed(true);
        toastError(e instanceof Error ? e.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  async function confirmDeleteSample() {
    if (!sample) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/samples/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حذف نمونه انجام نشد.');
      setConfirmOpen(false);
      toastSuccess('نمونه صوتی حذف شد.');
      router.push('/admin/samples');
      router.refresh();
    } catch (e) {
      toastError(e instanceof Error ? e.message : 'حذف نمونه انجام نشد.');
      setDeleting(false);
    }
  }

  const evaluations = sample?.evaluations ?? [];
  const averageRating = evaluations.length
    ? evaluations.reduce((sum, item) => sum + item.rating, 0) / evaluations.length
    : 0;

  return (
    <AdminShell active="samples" title={sample?.title || 'جزئیات نمونه صوتی'}>
      <Link
        href="/admin/samples"
        className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-xs font-bold text-[#667085] transition hover:bg-white hover:text-[#3949AB]"
      >
        <ArrowRight size={15} />
        بازگشت به کتابخانه
      </Link>

      {loading ? (
        <div className="mt-5 grid min-h-72 place-items-center rounded-3xl border border-[#E8EAF0] bg-white">
          <div className="text-center text-[#667085]">
            <Loader2 className="mx-auto animate-spin text-[#3949AB]" size={28} />
            <p className="mt-3 text-sm font-bold">در حال بارگذاری نمونه...</p>
          </div>
        </div>
      ) : loadFailed && !sample ? (
        <div className="mt-5 rounded-3xl border border-dashed border-[#D9DDE7] bg-white p-14 text-center text-sm font-bold text-[#667085]">
          امکان نمایش این نمونه وجود ندارد.
        </div>
      ) : sample ? (
        <div className="mt-4 space-y-5">
          <section className="relative overflow-hidden rounded-3xl bg-linear-to-l from-[#1D2458] via-[#3949AB] to-[#6977DB] p-5 text-white shadow-[0_24px_60px_rgba(57,73,171,.2)] sm:p-8">
            <div className="absolute -top-20 -left-12 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -right-20 -bottom-28 h-60 w-60 rounded-full bg-indigo-300/15 blur-3xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur">
                  <AudioLines size={25} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold text-white/75">
                      {sample.genre.name}
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold text-white/75">
                      {sampleStageLabel(sample.stage ?? 1)}
                    </span>
                  </div>
                  <h2 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">{sample.title}</h2>
                  <p className="mt-2 text-xs font-medium text-white/55">
                    {[sample.author && `نویسنده: ${sample.author}`, sample.narrator && `راوی: ${sample.narrator}`]
                      .filter(Boolean)
                      .join(' · ') || 'بدون اطلاعات تکمیلی'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  <Pencil size={14} />
                  ویرایش
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-red-200/20 bg-red-500/75 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-500 disabled:opacity-40"
                >
                  {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  {deleting ? 'در حال حذف...' : 'حذف'}
                </button>
              </div>
            </div>
            <div className="relative mt-7 rounded-2xl border border-white/15 bg-black/10 p-3 backdrop-blur">
              <audio key={sample.audioUrl} controls className="h-10 w-full" src={sample.audioUrl} />
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: 'بازخوردها', value: sample._count.evaluations, icon: MessageSquareText, color: 'bg-indigo-50 text-indigo-600' },
              { label: 'میانگین امتیاز', value: averageRating ? averageRating.toFixed(1) : '—', icon: Star, color: 'bg-amber-50 text-amber-600' },
              { label: 'ژانر', value: sample.genre.name, icon: BookOpen, color: 'bg-emerald-50 text-emerald-600' },
              { label: 'مرحله', value: sample.stage === 2 ? 'دوم' : 'اول', icon: Headphones, color: 'bg-rose-50 text-rose-600' },
            ].map(({ label, value, icon: Icon, color }) => (
              <article key={label} className="rounded-2xl border border-[#E8EAF0] bg-white p-4 shadow-[0_8px_26px_rgba(16,24,40,.035)]">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-[#98A2B3]">{label}</p>
                    <p className="mt-2 truncate text-lg font-black text-[#101828]">{value}</p>
                  </div>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${color}`}>
                    <Icon size={17} />
                  </span>
                </div>
              </article>
            ))}
          </section>

          <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
            <section className="rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,.04)] sm:p-6">
              <h3 className="flex items-center gap-2 text-sm font-black text-[#111827]">
                <BookOpen size={17} className="text-[#3949AB]" />
                اطلاعات نمونه
              </h3>
              <div className="mt-5 space-y-4">
                {[
                  { label: 'نویسنده', value: sample.author, icon: UserRound },
                  { label: 'مترجم', value: sample.translator, icon: UserRound },
                  { label: 'راوی', value: sample.narrator, icon: Headphones },
                  { label: 'تاریخ ایجاد', value: formatDate(sample.createdAt), icon: CalendarDays },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="flex items-center gap-3 rounded-2xl bg-[#F8F9FC] p-3.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-[#667085] shadow-sm">
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-[#98A2B3]">{label}</p>
                      <p className="mt-1 truncate text-xs font-extrabold text-[#344054]">{value || 'ثبت نشده'}</p>
                    </div>
                  </div>
                ))}
              </div>
              {sample.description && (
                <div className="mt-5 border-t border-[#EEF0F4] pt-5">
                  <p className="text-[10px] font-bold text-[#98A2B3]">توضیحات</p>
                  <p className="mt-2 text-sm leading-7 text-[#475467]">{sample.description}</p>
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,.04)] sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-black text-[#111827]">بازخورد شنوندگان</h3>
                  <p className="mt-1 text-xs text-[#98A2B3]">آخرین نظرهای ثبت‌شده برای این نمونه</p>
                </div>
                <span className="rounded-full bg-[#EEF0FF] px-3 py-1.5 text-[10px] font-bold text-[#3949AB]">
                  {evaluations.length} نظر
                </span>
              </div>
              {evaluations.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-[#D9DDE7] bg-[#FAFBFC] p-10 text-center">
                  <MessageSquareText className="mx-auto text-[#B8BEC9]" size={27} />
                  <p className="mt-3 text-sm font-bold text-[#98A2B3]">هنوز نظری ثبت نشده است.</p>
                </div>
              ) : (
                <ul className="mt-5 max-h-150 space-y-3 overflow-y-auto pl-1">
                  {evaluations.map((item) => (
                    <li key={item.id} className="rounded-2xl border border-[#EEF0F4] p-4 transition hover:border-[#D9DDE7] hover:bg-[#FAFBFF]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#EEF0FF] text-xs font-black text-[#3949AB]">
                            {(item.participant.username || item.participant.name || '؟').charAt(0)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-black text-[#111827]">
                              {item.participant.username || item.participant.name || item.participant.publicId}
                            </p>
                            <p className="mt-1 text-[10px] text-[#98A2B3]">{formatDate(item.createdAt)}</p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-black text-amber-600">
                          <Star size={12} fill="currentColor" />
                          {item.rating}
                        </span>
                      </div>
                      {item.comment && <p className="mt-3 text-sm leading-7 text-[#475467]">{item.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : null}

      {sample && (
        <SampleModal
          open={editOpen}
          sample={sample}
          genres={genres}
          onClose={() => setEditOpen(false)}
          onSaved={(saved: EditableSample) => {
            setSample((current) => current ? { ...current, ...saved } : current);
          }}
        />
      )}

      <ConfirmModal
        open={confirmOpen}
        title="حذف نمونه صوتی"
        description={
          sample
            ? sample._count.evaluations > 0
              ? `نمونه «${sample.title}» و ${sample._count.evaluations} نظر مرتبط با آن حذف می‌شود. این عمل قابل بازگشت نیست.`
              : `نمونه «${sample.title}» از پایگاه داده حذف شود؟ این عمل قابل بازگشت نیست.`
            : ''
        }
        confirmLabel="حذف نمونه"
        loading={deleting}
        onConfirm={() => void confirmDeleteSample()}
        onCancel={() => {
          if (!deleting) setConfirmOpen(false);
        }}
      />
    </AdminShell>
  );
}
