'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function UserAuth() {
  const router = useRouter();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordHint, setPasswordHint] = useState('');
  const [shownHint, setShownHint] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function readJson(res: Response) {
    const text = await res.text();
    if (!text) {
      throw new Error(res.status >= 500
        ? 'سرور پاسخ خالی داد. احتمالاً پایگاه داده روی پروداکشن به‌روز نشده است.'
        : 'پاسخ خالی از سرور دریافت شد.');
    }
    try {
      return JSON.parse(text) as { error?: string; hint?: string | null; message?: string };
    } catch {
      throw new Error(`پاسخ نامعتبر از سرور (${res.status}).`);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(mode === 'register' ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'register'
          ? { name: name.trim(), username: username.trim(), password, passwordHint: passwordHint.trim() || undefined }
          : { username: username.trim(), password }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error || 'ورود انجام نشد.');
      router.replace('/evaluate');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطای ناشناخته');
    } finally {
      setSubmitting(false);
    }
  }

  async function showHint() {
    setError('');
    setShownHint('');
    if (username.trim().length < 3) {
      setError('ابتدا نام کاربری را وارد کنید.');
      return;
    }
    try {
      const res = await fetch('/api/auth/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim() }),
      });
      const data = await readJson(res);
      setShownHint(data.hint || data.message || data.error || 'راهنمایی پیدا نشد.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطای ناشناخته');
    }
  }

  return (
    <main className="min-h-screen grid place-items-center px-4 py-10">
      <div className="soft-shadow w-full max-w-md rounded-[2rem] bg-white p-8 md:p-10">
        <p className="text-sm font-medium text-[#3949AB]">ارزیابی کتاب صوتی</p>
        <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">ورود کاربر</h1>
        <p className="mt-3 leading-8 text-[#6B7280]">
          {mode === 'register'
            ? 'نام، نام کاربری و رمز عبور را وارد کنید. راهنمای رمز اختیاری است.'
            : 'با نام کاربری و رمز عبور وارد شوید تا ارزیابی‌تان ادامه پیدا کند.'}
        </p>

        <div className="mt-6 flex gap-2 rounded-2xl bg-[#F7F8FA] p-1">
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); setShownHint(''); }}
            className={`flex-1 rounded-xl px-4 py-2.5 font-bold transition ${mode === 'register' ? 'bg-white text-[#3949AB] shadow-sm' : 'text-[#6B7280]'}`}
          >
            ثبت‌نام
          </button>
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setShownHint(''); }}
            className={`flex-1 rounded-xl px-4 py-2.5 font-bold transition ${mode === 'login' ? 'bg-white text-[#3949AB] shadow-sm' : 'text-[#6B7280]'}`}
          >
            ورود
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          {mode === 'register' && (
            <div>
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
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-[#1F2937]" htmlFor="username">نام کاربری</label>
            <input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              maxLength={32}
              autoComplete="username"
              dir="ltr"
              className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 text-left outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#1F2937]" htmlFor="password">رمز عبور</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'register' ? 6 : 1}
              maxLength={100}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
            />
          </div>

          {mode === 'register' ? (
            <div>
              <label className="block text-sm font-bold text-[#1F2937]" htmlFor="passwordHint">راهنمای رمز عبور (اختیاری)</label>
              <input
                id="passwordHint"
                value={passwordHint}
                onChange={(e) => setPasswordHint(e.target.value)}
                maxLength={120}
                placeholder="مثلاً نام اولین معلم"
                className="mt-2 w-full rounded-2xl border border-[#E5E7EB] px-4 py-3 outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />
            </div>
          ) : (
            <button type="button" onClick={showHint} className="text-sm font-bold text-[#3949AB]">نمایش راهنمای رمز عبور</button>
          )}

          {shownHint && <p className="rounded-xl bg-[#3949AB]/10 p-3 text-sm text-[#3949AB]">{shownHint}</p>}
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button
            disabled={submitting}
            className="w-full rounded-2xl bg-[#FF6B5E] px-6 py-4 font-bold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'لطفاً صبر کنید...' : mode === 'register' ? 'ساخت حساب و شروع' : 'ورود به ارزیابی'}
          </button>
        </form>
      </div>
    </main>
  );
}
