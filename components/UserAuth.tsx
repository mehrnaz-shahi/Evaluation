'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function UserAuth() {
  const router = useRouter();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [profileId, setProfileId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(mode === 'register' ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'register' ? { name: name.trim() } : { profileId: profileId.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ورود انجام نشد.');
      router.replace('/evaluate');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center px-4 py-10">
      <div className="soft-shadow w-full max-w-md rounded-[2rem] bg-white p-8 md:p-10">
        <p className="text-sm font-medium text-[#3949AB]">ارزیابی کتاب صوتی</p>
        <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">ورود کاربر</h1>
        <p className="mt-3 leading-8 text-[#6B7280]">
          {mode === 'register'
            ? 'نام خود را وارد کنید تا شناسه پروفایل برایتان ساخته شود و ارزیابی شروع شود.'
            : 'شناسه پروفایل خود را وارد کنید تا ارزیابی‌های قبلی‌تان ادامه پیدا کند.'}
        </p>

        <div className="mt-6 flex gap-2 rounded-2xl bg-[#F7F8FA] p-1">
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`flex-1 rounded-xl px-4 py-2.5 font-bold transition ${mode === 'register' ? 'bg-white text-[#3949AB] shadow-sm' : 'text-[#6B7280]'}`}
          >
            ثبت‌نام
          </button>
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 rounded-xl px-4 py-2.5 font-bold transition ${mode === 'login' ? 'bg-white text-[#3949AB] shadow-sm' : 'text-[#6B7280]'}`}
          >
            ورود
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-6">
          {mode === 'register' ? (
            <>
              <label className="block text-sm font-bold text-[#1F2937]" htmlFor="name">نام و نام خانوادگی</label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />
            </>
          ) : (
            <>
              <label className="block text-sm font-bold text-[#1F2937]" htmlFor="profileId">شناسه پروفایل</label>
              <input
                id="profileId"
                value={profileId}
                onChange={(e) => setProfileId(e.target.value.toUpperCase())}
                required
                minLength={4}
                maxLength={40}
                autoComplete="username"
                dir="ltr"
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 text-left tracking-[0.2em] outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />
            </>
          )}
          {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button
            disabled={submitting}
            className="mt-6 w-full rounded-2xl bg-[#FF6B5E] px-6 py-4 font-bold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'لطفاً صبر کنید...' : mode === 'register' ? 'ساخت پروفایل و شروع' : 'ورود به ارزیابی'}
          </button>
        </form>
      </div>
    </main>
  );
}
