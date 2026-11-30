'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AudioLines,
  BookOpen,
  ChartColumnIncreasing,
  ChevronLeft,
  DatabaseBackup,
  GitCompareArrows,
  Headphones,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Mic2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { toastError } from '@/components/ToastHost';

type AdminSection =
  | 'submissions'
  | 'users'
  | 'samples'
  | 'genres'
  | 'narrators'
  | 'analytics'
  | 'backup'
  | 'stage2-groups'
  | 'suggested-books';

const navItems: { id: AdminSection; href: string; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'submissions', href: '/admin', label: 'نظرات کاربران', hint: 'بازخوردها و آمار', icon: LayoutDashboard },
  { id: 'users', href: '/admin?tab=users', label: 'کاربران', hint: 'شرکت‌کنندگان', icon: Users },
  { id: 'analytics', href: '/admin/analytics', label: 'تحلیل داده‌ها', hint: 'نمودارها و آمار کلی', icon: ChartColumnIncreasing },
  { id: 'samples', href: '/admin/samples', label: 'نمونه‌های صوتی', hint: 'کتابخانه فایل‌ها', icon: Headphones },
  { id: 'stage2-groups', href: '/admin/stage2-groups', label: 'گروه‌های مرحله ۲', hint: 'مقایسه شخصی‌سازی‌شده و نشده', icon: GitCompareArrows },
  { id: 'suggested-books', href: '/admin/suggested-books', label: 'کتاب‌های پیشنهادی', hint: 'کاتالوگ عمومی پیشنهادها', icon: Library },
  { id: 'narrators', href: '/admin/narrators', label: 'راوی‌ها', hint: 'صداها و گویندگان', icon: Mic2 },
  { id: 'genres', href: '/admin/genres', label: 'ژانرها', hint: 'دسته‌بندی محتوا', icon: BookOpen },
  { id: 'backup', href: '/admin/backup', label: 'پشتیبان‌گیری', hint: 'خروجی و بازگردانی دیتابیس', icon: DatabaseBackup },
];

function SidebarContent({
  active,
  onNavigate,
  onLogout,
}: {
  active: AdminSection;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  return (
    <>
      <div className="flex h-20 items-center border-b border-white/8 px-5">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-linear-to-br from-[#6977DB] to-[#3949AB] text-white shadow-lg shadow-indigo-950/25">
            <AudioLines size={22} />
          </span>
          <div>
            <p className="text-sm font-black tracking-tight text-white">پنل کتاب صوتی</p>
            <p className="mt-0.5 text-[10px] font-bold tracking-[.16em] text-indigo-200/45">EVALUATION</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-6 scrollbar-none">
        <p className="mb-3 px-3 text-[10px] font-bold tracking-[.18em] text-indigo-200/35">مدیریت</p>
        <div className="space-y-1.5">
          {navItems.map((item) => {
            const selected = active === item.id;
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={onNavigate}
                className={`group relative flex items-center gap-3 rounded-2xl px-3 py-3 transition ${
                  selected
                    ? 'bg-white text-[#273273] shadow-[0_12px_30px_rgba(0,0,0,.16)]'
                    : 'text-indigo-100/65 hover:bg-white/7 hover:text-white'
                }`}
              >
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${
                  selected ? 'bg-[#EEF0FF] text-[#3949AB]' : 'bg-white/6 text-indigo-100/65 group-hover:bg-white/10'
                }`}>
                  <Icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold">{item.label}</span>
                  <span className={`mt-0.5 block text-[10px] font-medium ${selected ? 'text-[#8A91A8]' : 'text-indigo-200/35'}`}>
                    {item.hint}
                  </span>
                </span>
                <ChevronLeft size={15} className={selected ? 'text-[#3949AB]' : 'opacity-0 transition group-hover:opacity-60'} />
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-white/8 p-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-indigo-100/55 transition hover:bg-red-500/10 hover:text-red-200"
        >
          <LogOut size={17} />
          خروج از حساب
        </button>
      </div>
    </>
  );
}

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
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  async function logout() {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
      router.replace('/admin/login');
      router.refresh();
    } catch {
      toastError('خروج از حساب انجام نشد.');
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#F6F7FB] text-[#111827]">
      <div className="flex min-h-screen">
        <aside className="admin-print-hide rounded-l-2xl sticky top-0 hidden h-screen w-70 shrink-0 flex-col overflow-hidden bg-[#171D48] lg:flex">
          <SidebarContent active={active} onLogout={logout} />
        </aside>

        <div className="min-w-0 flex-1">
          <header className="admin-print-hide sticky top-0 z-30 border-b border-[#E8EAF0]/80 bg-[#F6F7FB]/88 backdrop-blur-xl">
            <div className="flex h-18 items-center justify-between px-4 sm:px-6 md:h-20 md:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  aria-label="باز کردن منو"
                  onClick={() => setDrawerOpen(true)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#E2E5EB] bg-white text-[#475467] shadow-sm lg:hidden"
                >
                  <Menu size={20} />
                </button>
                <div className="min-w-0">
                  <p className="hidden text-[10px] font-bold tracking-[.18em] text-[#9CA3AF] sm:block">AUDIOBOOK EVALUATION</p>
                  <h1 className="truncate text-lg font-black tracking-tight text-[#111827] sm:mt-1 md:text-2xl">{title}</h1>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="hidden items-center gap-2 rounded-xl border border-[#E2E5EB] bg-white px-4 py-2.5 text-xs font-bold text-[#475467] shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:inline-flex"
              >
                <LogOut size={15} />
                خروج
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-350 px-4 py-5 sm:px-6 md:px-8 md:py-8 print:max-w-none print:px-0 print:py-0">
            {children}
          </div>
        </div>
      </div>

      <div
        className={`admin-print-hide fixed inset-0 z-50 bg-[#0B0E28]/60 backdrop-blur-sm transition lg:hidden ${
          drawerOpen ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDrawerOpen(false);
        }}
      >
        <aside className={`rounded-l-2xl flex h-full w-[min(86vw,19rem)] flex-col bg-[#171D48] shadow-2xl transition-transform duration-300 ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}>
          <button
            type="button"
            aria-label="بستن منو"
            onClick={() => setDrawerOpen(false)}
            className="absolute top-5 left-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/8 text-white/65 hover:bg-white/15"
          >
            <X size={18} />
          </button>
          <SidebarContent active={active} onNavigate={() => setDrawerOpen(false)} onLogout={logout} />
        </aside>
      </div>
    </main>
  );
}
