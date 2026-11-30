import Image from "next/image";
import Link from "next/link";
import {
  SIGNUP_OPEN,
  STAGE1_OPEN,
  STAGE2_OPEN,
  participantEntryCta,
} from "@/lib/evaluation-flow";

const characters = [
  { name: "Milo", desc: "گرم و آرام", tint: "bg-amber-50 text-amber-800" },
  {
    name: "Zia",
    desc: "پرانرژی و سرزنده",
    tint: "bg-orange-50 text-orange-800",
  },
  { name: "Luna", desc: "لطیف و احساسی", tint: "bg-violet-50 text-violet-800" },
  { name: "Rex", desc: "عمیق و مقتدر", tint: "bg-indigo-50 text-indigo-800" },
  {
    name: "Pip",
    desc: "طبیعی و صمیمی",
    tint: "bg-emerald-50 text-emerald-800",
  },
  {
    name: "Nova",
    desc: "نمایشی و سینمایی",
    tint: "bg-fuchsia-50 text-fuchsia-800",
  },
  {
    name: "Unknown",
    desc: "هنوز کشف نشده",
    tint: "bg-slate-100 text-slate-700",
  },
];

export default function IntroLanding() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F7F8FA] text-[#1F2937]">
      <header className="border-b border-[#EEF0F4] bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#3949AB] text-xs text-white">
              ♪
            </span>
            <span className="text-sm font-semibold">شخصیت صوتی تو</span>
          </div>
          <Link
            href="/login"
            className="text-sm font-medium text-[#3949AB] hover:underline"
          >
            ورود
          </Link>
        </div>
      </header>

      <article className="mx-auto max-w-2xl px-5 py-10">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#3949AB]">
          FIND YOUR VOICE
        </p>
        <h1 className="mt-2 text-2xl font-bold leading-snug">
          صدای مورد علاقه‌ات را پیدا کن
        </h1>
        <p className="mt-4 text-sm leading-7 text-[#4B5563]">
          اگر قرار بود یک کتاب صوتی دقیقاً با سلیقه‌ی صوتی تو ساخته شود، دوست
          داشتی چه صدایی داشته باشد؟
        </p>
        <p className="mt-4 text-sm leading-7 text-[#4B5563]">
          {STAGE1_OPEN
            ? "در مرحله اول چند نمونه صوتی را گوش می‌دهید و امتیاز می‌دهید. سپس در مرحله دوم نمونه‌های شخصی‌سازی‌شده را ارزیابی می‌کنید و شخصیت صوتی خود را می‌بینید."
            : "مرحله اول پژوهش به پایان رسیده است. حالا در مرحله دوم، نمونه‌های شخصی‌سازی‌شده را ارزیابی می‌کنید و شخصیت صوتی خود را می‌بینید."}
        </p>
        <div className="mt-6 rounded-2xl bg-[#EEF0FF] px-4 py-3">
          <p className="text-sm leading-7 text-[#3949AB]">
            در پایان،{" "}
            <strong className="font-semibold">شخصیت صوتی شما مشخص می‌شود</strong>{" "}
            و{" "}
            <strong className="font-semibold">
              پیشنهاد کتاب صوتی متناسب با آن
            </strong>{" "}
            برایتان آماده خواهد شد.
          </p>
          <Link
            href="/characters"
            className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#3949AB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#303F9F]"
          >
            مشاهده اطلاعات کلیه شخصیت ها
          </Link>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 h-full">
          <section
            aria-disabled={!STAGE1_OPEN}
            className={`relative flex h-full flex-col rounded-2xl border p-4 shadow ${
              STAGE1_OPEN
                ? "border-[#C9CCDC] bg-white"
                : "border-[#E8EAF0] bg-[#F8F9FC] opacity-80"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-semibold ${
                  STAGE1_OPEN ? "text-[#3949AB]" : "text-[#98A2B3]"
                }`}
              >
                مرحله اول
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  STAGE1_OPEN
                    ? "bg-[#EEF0FF] text-[#3949AB]"
                    : "bg-[#EEF0F4] text-[#667085]"
                }`}
              >
                {STAGE1_OPEN ? "فعال" : "بسته شده"}
              </span>
            </div>
            <h2
              className={`mt-1 text-sm font-bold ${
                STAGE1_OPEN ? "text-[#1F2937]" : "text-[#667085]"
              }`}
            >
              گوش بده و حس کن
            </h2>
            <p
              className={`mt-2 text-sm leading-7 ${
                STAGE1_OPEN ? "text-[#6B7280]" : "text-[#98A2B3]"
              }`}
            >
              {STAGE1_OPEN
                ? "نمونه‌های عمومی را گوش دهید، امتیاز بدهید و نظر خود را بنویسید یا ضبط کنید."
                : "ارزیابی نمونه‌های عمومی مرحله اول به پایان رسیده و دیگر فعال نیست."}
            </p>
            {STAGE1_OPEN ? (
              <Link
                href="/login"
                className="mt-auto inline-flex w-full items-center justify-center rounded-xl bg-[#3949AB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2E3A8C]"
              >
                {participantEntryCta()}
              </Link>
            ) : (
              <p className="mt-auto rounded-xl border border-[#E8EAF0] bg-white px-3 py-2 text-center text-xs font-bold leading-6 text-[#667085]">
                {SIGNUP_OPEN
                  ? "ثبت‌نام فعال است؛ مرحله اول فعلاً بسته است."
                  : "ثبت‌نام و مرحله اول غیرفعال است."}
              </p>
            )}
          </section>
          <section
            className={`relative flex h-full flex-col rounded-2xl border p-4 shadow ${
              STAGE2_OPEN
                ? "border-[#C9CCDC] bg-white"
                : "border-[#E8EAF0] bg-[#F8F9FC] opacity-80"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-semibold ${
                  STAGE2_OPEN ? "text-[#3949AB]" : "text-[#98A2B3]"
                }`}
              >
                مرحله دوم
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  STAGE2_OPEN
                    ? "bg-[#EEF0FF] text-[#3949AB]"
                    : "bg-[#EEF0F4] text-[#667085]"
                }`}
              >
                {STAGE2_OPEN ? "فعال" : "بسته شده"}
              </span>
            </div>
            <h2
              className={`mt-1 text-sm font-bold ${
                STAGE2_OPEN ? "text-[#1F2937]" : "text-[#667085]"
              }`}
            >
              صدای خاص برای تو، نسخه شخصی
            </h2>
            <p
              className={`mt-2 text-sm leading-7 ${
                STAGE2_OPEN ? "text-[#6B7280]" : "text-[#98A2B3]"
              }`}
            >
              با ترجیحات مرحله اول، نمونه‌های صوتی شخصی‌سازی‌شده را ارزیابی کنید
              و شخصیت صوتی خود را ببینید.
            </p>
            {STAGE2_OPEN ? (
              <Link
                href="/login"
                className="mt-auto inline-flex w-full items-center justify-center rounded-xl bg-[#FF6B5E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#F45F53]"
              >
                ورود به مرحله دوم
              </Link>
            ) : (
              <p className="mt-auto rounded-xl border border-[#E8EAF0] bg-white px-3 py-2 text-center text-xs font-bold leading-6 text-[#667085]">
                مرحله دوم فعلاً غیرفعال است.
              </p>
            )}
          </section>
        </div>

        <section className="mt-12">
          <h2 className="text-lg font-bold text-[#1b4886]">۶ شخصیت صوتی</h2>
          <p className="mt-2 text-sm leading-7 text-[#4B5563]">
            در این مسیر، ۶ شخصیت صوتی داریم که هرکدام نماینده‌ی یک سبک شنیداری
            متفاوت هستند. لازم نیست از قبل بدانید کدام شخصیت به شما نزدیک‌تر
            است. انتخاب‌ها و نظرهای شما در طول ارزیابی کمک می‌کنند{" "}
            <strong className="font-semibold text-[#1F2937]">
              شخصیت صوتی شما را پیدا کنیم.
            </strong>
          </p>

          <div className="mt-5 overflow-hidden rounded-2xl border border-[#E8EAF0] bg-white shadow-[0_8px_24px_rgba(31,41,55,0.05)]">
            <Image
              src="/images/characters/all.jpeg"
              alt="شش شخصیت صوتی: Milo، Zia، Luna، Rex، Pip و Nova"
              width={900}
              height={1200}
              className="h-auto w-full object-contain"
              priority
            />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {characters.map((character) => (
              <article
                key={character.name}
                className="rounded-xl border border-[#E8EAF0] bg-white p-4 px-3"
              >
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${character.tint}`}
                >
                  {character.name}
                </span>
                <p className="text-xs text-[#4B5563] mt-3">{character.desc}</p>
              </article>
            ))}
          </div>
        </section>
      </article>
    </main>
  );
}
