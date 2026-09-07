'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CompleteClient() {
  const router = useRouter();

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/');
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="soft-shadow max-w-xl rounded-[2rem] bg-white p-10 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#3949AB]/10 text-4xl text-[#3949AB]">✓</div>
        <h1 className="mt-6 text-3xl font-bold">ممنون از وقتی که گذاشتید</h1>
        <p className="mt-4 leading-8 text-[#6B7280]">
          ارزیابی شما ثبت شد. اگر بخواهید می‌توانید به نظرسنجی برگردید و پاسخ‌هایتان را ببینید یا اصلاح کنید.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/evaluate" className="inline-flex justify-center rounded-2xl bg-[#3949AB] px-7 py-3 font-bold text-white">
            بازگشت به ارزیابی
          </Link>
          <button onClick={logout} className="inline-flex justify-center rounded-2xl border border-[#E5E7EB] px-7 py-3 font-bold text-[#1F2937]">
            خروج
          </button>
        </div>
      </div>
    </main>
  );
}
