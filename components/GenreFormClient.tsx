'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AdminShell from '@/components/AdminShell';
import { toastError, toastSuccess } from '@/components/ToastHost';

export default function GenreFormClient({
  mode,
  genreId,
  initialName = '',
}: {
  mode: 'create' | 'edit';
  genreId?: string;
  initialName?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(mode === 'create' ? '/api/admin/genres' : `/api/admin/genres/${genreId}`, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (mode === 'create' ? 'افزودن ژانر انجام نشد.' : 'ویرایش ژانر انجام نشد.'));
      toastSuccess(mode === 'create' ? 'ژانر با موفقیت افزوده شد.' : 'تغییرات ژانر ذخیره شد.');
      router.push(mode === 'create' ? '/admin/genres' : `/admin/genres/${genreId}`);
      router.refresh();
    } catch (e) {
      toastError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminShell active="genres" title={mode === 'create' ? 'افزودن ژانر' : 'ویرایش ژانر'}>
      <form onSubmit={onSubmit} className="mx-auto max-w-lg rounded-2xl border border-[#E7E9EF] bg-white">
        <div className="border-b border-[#EEF0F4] px-6 py-5">
          <Link href="/admin/genres" className="text-xs font-bold text-[#3949AB] hover:text-[#303F9F]">
            ← بازگشت به فهرست ژانرها
          </Link>
          <h2 className="mt-3 text-xl font-extrabold text-[#111827]">
            {mode === 'create' ? 'ژانر جدید' : 'ویرایش ژانر'}
          </h2>
          <p className="mt-2 text-xs leading-6 text-[#98A2B3]">
            نام ژانر را وارد کنید. این نام در ارزیابی و نمونه‌های صوتی نمایش داده می‌شود.
          </p>
        </div>
        <div className="p-6">
          <label htmlFor="genre-name" className="text-xs font-bold text-[#344054]">
            نام ژانر
          </label>
          <input
            id="genre-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={80}
            placeholder="مثلاً داستانی"
            className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
          />
          <button
            type="submit"
            disabled={submitting}
            className="mt-5 w-full rounded-xl bg-[#3949AB] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'در حال ذخیره...' : mode === 'create' ? 'افزودن ژانر' : 'ذخیره تغییرات'}
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
