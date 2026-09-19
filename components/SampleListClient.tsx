'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/AdminShell';
import { sampleStageLabel } from '@/lib/sample-stage';

type Sample = {
  id: string;
  title: string;
  author: string | null;
  narrator: string | null;
  stage?: number;
  genre: { id: string; name: string };
  _count: { evaluations: number };
};

export default function SampleListClient() {
  const router = useRouter();
  const [samples, setSamples] = useState<Sample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/samples');
        if (res.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!res.ok) {
          throw new Error('خطا در دریافت نمونه‌های صوتی.');
        }
        const data = await res.json();
        setSamples(data.samples || []);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  async function deleteSample(sample: Sample) {
    const confirmed = window.confirm(
      sample._count.evaluations > 0
        ? `نمونه «${sample.title}» و ${sample._count.evaluations} نظر مرتبط با آن حذف می‌شود. ادامه می‌دهید؟`
        : `نمونه «${sample.title}» از پایگاه داده حذف شود؟`,
    );
    if (!confirmed) return;

    setBusyId(sample.id);
    setError('');
    try {
      const res = await fetch(`/api/admin/samples/${sample.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'حذف نمونه انجام نشد.');
      }
      setSamples((prev) => prev.filter((item) => item.id !== sample.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حذف نمونه انجام نشد.');
    } finally {
      setBusyId('');
    }
  }

  const totalEvaluations = samples.reduce(
    (total, sample) => total + sample._count.evaluations,
    0,
  );
  const genresCount = new Set(samples.map((sample) => sample.genre.id)).size;

  return (
    <AdminShell active="samples" title="مدیریت نمونه‌های صوتی">
      <div dir="rtl" className="space-y-5 sm:space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl border border-[#E8EAF0] bg-white px-4 py-5 shadow-[0_4px_24px_rgba(16,24,40,0.04)] sm:rounded-[28px] sm:px-6 sm:py-7 lg:px-8">
          <div className="absolute -left-16 -top-20 h-48 w-48 rounded-full bg-[#EEF0FF] blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3949AB] sm:h-9 sm:w-9">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 2v20M8 5v14M16 7v10M4 9v6M20 10v4" />
                  </svg>
                </span>
                <span className="text-xs font-bold text-[#667085]">
                  مدیریت محتوا
                </span>
              </div>
              <h1 className="text-xl font-black tracking-tight text-[#101828] sm:text-2xl lg:text-3xl">
                نمونه‌های صوتی
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-[#667085] sm:mt-2">
                نمونه‌های صوتی، اطلاعات گوینده و بازخوردهای ثبت‌شده را مدیریت کنید.
              </p>
            </div>
            <Link
              href="/admin/samples/new"
              className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#3949AB] px-5 text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(57,73,171,0.18)] transition-all hover:-translate-y-0.5 hover:bg-[#303F9F] hover:shadow-[0_12px_24px_rgba(57,73,171,0.24)] sm:h-12 sm:w-auto"
            >
              <span className="text-lg leading-none transition-transform group-hover:rotate-90">
                +
              </span>
              افزودن نمونه صوتی
            </Link>
          </div>
        </div>

        {/* Stats */}
        {!loading && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <div className="rounded-2xl border border-[#E8EAF0] bg-white p-4 shadow-[0_2px_12px_rgba(16,24,40,0.03)] sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#98A2B3]">کل نمونه‌ها</p>
                  <p className="mt-1.5 text-xl font-black text-[#101828] sm:mt-2 sm:text-2xl">
                    {samples.length}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EEF0FF] text-[#3949AB] sm:h-11 sm:w-11">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 2v20M8 5v14M16 7v10M4 9v6M20 10v4" />
                  </svg>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-[#E8EAF0] bg-white p-4 shadow-[0_2px_12px_rgba(16,24,40,0.03)] sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#98A2B3]">
                    مجموع بازخوردها
                  </p>
                  <p className="mt-1.5 text-xl font-black text-[#101828] sm:mt-2 sm:text-2xl">
                    {totalEvaluations}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ECFDF3] text-[#039855] sm:h-11 sm:w-11">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M21 11.5a8.38 8.38 0 0 1-9 8.3 8.5 8.5 0 0 1-4-.9L3 20l1.1-4.2a8.4 8.4 0 0 1-.9-4A8.5 8.5 0 0 1 11.5 3a8.38 8.38 0 0 1 9.5 8.5Z" />
                  </svg>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-[#E8EAF0] bg-white p-4 shadow-[0_2px_12px_rgba(16,24,40,0.03)] sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#98A2B3]">ژانرهای فعال</p>
                  <p className="mt-1.5 text-xl font-black text-[#101828] sm:mt-2 sm:text-2xl">
                    {genresCount}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF7ED] text-[#EA580C] sm:h-11 sm:w-11">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-red-500 shadow-sm">
              !
            </span>
            <span className="pt-1.5">{error}</span>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="overflow-hidden rounded-2xl border border-[#E8EAF0] bg-white sm:rounded-[24px]">
            <div className="space-y-0">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-4 border-b border-[#F0F1F5] px-4 py-4 last:border-0 sm:gap-5 sm:px-5 sm:py-5"
                >
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-[#F2F4F7] sm:h-11 sm:w-11" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 max-w-[180px] animate-pulse rounded bg-[#F2F4F7] sm:w-1/3" />
                    <div className="h-3 w-1/3 max-w-[100px] animate-pulse rounded bg-[#F2F4F7] sm:w-1/5" />
                  </div>
                  <div className="hidden h-8 w-20 animate-pulse rounded-lg bg-[#F2F4F7] sm:block" />
                </div>
              ))}
            </div>
          </div>
        ) : samples.length === 0 ? (
          /* Empty */
          <div className="rounded-2xl border border-dashed border-[#D9DDE7] bg-white px-4 py-14 text-center shadow-[0_2px_12px_rgba(16,24,40,0.02)] sm:rounded-[28px] sm:px-6 sm:py-20">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-[#F5F6FA] text-[#667085] sm:h-16 sm:w-16">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d="M12 2v20M8 5v14M16 7v10M4 9v6M20 10v4" />
              </svg>
            </div>
            <h3 className="mt-4 text-base font-black text-[#101828] sm:mt-5">
              هنوز نمونه‌ای ثبت نشده است
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#667085]">
              اولین نمونه صوتی خود را اضافه کنید تا در این بخش نمایش داده شود.
            </p>
            <Link
              href="/admin/samples/new"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#3949AB] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#303F9F] sm:mt-6"
            >
              <span className="text-lg">+</span>
              افزودن اولین نمونه
            </Link>
          </div>
        ) : (
          /* List / Table */
          <div className="overflow-hidden rounded-2xl border border-[#E8EAF0] bg-white shadow-[0_4px_20px_rgba(16,24,40,0.04)] sm:rounded-[24px]">
            {/* Header */}
            <div className="flex flex-col gap-1 border-b border-[#EEF0F4] bg-[#FCFCFD] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
              <div>
                <h2 className="text-sm font-black text-[#101828]">
                  فهرست نمونه‌های صوتی
                </h2>
                <p className="mt-0.5 text-xs text-[#98A2B3] sm:mt-1">
                  {samples.length} نمونه در سیستم ثبت شده است
                </p>
              </div>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-[#F0F1F5] md:hidden">
              {samples.map((sample) => (
                <div
                  key={sample.id}
                  className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-[#FAFBFF]"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EEF0FF] to-[#E4E7FF] text-[#3949AB]">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M12 2v20M8 5v14M16 7v10M4 9v6M20 10v4" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-extrabold text-[#101828]">
                        {sample.title}
                      </p>
                      {(sample.author || sample.narrator) && (
                        <p className="mt-0.5 truncate text-xs text-[#98A2B3]">
                          {[
                            sample.author && `نویسنده: ${sample.author}`,
                            sample.narrator && `راوی: ${sample.narrator}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-lg bg-[#F2F4F7] px-2.5 py-1 text-xs font-bold text-[#475467]">
                      {sample.genre.name}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold ${
                        sample.stage === 2 ? 'bg-[#FFF1EE] text-[#C2410C]' : 'bg-[#EEF0FF] text-[#3949AB]'
                      }`}
                    >
                      {sampleStageLabel(sample.stage ?? 1)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        sample._count.evaluations > 0
                          ? 'bg-[#ECFDF3] text-[#027A48]'
                          : 'bg-[#F2F4F7] text-[#667085]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          sample._count.evaluations > 0
                            ? 'bg-[#12B76A]'
                            : 'bg-[#98A2B3]'
                        }`}
                      />
                      {sample._count.evaluations} نظر
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 border-t border-[#F0F1F5] pt-3">
                    <Link
                      href={`/admin/samples/${sample.id}`}
                      className="flex-1 rounded-xl bg-[#EEF0FF] px-3 py-2 text-center text-xs font-bold text-[#3949AB] transition hover:bg-[#E0E4FF]"
                    >
                      نمایش
                    </Link>
                    <Link
                      href={`/admin/samples/${sample.id}/edit`}
                      className="flex-1 rounded-xl bg-[#F2F4F7] px-3 py-2 text-center text-xs font-bold text-[#475467] transition hover:bg-[#E8EAED]"
                    >
                      ویرایش
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === sample.id}
                      onClick={() => deleteSample(sample)}
                      className="flex-1 rounded-xl bg-[#FEF3F2] px-3 py-2 text-center text-xs font-bold text-[#D92D20] transition hover:bg-[#FEE4E2] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyId === sample.id ? (
                        <span className="inline-flex items-center justify-center gap-1.5">
                          <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#D92D20] border-t-transparent" />
                          حذف...
                        </span>
                      ) : (
                        'حذف'
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[700px] text-right text-sm">
                <thead className="border-b border-[#EEF0F4] bg-[#F9FAFB] text-[11px] font-extrabold text-[#98A2B3]">
                  <tr>
                    <th className="px-5 py-3.5 font-extrabold">نمونه صوتی</th>
                    <th className="px-5 py-3.5 font-extrabold">ژانر</th>
                    <th className="px-5 py-3.5 font-extrabold">مرحله</th>
                    <th className="px-5 py-3.5 font-extrabold">بازخورد</th>
                    <th className="px-5 py-3.5 text-left font-extrabold">
                      عملیات
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {samples.map((sample) => (
                    <tr
                      key={sample.id}
                      className="group border-b border-[#F0F1F5] transition-colors last:border-0 hover:bg-[#FAFBFF]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EEF0FF] to-[#E4E7FF] text-[#3949AB]">
                            <svg
                              width="19"
                              height="19"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path d="M12 2v20M8 5v14M16 7v10M4 9v6M20 10v4" />
                            </svg>
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-extrabold text-[#101828]">
                              {sample.title}
                            </p>
                            {(sample.author || sample.narrator) && (
                              <p className="mt-1 truncate text-xs text-[#98A2B3]">
                                {[
                                  sample.author &&
                                    `نویسنده: ${sample.author}`,
                                  sample.narrator &&
                                    `راوی: ${sample.narrator}`,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center rounded-lg bg-[#F2F4F7] px-2.5 py-1.5 text-xs font-bold text-[#475467]">
                          {sample.genre.name}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                            sample.stage === 2 ? 'bg-[#FFF1EE] text-[#C2410C]' : 'bg-[#EEF0FF] text-[#3949AB]'
                          }`}
                        >
                          {sampleStageLabel(sample.stage ?? 1)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                            sample._count.evaluations > 0
                              ? 'bg-[#ECFDF3] text-[#027A48]'
                              : 'bg-[#F2F4F7] text-[#667085]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              sample._count.evaluations > 0
                                ? 'bg-[#12B76A]'
                                : 'bg-[#98A2B3]'
                            }`}
                          />
                          {sample._count.evaluations} نظر
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/samples/${sample.id}`}
                            className="rounded-xl px-3 py-2 text-xs font-bold text-[#3949AB] transition hover:bg-[#EEF0FF]"
                          >
                            نمایش
                          </Link>
                          <Link
                            href={`/admin/samples/${sample.id}/edit`}
                            className="rounded-xl px-3 py-2 text-xs font-bold text-[#475467] transition hover:bg-[#F2F4F7]"
                          >
                            ویرایش
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === sample.id}
                            onClick={() => deleteSample(sample)}
                            className="rounded-xl px-3 py-2 text-xs font-bold text-[#D92D20] transition hover:bg-[#FEF3F2] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {busyId === sample.id ? (
                              <span className="flex items-center gap-1.5">
                                <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#D92D20] border-t-transparent" />
                                حذف...
                              </span>
                            ) : (
                              'حذف'
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}