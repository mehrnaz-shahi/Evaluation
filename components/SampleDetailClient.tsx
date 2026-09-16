'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/AdminShell';

type SampleDetail = {
  id: string;
  title: string;
  description: string | null;
  author: string | null;
  translator: string | null;
  narrator: string | null;
  audioUrl: string;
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
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/admin/samples/${id}`);
        if (res.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (res.status === 404) throw new Error('نمونه صوتی پیدا نشد.');
        if (!res.ok) throw new Error('خطا در دریافت جزئیات نمونه.');
        const data = await res.json();
        setSample(data.sample);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  async function deleteSample() {
    if (!sample) return;
    const confirmed = window.confirm(
      sample._count.evaluations > 0
        ? `نمونه «${sample.title}» و ${sample._count.evaluations} نظر مرتبط با آن حذف می‌شود. ادامه می‌دهید؟`
        : `نمونه «${sample.title}» از پایگاه داده حذف شود؟`,
    );
    if (!confirmed) return;
    setDeleting(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/samples/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حذف نمونه انجام نشد.');
      router.push('/admin/samples');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حذف نمونه انجام نشد.');
      setDeleting(false);
    }
  }

  return (
    <AdminShell active="samples" title={sample?.title || 'جزئیات نمونه صوتی'}>
      <Link href="/admin/samples" className="text-xs font-bold text-[#3949AB] hover:text-[#303F9F]">
        ← بازگشت به فهرست نمونه‌ها
      </Link>

      {loading ? (
        <p className="mt-6 text-sm text-[#6B7280]">در حال بارگذاری...</p>
      ) : error && !sample ? (
        <p className="mt-6 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>
      ) : sample ? (
        <div className="mt-5 space-y-5">
          {error && (
            <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>
          )}
          <section className="rounded-2xl border border-[#E7E9EF] bg-white p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#3949AB]">جزئیات نمونه صوتی</p>
                <h2 className="mt-2 text-2xl font-extrabold text-[#111827]">{sample.title}</h2>
                <p className="mt-2 text-sm text-[#667085]">
                  ژانر {sample.genre.name} · {sample._count.evaluations} نظر
                </p>
                {(sample.author || sample.translator || sample.narrator) && (
                  <p className="mt-2 text-xs leading-6 text-[#667085]">
                    {[
                      sample.author && `نویسنده: ${sample.author}`,
                      sample.translator && `مترجم: ${sample.translator}`,
                      sample.narrator && `راوی: ${sample.narrator}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {sample.description && (
                  <p className="mt-3 text-sm leading-7 text-[#475467]">{sample.description}</p>
                )}
                <p className="mt-3 text-xs text-[#98A2B3]">ایجاد: {formatDate(sample.createdAt)}</p>
                {sample.updatedAt && (
                  <p className="mt-1 text-xs text-[#98A2B3]">به‌روزرسانی: {formatDate(sample.updatedAt)}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/admin/samples/${sample.id}/edit`}
                  className="rounded-xl border border-[#E2E5EB] px-4 py-2.5 text-xs font-bold text-[#344054] hover:bg-[#F8F9FC]"
                >
                  ویرایش
                </Link>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={deleteSample}
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-40"
                >
                  {deleting ? 'در حال حذف...' : 'حذف'}
                </button>
              </div>
            </div>
            <div className="mt-5 rounded-xl bg-[#F8F9FC] p-3">
              <audio key={sample.audioUrl} controls className="h-10 w-full" src={sample.audioUrl} />
            </div>
          </section>

          <section className="rounded-2xl border border-[#E7E9EF] bg-white p-6">
            <h3 className="text-sm font-extrabold text-[#111827]">نظرهای این نمونه</h3>
            {!sample.evaluations || sample.evaluations.length === 0 ? (
              <p className="mt-4 text-sm text-[#98A2B3]">هنوز نظری برای این نمونه ثبت نشده است.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {sample.evaluations.map((item) => (
                  <li key={item.id} className="rounded-xl border border-[#EEF0F4] px-4 py-3">
                    <p className="font-bold text-[#111827]">
                      {item.participant.username || item.participant.name || item.participant.publicId}
                    </p>
                    <p className="mt-1 text-xs text-[#667085]">
                      امتیاز {item.rating} · {formatDate(item.createdAt)}
                    </p>
                    {item.comment && <p className="mt-2 text-sm leading-6 text-[#475467]">{item.comment}</p>}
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
