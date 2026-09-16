'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/AdminShell';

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
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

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
        setError(e instanceof Error ? e.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  async function deleteGenre() {
    if (!genre) return;
    if (genre.samples.length > 0) {
      setError('ابتدا نمونه‌های این ژانر را حذف کنید.');
      return;
    }
    if (!window.confirm(`ژانر «${genre.name}» حذف شود؟`)) return;
    setDeleting(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/genres/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حذف ژانر انجام نشد.');
      router.push('/admin/genres');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حذف ژانر انجام نشد.');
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
      ) : error && !genre ? (
        <p className="mt-6 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>
      ) : genre ? (
        <div className="mt-5 space-y-5">
          {error && (
            <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>
          )}
          <section className="rounded-2xl border border-[#E7E9EF] bg-white p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#3949AB]">جزئیات ژانر</p>
                <h2 className="mt-2 text-2xl font-extrabold text-[#111827]">{genre.name}</h2>
                <p className="mt-2 text-sm text-[#667085]">{genre.samples.length} نمونه صوتی</p>
                <p className="mt-1 text-xs text-[#98A2B3]">ایجاد: {formatDate(genre.createdAt)}</p>
                <p className="mt-1 text-xs text-[#98A2B3]">به‌روزرسانی: {formatDate(genre.updatedAt)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/admin/genres/${genre.id}/edit`}
                  className="rounded-xl border border-[#E2E5EB] px-4 py-2.5 text-xs font-bold text-[#344054] hover:bg-[#F8F9FC]"
                >
                  ویرایش
                </Link>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={deleteGenre}
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-40"
                >
                  {deleting ? 'در حال حذف...' : 'حذف'}
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E7E9EF] bg-white p-6">
            <h3 className="text-sm font-extrabold text-[#111827]">نمونه‌های این ژانر</h3>
            {genre.samples.length === 0 ? (
              <p className="mt-4 text-sm text-[#98A2B3]">نمونه‌ای در این ژانر ثبت نشده است.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {genre.samples.map((sample) => (
                  <li key={sample.id} className="rounded-xl border border-[#EEF0F4] px-4 py-3">
                    <Link href={`/admin/samples/${sample.id}`} className="font-bold text-[#111827] hover:text-[#3949AB]">
                      {sample.title}
                    </Link>
                    <p className="mt-1 text-xs text-[#667085]">
                      {sample.author ? `نویسنده: ${sample.author}` : 'بدون نویسنده'}
                      {sample.narrator ? ` · راوی: ${sample.narrator}` : ''}
                      {' · '}
                      {sample._count.evaluations} نظر
                      {!sample.isActive ? ' · غیرفعال' : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </AdminShell>
  );
}
