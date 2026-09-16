'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/AdminShell';

type Genre = {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
  _count?: { samples: number };
};

export default function GenreListClient() {
  const router = useRouter();
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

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
        setGenres(data.genres || []);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  async function deleteGenre(genre: Genre) {
    const sampleCount = genre._count?.samples ?? 0;
    if (sampleCount > 0) {
      setError('ابتدا نمونه‌های این ژانر را حذف کنید.');
      return;
    }
    if (!window.confirm(`ژانر «${genre.name}» حذف شود؟`)) return;
    setBusyId(genre.id);
    setError('');
    try {
      const res = await fetch(`/api/admin/genres/${genre.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حذف ژانر انجام نشد.');
      setGenres((prev) => prev.filter((item) => item.id !== genre.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حذف ژانر انجام نشد.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <AdminShell active="genres" title="مدیریت ژانرها">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#667085]">{genres.length} ژانر تعریف شده است.</p>
        <Link
          href="/admin/genres/new"
          className="inline-flex items-center justify-center rounded-xl bg-[#3949AB] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#303F9F]"
        >
          افزودن ژانر
        </Link>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-[#6B7280]">در حال بارگذاری ژانرها...</p>
      ) : genres.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
          <p className="text-sm font-bold text-[#667085]">هنوز ژانری تعریف نشده است.</p>
          <Link href="/admin/genres/new" className="mt-4 inline-flex text-sm font-bold text-[#3949AB]">
            اولین ژانر را بسازید
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E7E9EF] bg-white">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-[#EEF0F4] bg-[#F8F9FC] text-xs font-bold text-[#667085]">
              <tr>
                <th className="px-5 py-3 font-bold">ژانر</th>
                <th className="px-5 py-3 font-bold">نمونه‌ها</th>
                <th className="px-5 py-3 font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {genres.map((genre) => (
                <tr key={genre.id} className="border-b border-[#F0F1F5] last:border-b-0">
                  <td className="px-5 py-4 font-extrabold text-[#111827]">{genre.name}</td>
                  <td className="px-5 py-4 text-[#667085]">{genre._count?.samples ?? 0} نمونه</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/genres/${genre.id}`}
                        className="rounded-xl bg-[#3949AB] px-3 py-2 text-xs font-bold text-white hover:bg-[#303F9F]"
                      >
                        نمایش
                      </Link>
                      <Link
                        href={`/admin/genres/${genre.id}/edit`}
                        className="rounded-xl border border-[#E2E5EB] px-3 py-2 text-xs font-bold text-[#344054] hover:bg-[#F8F9FC]"
                      >
                        ویرایش
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === genre.id}
                        onClick={() => deleteGenre(genre)}
                        className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-40"
                      >
                        {busyId === genre.id ? '...' : 'حذف'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
