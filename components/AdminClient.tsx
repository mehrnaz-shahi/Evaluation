'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { genderLabel } from '@/lib/profile';
import { toastError, toastSuccess } from '@/components/ToastHost';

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

function initial(value?: string | null) {
  return (value?.trim().charAt(0) || 'ک').toLocaleUpperCase('fa');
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
  const [evaluationSearch, setEvaluationSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
        const message = e instanceof Error ? e.message : 'خطای ناشناخته';
        setError(message);
        toastError(message);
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

  const filteredEvaluations = useMemo(() => {
    const query = evaluationSearch.trim().toLocaleLowerCase('fa');
    return evaluations.filter((item) => {
      if (sampleFilter !== 'all' && item.sample.id !== sampleFilter) return false;
      if (ratingFilter !== 'all' && item.rating !== Number(ratingFilter)) return false;
      if (!query) return true;
      return [
        item.comment,
        item.sample.title,
        item.sample.genre.name,
        item.participant.name,
        item.participant.username,
        item.participant.publicId,
      ].some((value) => value?.toLocaleLowerCase('fa').includes(query));
    });
  }, [evaluations, evaluationSearch, ratingFilter, sampleFilter]);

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

  const filteredParticipants = useMemo(() => {
    const query = userSearch.trim().toLocaleLowerCase('fa');
    if (!query) return participants;
    return participants.filter((user) =>
      [
        user.name,
        user.username,
        user.publicId,
        user.contactValue,
        user.favoriteGenre,
      ].some((value) => value?.toLocaleLowerCase('fa').includes(query)),
    );
  }, [participants, userSearch]);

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
      toastSuccess('کاربر و نظرات او حذف شد.');
    } catch (e) {
      toastError(e instanceof Error ? e.message : 'خطای ناشناخته');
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
    <aside className="sticky top-0 hidden h-screen w-62.5 shrink-0 border-l border-[#E8EAF0] bg-white lg:flex lg:flex-col">

      {/* Brand */}
      <div className="flex h-19 items-center border-b border-[#F0F1F5] px-6">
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
        <div className="flex h-19 items-center justify-between px-5 md:px-8">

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

      <div className="mx-auto max-w-350 px-5 py-7 md:px-8 md:py-9">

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

              <article className="group relative overflow-hidden rounded-3xl border border-[#DDE1FF] bg-linear-to-br from-[#3949AB] to-[#6574D8] p-6 text-white shadow-[0_18px_45px_rgba(57,73,171,.18)]">
                <span className="absolute -top-8 -left-8 h-32 w-32 rounded-full bg-white/10 blur-sm" />
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-white/65">
                      کل ارزیابی‌ها
                    </p>

                    <p className="mt-3 text-4xl font-black tracking-tight">
                      {stats.totalEvaluations}
                    </p>

                    <p className="mt-2 text-xs text-white/55">
                      ثبت‌شده در سیستم
                    </p>
                  </div>

                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-lg font-black backdrop-blur">
                    ✓
                  </span>
                </div>
              </article>

              <article className="group rounded-3xl border border-[#E7E9EF] bg-white p-6 shadow-[0_8px_30px_rgba(31,41,55,.04)] transition hover:-translate-y-0.5 hover:border-[#C9CCDC] hover:shadow-[0_16px_36px_rgba(31,41,55,.08)]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#98A2B3]">
                      شرکت‌کنندگان
                    </p>

                    <p className="mt-3 text-4xl font-black tracking-tight text-[#111827]">
                      {stats.uniqueParticipants}
                    </p>

                    <p className="mt-2 text-xs text-[#98A2B3]">
                      کاربر منحصربه‌فرد
                    </p>
                  </div>

                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEF0FF] text-sm font-black text-[#3949AB]">
                    ◎
                  </span>
                </div>
              </article>

              <article className="group rounded-3xl border border-[#F5E8BE] bg-linear-to-br from-white to-[#FFFBEB] p-6 shadow-[0_8px_30px_rgba(31,41,55,.04)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(31,41,55,.08)]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#98A2B3]">
                      میانگین امتیاز
                    </p>

                    <p className="mt-3 text-4xl font-black tracking-tight text-[#111827]">
                      {stats.averageRating || '—'}
                    </p>

                    <p className="mt-2 text-xs text-[#98A2B3]">
                      از ۵ امتیاز
                    </p>
                  </div>

                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5B942]/15 text-lg font-black text-[#D99A00]">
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
            <div className="rounded-3xl border border-[#E7E9EF] bg-white p-4 shadow-[0_8px_28px_rgba(31,41,55,.04)] md:p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <label className="relative min-w-0 flex-1">
                  <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#98A2B3]">⌕</span>
                  <input
                    value={evaluationSearch}
                    onChange={(event) => setEvaluationSearch(event.target.value)}
                    placeholder="جست‌وجو در نظر، کاربر یا عنوان نمونه..."
                    className="w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] py-3 pr-11 pl-4 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
                  />
                </label>

                <select
                  id="sample-filter"
                  value={sampleFilter}
                  onChange={(event) => setSampleFilter(event.target.value)}
                  className="rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-sm font-medium text-[#344054] outline-none focus:border-[#3949AB] lg:w-64"
                >
                  <option value="all">همه نمونه‌ها</option>
                  {samples.map((sample) => (
                    <option key={sample.id} value={sample.id}>{sample.title}</option>
                  ))}
                </select>

                <select
                  value={ratingFilter}
                  onChange={(event) => setRatingFilter(event.target.value)}
                  className="rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-sm font-medium text-[#344054] outline-none focus:border-[#3949AB] lg:w-44"
                >
                  <option value="all">همه امتیازها</option>
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>{rating} ستاره</option>
                  ))}
                </select>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-[#98A2B3]">
                <span>{filteredEvaluations.length} نتیجه نمایش داده می‌شود</span>
                {(evaluationSearch || sampleFilter !== 'all' || ratingFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setEvaluationSearch('');
                      setSampleFilter('all');
                      setRatingFilter('all');
                    }}
                    className="font-bold text-[#3949AB]"
                  >
                    پاک‌کردن فیلترها
                  </button>
                )}
              </div>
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
                    className="group overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white shadow-[0_8px_28px_rgba(31,41,55,.035)] transition hover:-translate-y-0.5 hover:border-[#C9CCDC] hover:shadow-[0_16px_40px_rgba(31,41,55,.07)]"
                  >
                    <div className="flex flex-col gap-5 p-5 md:flex-row md:items-start md:justify-between md:p-6">

                      <div className="min-w-0">
                        <div className="flex items-center gap-3">
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-[#EEF0FF] to-[#E1E5FF] text-sm font-black text-[#3949AB]">
                            {initial(item.participant.username || item.participant.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-[#111827]">
                              {item.participant.name || item.participant.username || 'کاربر'}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[#98A2B3]">
                              @{item.participant.username || item.participant.publicId} · {formatDate(item.createdAt)}
                            </p>
                          </div>
                        </div>

                        <h2 className="mt-5 text-lg font-extrabold text-[#111827]">
                          {item.sample.title}
                        </h2>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#EEF0FF] px-3 py-1 text-[10px] font-bold text-[#3949AB]">
                            {item.sample.genre.name}
                          </span>
                          {item.voiceUrl && (
                            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
                              نظر صوتی
                            </span>
                          )}
                          {item.participant.contactValue && (
                            <span className="text-[11px] text-[#98A2B3]">
                              {contactLabels[item.participant.contactType || ''] || 'سایر'} · {item.participant.contactValue}
                            </span>
                          )}
                        </div>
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

                    <div className="border-t border-[#F0F1F5] bg-[#FBFCFE] px-5 py-5 md:px-6">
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
            {selectedUser ? (
              <>
                <div className="overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white shadow-[0_12px_36px_rgba(31,41,55,.05)]">
                  <div className="h-24 bg-linear-to-l from-[#222A68] via-[#3949AB] to-[#6574D8]" />
                  <div className="-mt-9 flex flex-col gap-5 px-6 pb-6 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <span className="grid h-18 w-18 place-items-center rounded-3xl border-4 border-white bg-[#EEF0FF] text-2xl font-black text-[#3949AB] shadow-lg">
                      {initial(selectedUser.username || selectedUser.name)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedUserId('')}
                      className="mt-4 text-xs font-bold text-[#3949AB] transition hover:text-[#303F9F]"
                    >
                      ← بازگشت به فهرست کاربران
                    </button>
                    <h2 className="mt-3 text-2xl font-extrabold text-[#111827]">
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
                    <div className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      {[
                        ['سن', selectedUser.age ?? '—'],
                        ['جنسیت', genderLabel(selectedUser.gender)],
                        ['ژانر محبوب', selectedUser.favoriteGenre || '—'],
                        ['کتاب شنیده', selectedUser.audiobooksListened ?? '—'],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-2xl bg-[#F7F8FC] p-3">
                          <p className="text-[10px] text-[#98A2B3]">{label}</p>
                          <p className="mt-1 font-bold text-[#344054]">{value}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-[#98A2B3]">
                      {userEvaluations.length} ارزیابی ثبت‌شده
                    </p>
                  </div>

                  <div className="mt-12 flex flex-wrap gap-2">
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
                <div className="relative overflow-hidden rounded-3xl bg-linear-to-l from-[#20275F] via-[#303A8C] to-[#4D5AC0] p-6 text-white shadow-[0_20px_50px_rgba(57,73,171,.2)] md:p-7">
                  <span className="absolute -top-20 -left-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                  <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-xs font-bold text-white/55">جامعه کاربران</p>
                      <div className="mt-2 flex items-end gap-3">
                        <p className="text-4xl font-black">{participants.length}</p>
                        <p className="pb-1 text-xs text-white/55">{evaluations.length} پاسخ ثبت‌شده</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={evaluations.length === 0}
                      onClick={() => exportAllResults(evaluations, 'csv')}
                      className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی CSV همه پاسخ‌ها
                    </button>
                    <button
                      type="button"
                      disabled={evaluations.length === 0}
                      onClick={() => exportAllResults(evaluations, 'xls')}
                      className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#303A8C] transition hover:bg-[#F5F6FF] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      خروجی Excel همه پاسخ‌ها
                    </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E7E9EF] bg-white p-3 shadow-[0_8px_28px_rgba(31,41,55,.04)]">
                  <label className="relative block">
                    <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#98A2B3]">⌕</span>
                    <input
                      value={userSearch}
                      onChange={(event) => setUserSearch(event.target.value)}
                      placeholder="جست‌وجوی نام، نام کاربری، شناسه یا ژانر..."
                      className="w-full rounded-xl border-0 bg-[#F8F9FC] py-3 pr-11 pl-4 text-sm outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-[#3949AB]/25"
                    />
                  </label>
                </div>

                {filteredParticipants.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-white px-5 py-16 text-center">
                    <p className="text-sm font-bold text-[#667085]">
                      {participants.length === 0 ? 'هنوز کاربری ثبت‌نام نکرده است.' : 'کاربری با این جست‌وجو پیدا نشد.'}
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-bold text-[#667085]">برای دیدن نتایج، کارت کاربر را انتخاب کنید.</p>
                      <span className="text-[11px] text-[#98A2B3]">{filteredParticipants.length} کاربر</span>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredParticipants.map((user) => (
                      <article key={user.id} className="group relative overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_28px_rgba(31,41,55,.035)] transition hover:-translate-y-1 hover:border-[#C9CCDC] hover:shadow-[0_18px_40px_rgba(31,41,55,.08)]">
                        <div className="flex items-start justify-between gap-3">
                          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-[#EEF0FF] to-[#DDE2FF] text-base font-black text-[#3949AB]">
                            {initial(user.username || user.name)}
                          </span>
                          <span className="rounded-full bg-[#EEF0FF] px-3 py-1 text-[10px] font-bold text-[#3949AB]">
                            {user._count.evaluations} نظر
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(user.publicId)}
                          className="mt-4 block w-full text-right"
                        >
                          <p className="truncate text-base font-extrabold text-[#111827]">{user.username || user.name || 'کاربر'}</p>
                          <p className="mt-1 truncate text-xs text-[#667085]">
                            {user.contactValue
                              ? `${contactLabels[user.contactType || ''] || 'سایر'} · ${user.contactValue}`
                              : 'راه ارتباطی ثبت نشده'}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {user.age != null && <span className="rounded-lg bg-[#F5F6F8] px-2.5 py-1 text-[10px] text-[#667085]">{user.age} سال</span>}
                            {user.favoriteGenre && <span className="rounded-lg bg-[#F5F6F8] px-2.5 py-1 text-[10px] text-[#667085]">{user.favoriteGenre}</span>}
                          </div>
                          <p className="mt-4 text-[10px] text-[#98A2B3]">شناسه {user.publicId}</p>
                          <span className="mt-4 inline-flex text-xs font-bold text-[#3949AB]">مشاهده پروفایل ←</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`حذف ${user.username || user.name}`}
                          disabled={deletingId === user.id}
                          onClick={() => deleteUser(user)}
                          className="absolute bottom-4 left-4 grid h-9 w-9 place-items-center rounded-xl border border-red-100 bg-red-50 text-xs font-bold text-red-600 opacity-0 transition hover:bg-red-100 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {deletingId === user.id ? '...' : '×'}
                        </button>
                      </article>
                    ))}
                    </div>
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
