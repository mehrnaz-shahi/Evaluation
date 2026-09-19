'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/AdminShell';
import ConfirmModal from '@/components/ConfirmModal';
import { toastError, toastSuccess } from '@/components/ToastHost';

type GenreDetail = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  samples: {
    id: string;
    title: string;
    author: string | null;
    narrator: string | null;
    isActive: boolean;
    _count: { evaluations: number };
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

export default function GenreDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [genre, setGenre] = useState<GenreDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/admin/genres/${id}`);
        if (res.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (res.status === 404) throw new Error('ژانر پیدا نشد.');
        if (!res.ok) throw new Error('خطا در دریافت جزئیات ژانر.');
        const data = await res.json();
        setGenre(data.genre);
      } catch (e) {
        setLoadFailed(true);
        toastError(e instanceof Error ? e.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  useEffect(() => {
    if (!editOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) closeEdit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editOpen, submitting]);

  function openEdit() {
    if (!genre) return;
    setName(genre.name);
    setEditOpen(true);
  }

  function closeEdit() {
    if (submitting) return;
    setEditOpen(false);
  }

  async function submitEdit(event: FormEvent) {
    event.preventDefault();
    if (!genre) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/genres/${genre.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ویرایش ژانر انجام نشد.');
      setGenre((prev) => (prev ? { ...prev, ...data.genre } : prev));
      setEditOpen(false);
      toastSuccess('تغییرات ژانر ذخیره شد.');
      router.refresh();
    } catch (e) {
      toastError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
    }
  }

  function requestDeleteGenre() {
    if (!genre) return;
    if (genre.samples.length > 0) {
      toastError('ابتدا نمونه‌های این ژانر را حذف کنید.');
      return;
    }
    setConfirmOpen(true);
  }

  async function confirmDeleteGenre() {
    if (!genre) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/genres/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حذف ژانر انجام نشد.');
      setConfirmOpen(false);
      toastSuccess('ژانر حذف شد.');
      router.push('/admin/genres');
      router.refresh();
    } catch (e) {
      toastError(e instanceof Error ? e.message : 'حذف ژانر انجام نشد.');
      setDeleting(false);
    }
  }

  return (
    <AdminShell active="genres" title={genre?.name || 'جزئیات ژانر'}>
      <Link href="/admin/genres" className="text-xs font-bold text-[#3949AB] hover:text-[#303F9F]">
        ← بازگشت به فهرست ژانرها
      </Link>

      {loading ? (
        <p className="mt-6 text-sm text-[#6B7280]">در حال بارگذاری...</p>
      ) : loadFailed && !genre ? (
        <p className="mt-6 text-sm text-[#6B7280]">امکان نمایش این ژانر وجود ندارد.</p>
      ) : genre ? (
        <div className="mt-5 space-y-5">
          <section className="relative overflow-hidden rounded-3xl bg-linear-to-l from-[#20275F] via-[#3949AB] to-[#6574D8] p-6 text-white shadow-[0_20px_50px_rgba(57,73,171,.18)] md:p-8">
            <span className="absolute -top-16 -left-10 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10 text-xl font-black backdrop-blur">
                  {genre.name.charAt(0)}
                </span>
                <div>
                  <p className="text-[10px] font-bold tracking-[.18em] text-white/50">GENRE DETAILS</p>
                  <h2 className="mt-2 text-3xl font-black">{genre.name}</h2>
                  <p className="mt-2 text-sm text-white/65">{genre.samples.length} نمونه صوتی</p>
                  <p className="mt-2 text-[11px] text-white/45">
                    ایجاد {formatDate(genre.createdAt)} · به‌روزرسانی {formatDate(genre.updatedAt)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={openEdit}
                  className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
                >
                  ویرایش
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={requestDeleteGenre}
                  className="rounded-xl border border-red-200/30 bg-red-500/80 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-40"
                >
                  {deleting ? 'در حال حذف...' : 'حذف'}
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-[#E7E9EF] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,.04)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">نمونه‌های این ژانر</h3>
                <p className="mt-1 text-xs text-[#98A2B3]">فایل‌های صوتی دسته‌بندی‌شده در {genre.name}</p>
              </div>
              <span className="rounded-full bg-[#EEF0FF] px-3 py-1 text-[10px] font-bold text-[#3949AB]">{genre.samples.length} نمونه</span>
            </div>
            {genre.samples.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-[#DDE1E8] bg-[#FAFBFC] p-10 text-center text-sm text-[#98A2B3]">
                نمونه‌ای در این ژانر ثبت نشده است.
              </div>
            ) : (
              <ul className="mt-5 grid gap-3 md:grid-cols-2">
                {genre.samples.map((sample) => (
                  <li key={sample.id} className="group rounded-2xl border border-[#EEF0F4] p-4 transition hover:border-[#C9CCDC] hover:bg-[#FAFBFF]">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/admin/samples/${sample.id}`} className="font-bold text-[#111827] group-hover:text-[#3949AB]">
                        {sample.title}
                      </Link>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${sample.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    </div>
                    <p className="mt-1 text-xs text-[#667085]">
                      {sample.author ? `نویسنده: ${sample.author}` : 'بدون نویسنده'}
                      {sample.narrator ? ` · راوی: ${sample.narrator}` : ''}
                    </p>
                    <span className="mt-3 inline-flex rounded-lg bg-[#F5F6F8] px-2.5 py-1 text-[10px] font-bold text-[#667085]">
                      {sample._count.evaluations} نظر
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {editOpen && genre && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#101322]/55 p-4 backdrop-blur-sm"
          onClick={closeEdit}
        >
          <form
            onSubmit={submitEdit}
            onClick={(event) => event.stopPropagation()}
            className="my-6 w-full max-w-md rounded-3xl border border-white/60 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold tracking-[.18em] text-[#98A2B3]">GENRE</p>
                <h2 className="mt-1 text-xl font-extrabold text-[#111827]">ویرایش ژانر</h2>
              </div>
              <button
                type="button"
                onClick={closeEdit}
                disabled={submitting}
                className="grid h-9 w-9 place-items-center rounded-full bg-[#F3F4F7] text-[#667085] disabled:opacity-40"
              >
                ×
              </button>
            </div>

            <label htmlFor="genre-detail-name" className="mt-5 block text-xs font-bold text-[#344054]">
              نام ژانر
              <input
                id="genre-detail-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                autoFocus
                minLength={2}
                maxLength={80}
                className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
              />
            </label>

            <div className="mt-6 flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#303F9F] disabled:opacity-40"
              >
                {submitting ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
              </button>
              <button
                type="button"
                onClick={closeEdit}
                disabled={submitting}
                className="rounded-xl border border-[#DDE1E8] px-5 py-3 text-sm font-bold text-[#667085] disabled:opacity-40"
              >
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        title="حذف ژانر"
        description={
          genre
            ? `ژانر «${genre.name}» حذف شود؟ این عمل قابل بازگشت نیست.`
            : ''
        }
        confirmLabel="حذف ژانر"
        loading={deleting}
        onConfirm={() => void confirmDeleteGenre()}
        onCancel={() => {
          if (!deleting) setConfirmOpen(false);
        }}
      />
    </AdminShell>
  );
}
