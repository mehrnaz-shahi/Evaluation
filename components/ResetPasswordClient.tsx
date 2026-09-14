'use client';

// Email password recovery is disabled. This page is no longer linked.

import { FormEvent, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function ResetPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => searchParams.get('token')?.trim() ?? '', [searchParams]);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({ error: '' }));
      if (!res.ok) throw new Error(typeof data.error === 'string' && data.error ? data.error : 'بازیابی رمز انجام نشد.');
      router.replace('/');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main dir="rtl" className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-[28px] bg-white p-8 shadow-[0_12px_40px_rgba(31,41,55,0.06)]">
        <h1 className="text-2xl font-black text-[#172033]">رمز عبور جدید</h1>
        <p className="mt-2 text-sm leading-7 text-[#6B7280]">رمز عبور تازه‌ای برای حساب خود انتخاب کنید.</p>
        {!token && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">لینک بازیابی ناقص است.</p>}
        <label htmlFor="password" className="mt-6 mb-2 block text-sm font-bold">رمز عبور جدید</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          maxLength={100}
          className="h-13 w-full rounded-xl border border-[#E3E6EC] px-4 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/8"
        />
        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button
          disabled={submitting || !token}
          className="mt-6 w-full rounded-xl bg-[#FF6B5E] px-6 py-3.5 font-bold text-white disabled:opacity-40"
        >
          {submitting ? 'در حال ذخیره...' : 'ذخیره رمز جدید'}
        </button>
        <Link href="/login" className="mt-4 block text-center text-sm font-semibold text-[#3949AB]">بازگشت به ورود</Link>
      </form>
    </main>
  );
}
