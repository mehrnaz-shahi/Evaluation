'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { genderLabel } from '@/lib/profile';

type EvaluationRow = {
  id: string;
  rating: number;
  comment: string;
  voiceUrl?: string | null;
  createdAt: string;
  participant: { publicId: string; name: string; username?: string; contactType?: string | null; contactValue?: string | null };
  sample: { id: string; title: string; audioUrl: string; genre: { name: string } };
};

type SampleRow = {
  id: string;
  title: string;
  description: string | null;
  author: string | null;
  translator: string | null;
  narrator: string | null;
  audioUrl: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  genre: { id: string; name: string };
  _count: { evaluations: number };
};

type ParticipantRow = {
  id: string;
  publicId: string;
  name: string;
  username: string;
  contactType: string | null;
  contactValue: string | null;
  age?: number | null;
  audiobooksListened?: number | null;
  favoriteGenre?: string | null;
  gender?: string | null;
  createdAt: string;
  _count: { evaluations: number };
};

const ratingLabels = ['', 'خیلی ضعیف', 'ضعیف', 'متوسط', 'خوب', 'عالی'];

const contactLabels: Record<string, string> = {
  phone: 'تلفن',
  email: 'ایمیل',
  telegram: 'تلگرام',
  // whatsapp: 'واتساپ',
  other: 'سایر',
};

