'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DatabaseBackup,
  Download,
  FileJson,
  Loader2,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import AdminShell from '@/components/AdminShell';
import ConfirmModal from '@/components/ConfirmModal';
import { toastError, toastSuccess } from '@/components/ToastHost';

type BackupCounts = {
  genres: number;
  narrators: number;
  participants: number;
  audiobookSamples: number;
  participantAssignments: number;
  evaluations: number;
  stage2Groups: number;
  stage2GroupAssignments: number;
  stage2Evaluations: number;
  suggestedBooks: number;
};

const COUNT_LABELS: { key: keyof BackupCounts; label: string }[] = [
  { key: 'participants', label: 'کاربران' },
  { key: 'evaluations', label: 'ارزیابی مرحله ۱' },
  { key: 'stage2Groups', label: 'گروه‌های مرحله ۲' },
  { key: 'stage2GroupAssignments', label: 'تخصیص مرحله ۲' },
  { key: 'stage2Evaluations', label: 'ارزیابی مرحله ۲' },
  { key: 'suggestedBooks', label: 'کتاب‌های پیشنهادی' },
  { key: 'audiobookSamples', label: 'نمونه‌های صوتی' },
  { key: 'genres', label: 'ژانرها' },
  { key: 'narrators', label: 'راوی‌ها' },
  { key: 'participantAssignments', label: 'تخصیص‌ها' },
];

