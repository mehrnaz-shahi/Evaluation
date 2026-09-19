'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

type AdminSection = 'submissions' | 'users' | 'samples' | 'genres' | 'narrators';

const navItems: { id: AdminSection; href: string; label: string; icon: string }[] = [
  { id: 'submissions', href: '/admin', label: 'نظرات کاربران', icon: '✓' },
  { id: 'users', href: '/admin?tab=users', label: 'کاربران', icon: '☺' },
  { id: 'samples', href: '/admin/samples', label: 'نمونه‌های صوتی', icon: '♪' },
  { id: 'narrators', href: '/admin/narrators', label: 'راوی‌ها', icon: '◉' },
  { id: 'genres', href: '/admin/genres', label: 'ژانرها', icon: '◈' },
];

export default function AdminShell({
  active,
  title,
  children,
}: {
  active: AdminSection;
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#F6F7FB] text-[#111827]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-62.5 shrink-0 border-l border-[#E8EAF0] bg-white lg:flex lg:flex-col">
          <div className="flex h-19 items-center border-b border-[#F0F1F5] px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3949AB] text-lg font-black text-white shadow-sm">
                A
              </div>
              <div>
                <p className="text-sm font-extrabold tracking-tight text-[#111827]">Audiobook</p>
                <p className="text-[11px] font-medium text-[#9CA3AF]">Evaluation Panel</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-3 py-6">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-widest text-[#9CA3AF]">مدیریت</p>
            <div className="space-y-1">
              {navItems.map((item) => {
                const selected = active === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold transition ${
                      selected
                        ? 'bg-[#3949AB]/10 text-[#3949AB]'
                        : 'text-[#667085] hover:bg-[#F7F8FC] hover:text-[#1F2937]'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs ${
                        selected ? 'bg-[#3949AB] text-white' : 'bg-[#F3F4F7] text-[#667085]'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                    {selected && <span className="mr-auto h-1.5 w-1.5 rounded-full bg-[#3949AB]" />}
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="border-t border-[#F0F1F5] p-4">
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-[#667085] transition hover:bg-red-50 hover:text-red-600"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5F6F8] text-xs">↪</span>
              خروج از حساب
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-[#E8EAF0] bg-[#F6F7FB]/90 backdrop-blur-xl">
            <div className="flex h-19 items-center justify-between px-5 md:px-8">
              <div>
                <p className="text-[11px] font-bold tracking-wide text-[#9CA3AF]">AUDIOBOOK EVALUATION</p>
                <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#111827] md:text-2xl">{title}</h1>
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-bold text-[#475467] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                خروج
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-350 px-5 py-7 md:px-8 md:py-9">
            <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-[#E8EAF0] bg-white p-1.5 lg:hidden">
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`min-w-fit flex-1 rounded-xl px-4 py-2.5 text-center text-sm font-bold transition ${
                    active === item.id ? 'bg-[#3949AB] text-white shadow-sm' : 'text-[#667085] hover:bg-[#F7F8FC]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
