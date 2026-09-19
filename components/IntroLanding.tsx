import Image from "next/image";
import Link from "next/link";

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
              ورود / ثبت‌نام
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
          در این پژوهش، چند نمونه کوتاه از کتاب‌های صوتی را می‌شنوی و درباره‌ی
          ویژگی‌هایی مثل{" "}
          <strong className="font-semibold text-[#3949AB]">
            لحن، سرعت، انرژی، حالت صدا و موسیقی
          </strong>{" "}
          نظر می‌دهی.
        </p>
        <p className="mt-6 rounded-2xl bg-[#EEF0FF] px-4 py-3 text-sm leading-7 text-[#3949AB]">
          در پایان،{" "}
          <strong className="font-semibold">شخصیت صوتی شما مشخص می‌شود</strong>{" "}
          و یک خلاصه کوتاه از سلیقه‌ی شنیداری‌تان، به همراه{" "}
          <strong className="font-semibold">
            یک پیشنهاد کتاب صوتی متناسب با آن
          </strong>{" "}
          برایتان ارسال خواهد شد.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 h-full">
          <section className="rounded-2xl border border-[#E8EAF0] bg-white p-4 shadow flex flex-col h-full">
            <span className="text-[11px] font-semibold text-[#3949AB]">
              مرحله اول
            </span>
            <h2 className="mt-1 text-sm font-bold">گوش بده و حس کن</h2>
            <p className="mt-2 text-sm leading-7 text-[#6B7280]">
              به نمونه‌های صوتی گوش دهید و تجربه‌ی شنیداری خود را ثبت کنید.
            </p>
            <Link
              href="/login"
              className="mt-auto inline-flex w-full items-center justify-center rounded-xl bg-[#FF6B5E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#F45F53]"
            >
              ورود
            </Link>
          </section>
          <section
            aria-disabled="true"
            className="relative flex h-full flex-col rounded-2xl border border-[#E8EAF0] bg-white p-4 shadow"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#FF6B5E]">
                مرحله دوم
              </span>
              <span className="rounded-full bg-[#FFF1EE] px-2 py-0.5 text-[10px] font-bold text-[#FF6B5E]">
                به‌زودی
              </span>
            </div>
            <h2 className="mt-1 text-sm font-bold">صدای خاص برای تو، نسخه شخصی</h2>
            <p className="mt-2 text-sm leading-7 text-[#6B7280]">
              با استفاده از ترجیحات مرحله اول، نمونه‌های صوتی{" "}
                شخصی‌سازی‌شده
              برای شما آماده می‌شود و از شما می‌خواهیم آن‌ها را ارزیابی کنید.
            </p>
            <p className="mt-2 rounded-xl border border-[#FFE3DE] bg-[#FFF7F6] px-3 py-2 text-center text-xs font-bold leading-6 text-[#C2410C]">
              این مرحله وجود دارد، اما فعلاً فعال نیست.
            </p>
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

        {/* <section className="mt-12 rounded-2xl bg-[#101A4C] px-5 py-6 text-center text-white">
          <p className="text-base font-bold">
            آماده‌اید شخصیت صوتی خودتان را پیدا کنید؟
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex rounded-xl bg-[#FF6B5E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#F45F53]"
          >
            شروع کنید
          </Link>
        </section> */}
      </article>
    </main>
  );
}