async function downloadBackup(format: 'readable' | 'restore') {
  const response = await fetch(`/api/admin/backup?format=${format}`);
  if (response.status === 401) {
    const error = new Error('unauthorized');
    throw error;
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({ error: '' }));
    throw new Error(data.error || 'دانلود پشتیبان انجام نشد.');
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const matched = disposition.match(/filename="([^"]+)"/);
  const filename =
    matched?.[1] ||
    (format === 'readable'
      ? 'evaluation-backup-readable.json'
      : 'evaluation-backup-restore.json');

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function BackupClient() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [downloading, setDownloading] = useState<'readable' | 'restore' | ''>('');
  const [restoring, setRestoring] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<{
    exportedAt?: string;
    counts: BackupCounts;
  } | null>(null);

  useEffect(() => {
    (async () => {
      const response = await fetch('/api/admin/participants');
      if (response.status === 401) router.replace('/admin/login');
    })();
  }, [router]);

  async function handleDownload(format: 'readable' | 'restore') {
    setDownloading(format);
    try {
      await downloadBackup(format);
      toastSuccess(
        format === 'readable'
          ? 'فایل خوانا دانلود شد.'
          : 'فایل بازگردانی دانلود شد.',
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'unauthorized') {
        router.replace('/admin/login');
        return;
      }
      toastError(error instanceof Error ? error.message : 'دانلود پشتیبان انجام نشد.');
    } finally {
      setDownloading('');
    }
  }

  async function onFileChosen(file: File | null) {
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text) as {
        kind?: string;
        exportedAt?: string;
        tables?: Partial<Record<keyof BackupCounts, unknown[]>>;
      };
      if (data.kind !== 'restore' || !data.tables) {
        throw new Error('فقط فایل restore برای تزریق به پایگاه‌داده قابل استفاده است.');
      }

      const counts = COUNT_LABELS.reduce((acc, item) => {
        acc[item.key] = Array.isArray(data.tables?.[item.key]) ? data.tables[item.key]!.length : 0;
        return acc;
      }, {} as BackupCounts);

      setPendingFile(file);
      setPendingPreview({ exportedAt: data.exportedAt, counts });
    } catch (error) {
      setPendingFile(null);
      setPendingPreview(null);
      toastError(error instanceof Error ? error.message : 'خواندن فایل پشتیبان ممکن نیست.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function confirmRestore() {
    if (!pendingFile) return;
    setRestoring(true);
    try {
      const payload = JSON.parse(await pendingFile.text());
      const response = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({ error: '' }));
      if (response.status === 401) {
        router.replace('/admin/login');
        return;
      }
      if (!response.ok) throw new Error(data.error || 'بازگردانی انجام نشد.');
      toastSuccess(data.message || 'بازگردانی با موفقیت انجام شد.');
      setPendingFile(null);
      setPendingPreview(null);
    } catch (error) {
      toastError(error instanceof Error ? error.message : 'بازگردانی انجام نشد.');
    } finally {
      setRestoring(false);
    }
  }

  return (
    <AdminShell active="backup" title="پشتیبان‌گیری">
      <div className="space-y-5 sm:space-y-6">
        <section className="relative isolate overflow-hidden rounded-4xl bg-[#171D48] p-6 text-white shadow-[0_24px_70px_rgba(23,29,72,.22)] sm:p-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(118,132,255,.35),transparent_28%),radial-gradient(circle_at_80%_100%,rgba(93,76,210,.3),transparent_35%)]" />
          <div className="relative max-w-2xl">
            <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.24em] text-indigo-200/55">
              <DatabaseBackup size={14} />
              DATABASE BACKUP
            </div>
            <h2 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
              پشتیبان کامل داده‌های سامانه
            </h2>
            <p className="mt-4 text-sm leading-7 text-indigo-100/55">
              کاربران، ارزیابی‌ها، نمونه‌ها، ژانرها، راوی‌ها و تخصیص‌ها را در دو قالب
              دانلود کنید: نسخه خوانا برای بررسی انسانی، و نسخه restore برای بازگردانی
              به پایگاه‌داده.
            </p>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,.04)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EEF0FF] text-[#3949AB]">
                <FileJson size={20} />
              </span>
              <div>
                <h3 className="text-base font-black text-[#101828]">نسخه خوانا</h3>
                <p className="mt-2 text-sm leading-7 text-[#667085]">
                  JSON با برچسب‌های فارسی و خلاصه تعداد رکوردها. رمز عبور کاربران در این
                  فایل مخفی می‌ماند و برای مطالعه انسانی مناسب است.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={Boolean(downloading)}
              onClick={() => void handleDownload('readable')}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#3949AB] px-5 text-sm font-bold text-white transition hover:bg-[#303F9F] disabled:opacity-50"
            >
              {downloading === 'readable' ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Download size={16} />
              )}
              دانلود نسخه خوانا
            </button>
          </article>

          <article className="rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,.04)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                <DatabaseBackup size={20} />
              </span>
              <div>
                <h3 className="text-base font-black text-[#101828]">نسخه بازگردانی</h3>
                <p className="mt-2 text-sm leading-7 text-[#667085]">
                  فایل کامل با همه فیلدهای لازم برای تزریق مجدد به دیتابیس، شامل هش رمز
                  عبور. این فایل را برای بازیابی واقعی نگه دارید.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={Boolean(downloading)}
              onClick={() => void handleDownload('restore')}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-5 text-sm font-bold text-white transition hover:bg-[#0D9488] disabled:opacity-50"
            >
              {downloading === 'restore' ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Download size={16} />
              )}
              دانلود نسخه restore
            </button>
          </article>
        </section>

        <section className="rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_30px_rgba(31,41,55,.04)] sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-600">
              <Upload size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-black text-[#101828]">بازگردانی به پایگاه‌داده</h3>
              <p className="mt-2 text-sm leading-7 text-[#667085]">
                فایل restore را انتخاب کنید تا رکوردها بر اساس شناسه در دیتابیس فعلی
                upsert شوند. داده‌های موجود با همان شناسه به‌روز می‌شوند؛ رکوردهای جدید
                اضافه می‌گردند.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void onFileChosen(event.target.files?.[0] || null)}
            />
            <button
              type="button"
              disabled={restoring}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-[#D0D5DD] bg-[#F8F9FC] px-5 text-sm font-bold text-[#344054] transition hover:bg-white disabled:opacity-50"
            >
              <Upload size={16} />
              انتخاب فایل restore
            </button>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-800">
            <ShieldAlert size={16} className="mt-0.5 shrink-0" />
            بازگردانی فقط فایل‌های با `"kind": "restore"` را می‌پذیرد و روی داده‌های فعلی
            اعمال می‌شود. قبل از تزریق، از دیتابیس فعلی هم پشتیبان بگیرید.
          </div>
        </section>
      </div>

      <ConfirmModal
        open={Boolean(pendingFile && pendingPreview)}
        title="تزریق پشتیبان به پایگاه‌داده"
        description={
          pendingPreview
            ? [
                pendingPreview.exportedAt
                  ? `تاریخ تهیه فایل: ${new Date(pendingPreview.exportedAt).toLocaleString('fa-IR')}`
                  : 'تاریخ تهیه فایل مشخص نیست.',
                'رکوردهای زیر upsert می‌شوند:',
                ...COUNT_LABELS.map(
                  (item) => `${item.label}: ${pendingPreview.counts[item.key]}`,
                ),
              ].join('\n')
            : ''
        }
        confirmLabel="شروع بازگردانی"
        cancelLabel="انصراف"
        loading={restoring}
        loadingLabel="در حال بازگردانی..."
        onConfirm={() => void confirmRestore()}
        onCancel={() => {
          if (!restoring) {
            setPendingFile(null);
            setPendingPreview(null);
          }
        }}
      />
    </AdminShell>
  );
}