function commentExportText(item: EvaluationRow) {
  const parts = [item.comment.trim()];
  if (item.voiceUrl) parts.push(item.voiceUrl);
  return parts.filter(Boolean).join('\n') || 'نظر صوتی';
}

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsv(value: string) {
  const text = value.replace(/\r\n/g, '\n');
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function exportResults(header: string[], data: string[][], filename: string, format: 'csv' | 'xls') {
  if (format === 'csv') {
    const csv = ['\uFEFF' + header.map(escapeCsv).join(','), ...data.map((line) => line.map(escapeCsv).join(','))].join('\n');
    downloadBlob(csv, `${filename}.csv`, 'text/csv;charset=utf-8');
    return;
  }

  const xmlRows = [header, ...data]
    .map((line) => `<Row>${line.map((cell) => `<Cell><Data ss:Type="String">${escapeXml(cell)}</Data></Cell>`).join('')}</Row>`)
    .join('');
  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="نتایج"><Table>${xmlRows}</Table></Worksheet>
</Workbook>`;
  downloadBlob(workbook, `${filename}.xls`, 'application/vnd.ms-excel');
}

function exportUserResults(rows: EvaluationRow[], username: string, format: 'csv' | 'xls') {
  const safeName = (username || 'user').replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 40) || 'user';
  exportResults(
    ['عنوان نمونه', 'نظر', 'امتیاز'],
    rows.map((item) => [item.sample.title, commentExportText(item), String(item.rating)]),
    `${safeName}-evaluations`,
    format,
  );
}

function exportAllResults(rows: EvaluationRow[], format: 'csv' | 'xls') {
  exportResults(
    ['نام کاربری', 'راه ارتباطی', 'عنوان نمونه', 'نظر', 'امتیاز'],
    rows.map((item) => [
      item.participant.username || item.participant.name || item.participant.publicId,
      item.participant.contactValue
        ? `${contactLabels[item.participant.contactType || ''] || 'سایر'} · ${item.participant.contactValue}`
        : '',
      item.sample.title,
      commentExportText(item),
      String(item.rating),
    ]),
    'all-evaluations',
    format,
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
    numberingSystem: 'latn',
  }).format(new Date(value));
}

export default function AdminClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const [tab, setTab] = useState<'submissions' | 'users'>(
    requestedTab === 'users' ? 'users' : 'submissions',
  );
  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [stats, setStats] = useState({ totalEvaluations: 0, uniqueParticipants: 0, averageRating: 0 });
  const [samples, setSamples] = useState<SampleRow[]>([]);
  const [sampleFilter, setSampleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [participants, setParticipants] = useState<ParticipantRow[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [evaluationsRes, samplesRes, participantsRes] = await Promise.all([
          fetch('/api/admin/evaluations'),
          fetch('/api/admin/samples'),
          fetch('/api/admin/participants'),
        ]);
        if (evaluationsRes.status === 401 || samplesRes.status === 401 || participantsRes.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!evaluationsRes.ok || !samplesRes.ok || !participantsRes.ok) throw new Error('خطا در دریافت اطلاعات پنل.');
        const evaluationData = await evaluationsRes.json();
        const sampleData = await samplesRes.json();
        const participantData = await participantsRes.json();
        setEvaluations(evaluationData.evaluations);
        setStats(evaluationData.stats);
        setSamples(sampleData.samples);
        setParticipants(participantData.participants);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  useEffect(() => {
    if (requestedTab === 'samples') {
      router.replace('/admin/samples');
      return;
    }
    if (requestedTab === 'narrators') {
      router.replace('/admin/narrators');
      return;
    }
    if (requestedTab === 'genres') {
      router.replace('/admin/genres');
      return;
    }
    if (requestedTab === 'users') setTab('users');
  }, [requestedTab, router]);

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

  const selectedUser = useMemo(
    () => participants.find((item) => item.publicId === selectedUserId) ?? null,
    [participants, selectedUserId],
  );

  const userEvaluations = useMemo(
    () => (selectedUser
      ? evaluations.filter((item) => item.participant.publicId === selectedUser.publicId)
      : []),
    [evaluations, selectedUser],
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

  async function deleteUser(user: ParticipantRow) {
    const label = user.username || user.name || user.publicId;
    const confirmed = window.confirm(
      user._count.evaluations > 0
        ? `کاربر «${label}» و ${user._count.evaluations} نظر او حذف می‌شود. ادامه می‌دهید؟`
        : `کاربر «${label}» حذف شود؟`,
    );
    if (!confirmed) return;

    setDeletingId(user.id);
    setFormError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/admin/participants/${user.publicId}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({ error: '' }));
      if (!res.ok) throw new Error(typeof data.error === 'string' && data.error ? data.error : 'حذف کاربر انجام نشد.');
      const removedCounts = new Map<string, number>();
      for (const item of evaluations) {
        if (item.participant.publicId !== user.publicId) continue;
        removedCounts.set(item.sample.id, (removedCounts.get(item.sample.id) ?? 0) + 1);
      }
      const remainingEvaluations = evaluations.filter((item) => item.participant.publicId !== user.publicId);
      setParticipants((prev) => prev.filter((item) => item.id !== user.id));
      setEvaluations(remainingEvaluations);
      setStats(computeStats(remainingEvaluations));
      setSamples((prev) => prev.map((sample) => (
        removedCounts.has(sample.id)
          ? { ...sample, _count: { evaluations: Math.max(0, sample._count.evaluations - (removedCounts.get(sample.id) ?? 0)) } }
          : sample
      )));
      if (selectedUserId === user.publicId) setSelectedUserId('');
      setSuccess('کاربر و نظرات او حذف شد.');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setDeletingId('');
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
              setSelectedUserId('');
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
              setTab('users');
              setSelectedUserId('');
              setFormError('');
              setSuccess('');
            }}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold transition ${
              tab === 'users'
                ? 'bg-[#3949AB]/10 text-[#3949AB]'
                : 'text-[#667085] hover:bg-[#F7F8FC] hover:text-[#1F2937]'
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs ${
                tab === 'users'
                  ? 'bg-[#3949AB] text-white'
                  : 'bg-[#F3F4F7] text-[#667085]'
              }`}
            >
              ☺
            </span>

            <span>کاربران</span>

            {tab === 'users' && (
              <span className="mr-auto h-1.5 w-1.5 rounded-full bg-[#3949AB]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => router.push('/admin/samples')}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold text-[#667085] transition hover:bg-[#F7F8FC] hover:text-[#1F2937]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F4F7] text-xs text-[#667085]">
              ♪
            </span>
            <span>نمونه‌های صوتی</span>
          </button>

          <button
            type="button"
            onClick={() => router.push('/admin/narrators')}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold text-[#667085] transition hover:bg-[#F7F8FC] hover:text-[#1F2937]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F4F7] text-xs text-[#667085]">
              ◉
            </span>
            <span>راوی‌ها</span>
          </button>

          <button
            type="button"
            onClick={() => router.push('/admin/genres')}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold text-[#667085] transition hover:bg-[#F7F8FC] hover:text-[#1F2937]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F4F7] text-xs text-[#667085]">
              ◈
            </span>
            <span>ژانرها</span>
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
              {tab === 'submissions' ? 'مرور ارزیابی‌ها' : 'کاربران'}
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
            ['users', 'کاربران'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id as typeof tab);
                if (id !== 'users') setSelectedUserId('');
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
          <button
            type="button"
            onClick={() => router.push('/admin/samples')}
            className="min-w-fit flex-1 rounded-xl px-4 py-2.5 text-sm font-bold text-[#667085] transition hover:bg-[#F7F8FC]"
          >
            نمونه‌ها
          </button>
          <button
            type="button"
            onClick={() => router.push('/admin/narrators')}
            className="min-w-fit flex-1 rounded-xl px-4 py-2.5 text-sm font-bold text-[#667085] transition hover:bg-[#F7F8FC]"
          >
            راوی‌ها
          </button>
          <button
            type="button"
            onClick={() => router.push('/admin/genres')}
            className="min-w-fit flex-1 rounded-xl px-4 py-2.5 text-sm font-bold text-[#667085] transition hover:bg-[#F7F8FC]"
          >
            ژانرها
          </button>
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
                          {item.participant.name || 'کاربر'} · {item.participant.username || item.participant.publicId}
                        </p>
                        {item.participant.contactValue && (
                          <p className="mt-1 text-xs text-[#667085]">
                            راه ارتباطی: {contactLabels[item.participant.contactType || ''] || 'سایر'} · {item.participant.contactValue}
                          </p>
                        )}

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
                      {item.voiceUrl && (
                        <audio controls src={item.voiceUrl} className="mb-3 h-10 w-full" />
                      )}
                      {item.comment.trim() ? (
                        <p className="whitespace-pre-wrap text-sm leading-8 text-[#475467]">
                          {item.comment}
                        </p>
                      ) : item.voiceUrl ? (
                        <p className="text-xs text-[#98A2B3]">نظر صوتی</p>
                      ) : null}
                    </div>

                  </article>
                ))}

              </div>
            )}

          </section>

        ) : tab === 'users' ? (

          <section className="space-y-6">
            {formError && (
              <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-medium leading-6 text-red-700">
                {formError}
              </p>
            )}
            {success && tab === 'users' && (
              <p className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs font-medium leading-6 text-emerald-700">
                {success}
              </p>
            )}
            {selectedUser ? (
              <>
                <div className="flex flex-col gap-4 rounded-2xl border border-[#E7E9EF] bg-white p-5 md:flex-row md:items-start md:justify-between">
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedUserId('')}
                      className="text-xs font-bold text-[#3949AB] transition hover:text-[#303F9F]"
                    >
                      ← بازگشت به فهرست کاربران
                    </button>
                    <h2 className="mt-3 text-lg font-extrabold text-[#111827]">
                      {selectedUser.username || selectedUser.name || 'کاربر'}
                    </h2>
                    <p className="mt-1 text-xs text-[#98A2B3]">
                      شناسه {selectedUser.publicId}
                    </p>
                    {selectedUser.contactValue && (
                      <p className="mt-2 text-sm text-[#475467]">
                        راه ارتباطی: {contactLabels[selectedUser.contactType || ''] || 'سایر'} · {selectedUser.contactValue}
                      </p>
                    )}
                    <div className="mt-3 grid gap-1 text-sm text-[#475467]">
                      <p>سن: {selectedUser.age ?? '—'}</p>
                      <p>جنسیت: {genderLabel(selectedUser.gender)}</p>
                      <p>ژانر مورد علاقه: {selectedUser.favoriteGenre || '—'}</p>
                      <p>تعداد کتاب صوتی شنیده‌شده: {selectedUser.audiobooksListened ?? '—'}</p>
                    </div>
                    <p className="mt-1 text-xs text-[#98A2B3]">
                      {userEvaluations.length} ارزیابی ثبت‌شده
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={userEvaluations.length === 0}
                      onClick={() => exportUserResults(userEvaluations, selectedUser.username, 'csv')}
                      className="rounded-xl border border-[#E2E5EB] px-4 py-2.5 text-xs font-bold text-[#344054] transition hover:border-[#3949AB]/30 hover:bg-[#F8F9FF] hover:text-[#3949AB] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی CSV
                    </button>
                    <button
                      type="button"
                      disabled={userEvaluations.length === 0}
                      onClick={() => exportUserResults(userEvaluations, selectedUser.username, 'xls')}
                      className="rounded-xl bg-[#3949AB] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی Excel
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === selectedUser.id}
                      onClick={() => deleteUser(selectedUser)}
                      className="rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {deletingId === selectedUser.id ? 'در حال حذف...' : 'حذف کاربر و نظرات'}
                    </button>
                  </div>
                </div>

                {userEvaluations.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                    <p className="text-sm font-bold text-[#667085]">
                      این کاربر هنوز ارزیابی ثبت نکرده است.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {userEvaluations.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-2xl border border-[#E7E9EF] bg-white p-5 md:p-6"
                      >
                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                          <div className="min-w-0">
                            <span className="rounded-lg bg-[#3949AB]/10 px-2.5 py-1 text-[11px] font-bold text-[#3949AB]">
                              {item.sample.genre.name}
                            </span>
                            <h3 className="mt-3 text-base font-extrabold text-[#111827]">
                              {item.sample.title}
                            </h3>
                          </div>
                          <div className="shrink-0 rounded-xl bg-[#FFFBEB] px-4 py-3" dir="ltr">
                            <div className="text-lg tracking-widest text-[#F5B942]">
                              {'★'.repeat(item.rating)}
                              <span className="text-[#E5E7EB]">{'★'.repeat(5 - item.rating)}</span>
                            </div>
                            <p className="mt-1 text-right text-[11px] font-semibold text-[#8A6A14]">
                              {ratingLabels[item.rating]} · {item.rating}
                            </p>
                          </div>
                        </div>
                        <div className="mt-5 border-t border-[#F0F1F5] pt-5">
                          {item.voiceUrl && (
                            <audio controls src={item.voiceUrl} className="mb-3 h-10 w-full" />
                          )}
                          {item.comment.trim() ? (
                            <p className="whitespace-pre-wrap text-sm leading-8 text-[#475467]">
                              {item.comment}
                            </p>
                          ) : item.voiceUrl ? (
                            <p className="text-xs text-[#98A2B3]">نظر صوتی</p>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex flex-col gap-4 rounded-2xl border border-[#E7E9EF] bg-white p-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#98A2B3]">تعداد کاربران</p>
                    <p className="mt-2 text-3xl font-black text-[#111827]">{participants.length}</p>
                    <p className="mt-1 text-xs text-[#98A2B3]">{evaluations.length} پاسخ ثبت‌شده</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={evaluations.length === 0}
                      onClick={() => exportAllResults(evaluations, 'csv')}
                      className="rounded-xl border border-[#E2E5EB] px-4 py-2.5 text-xs font-bold text-[#344054] transition hover:border-[#3949AB]/30 hover:bg-[#F8F9FF] hover:text-[#3949AB] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی CSV همه پاسخ‌ها
                    </button>
                    <button
                      type="button"
                      disabled={evaluations.length === 0}
                      onClick={() => exportAllResults(evaluations, 'xls')}
                      className="rounded-xl bg-[#3949AB] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی Excel همه پاسخ‌ها
                    </button>
                  </div>
                </div>

                {participants.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                    <p className="text-sm font-bold text-[#667085]">
                      هنوز کاربری ثبت‌نام نکرده است.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-[#667085]">
                      برای دیدن نتایج هر کاربر، روی کارت او بزنید.
                    </p>
                    {participants.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-stretch gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(user.publicId)}
                          className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-2xl border border-[#E7E9EF] bg-white px-5 py-4 text-right transition hover:border-[#3949AB]/40 hover:bg-[#F8F9FF] hover:shadow-[0_8px_24px_rgba(57,73,171,0.08)]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-[#111827]">
                              {user.username || user.name || 'کاربر'}
                            </p>
                            <p className="mt-1 truncate text-xs text-[#667085]">
                              {user.contactValue
                                ? `${contactLabels[user.contactType || ''] || 'سایر'} · ${user.contactValue}`
                                : 'راه ارتباطی ثبت نشده'}
                              {user.age != null ? ` · ${user.age} سال` : ''}
                              {user.favoriteGenre ? ` · ${user.favoriteGenre}` : ''}
                            </p>
                            <p className="mt-1 text-[11px] text-[#98A2B3]">
                              شناسه {user.publicId}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span className="rounded-xl bg-[#3949AB]/10 px-3 py-1.5 text-[11px] font-bold text-[#3949AB]">
                              {user._count.evaluations} نظر
                            </span>
                            <span className="text-sm font-bold text-[#3949AB]">مشاهده ←</span>
                          </div>
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === user.id}
                          onClick={() => deleteUser(user)}
                          className="shrink-0 rounded-2xl border border-red-100 bg-red-50 px-4 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {deletingId === user.id ? '...' : 'حذف'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

        ) : null}

      </div>
    </div>
  </div>
</main>
  );
}
