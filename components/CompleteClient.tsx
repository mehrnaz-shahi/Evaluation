"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ByeLottie from "./ByeLottie";

export default function CompleteClient() {
  const router = useRouter();
  const [showLottie, setShowLottie] = useState(true);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="relative min-h-screen flex items-center justify-center px-6">
      {showLottie && (
        <ByeLottie
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-72"
          onComplete={() => setShowLottie(false)}
        />
      )}
      <div className="soft-shadow max-w-xl rounded-[2rem] bg-white p-10 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center text-center rounded-full bg-[#3949AB]/10 text-4xl text-[#3949AB]">
        &#10084;
        </div>
        <h1 className="mt-6 text-3xl font-bold">ممنون از وقتی که گذاشتید </h1>
        <p className="mt-4 leading-8 text-[#6B7280]">
          ارزیابی شما ثبت شد. اگر بخواهید می‌توانید به نظرسنجی برگردید و
          پاسخ‌هایتان را ببینید یا اصلاح کنید.

        </p>
        <p className="mt-4 leading-8 text-[#6B7280]">
          داده‌های شما در این مرحله برای مدل‌سازی سلیقه صوتی شما استفاده شده است.
          حالا می‌توانید مرحله دوم را شروع کنید و نمونه‌های شخصی‌سازی‌شده را ارزیابی کنید.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <Link
            href="/evaluate/stage-2"
            className="inline-flex justify-center rounded-2xl bg-[#3949AB] px-7 py-3 font-bold text-white"
          >
            شروع مرحله دوم
          </Link>
          <Link
            href="/evaluate?start=0"
            className="inline-flex justify-center rounded-2xl border border-[#E5E7EB] px-7 py-3 font-bold text-[#1F2937]"
          >
            بازگشت به ارزیابی
          </Link>
          <button
            onClick={logout}
            className="inline-flex justify-center rounded-2xl border border-[#E5E7EB] px-7 py-3 font-bold text-[#1F2937]"
          >
            خروج
          </button>
        </div>
      </div>
    </main>
  );
}
