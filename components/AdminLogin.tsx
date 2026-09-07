'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ورود انجام نشد.');
      router.replace('/admin');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center px-4">
      <form onSubmit={onSubmit} className="soft-shadow w-full max-w-md rounded-[2rem] bg-white p-8 md:p-10">
        <p className="text-sm font-medium text-[#3949AB]">پنل مدیریت</p>
        <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">ورود ادمین</h1>
        <p className="mt-3 leading-8 text-[#6B7280]">برای مشاهده نظرات کاربران و افزودن نمونه صوتی وارد شوید.</p>
        <label className="mt-8 block text-sm font-bold text-[#1F2937]" htmlFor="password">رمز عبور</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          className="mt-2 w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
        />
        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button
          disabled={!password || submitting}
          className="mt-6 w-full rounded-2xl bg-[#3949AB] px-6 py-4 font-bold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? 'در حال ورود...' : 'ورود'}
        </button>
      </form>
    </main>
  );
}
