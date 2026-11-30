"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, LogOut } from "lucide-react";
import FanCardCarousel from "@/components/FanCardCarousel";
import {
  AUDIO_ASPECTS,
  DISPLAY_CHARACTERS,
  UNKNOWN_CHARACTER,
  getVoiceCharacter,
  isUnknownCharacter,
  preferenceSummary,
} from "@/lib/characters";
import { participantEntryCta } from "@/lib/evaluation-flow";

const accents: Record<string, { tint: string; glow: string; panel: string }> = {
  Nova: {
    tint: "from-fuchsia-100 via-violet-50 to-white",
    glow: "shadow-fuchsia-200/70",
    panel: "bg-fuchsia-50 text-fuchsia-800",
  },
  Luna: {
    tint: "from-violet-100 via-indigo-50 to-white",
    glow: "shadow-violet-200/70",
    panel: "bg-violet-50 text-violet-800",
  },
  Pip: {
    tint: "from-emerald-100 via-teal-50 to-white",
    glow: "shadow-emerald-200/70",
    panel: "bg-emerald-50 text-emerald-800",
  },
  Rex: {
    tint: "from-indigo-100 via-slate-50 to-white",
    glow: "shadow-indigo-200/70",
    panel: "bg-indigo-50 text-indigo-800",
  },
  Zia: {
    tint: "from-orange-100 via-amber-50 to-white",
    glow: "shadow-orange-200/70",
    panel: "bg-orange-50 text-orange-800",
  },
  Milo: {
    tint: "from-amber-100 via-yellow-50 to-white",
    glow: "shadow-amber-200/70",
    panel: "bg-amber-50 text-amber-800",
  },
  Unknown: {
    tint: "from-slate-200 via-sky-50 to-white",
    glow: "shadow-slate-300/80",
    panel: "bg-slate-100 text-slate-700",
  },
};

export default function CharactersClient({
  userCharacter = null,
  session = null,
}: {
  userCharacter?: string | null;
  session?: { username: string; name: string } | null;
}) {
  const router = useRouter();
  const matchedCharacter = getVoiceCharacter(userCharacter);
  const hasUserCharacter = Boolean(matchedCharacter);
  const isLoggedIn = Boolean(session);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  const initialIndex = useMemo(() => {
    if (!matchedCharacter) {
      return DISPLAY_CHARACTERS.findIndex(
        (item) => item.name === UNKNOWN_CHARACTER.name,
      );
    }
    const index = DISPLAY_CHARACTERS.findIndex(
      (item) => item.name === matchedCharacter.name,
    );
    return index >= 0 ? index : 0;
  }, [matchedCharacter]);

  const [activeIndex, setActiveIndex] = useState(Math.max(0, initialIndex));
  const character = DISPLAY_CHARACTERS[activeIndex] ?? UNKNOWN_CHARACTER;
  const accent = accents[character.name] ?? accents.Unknown;
  const summary = useMemo(
    () => preferenceSummary(character.ideal),
    [character],
  );
  const mystery = isUnknownCharacter(character);
  const isUsersCharacter =
    hasUserCharacter && character.name === matchedCharacter?.name;

  const cards = useMemo(
    () =>
      DISPLAY_CHARACTERS.map((item) => {
        const isOwned =
          hasUserCharacter && item.name === matchedCharacter?.name;
        return {
          id: item.name,
          title: item.name,
          subtitle: item.desc,
          tag: isOwned
            ? "شخصیت تو"
            : item.name === UNKNOWN_CHARACTER.name
              ? "شخصیت مرموز"
              : "شخصیت صوتی",
          image: item.src,
          tintClass: accents[item.name]?.tint ?? "from-slate-100 to-white",
          glowClass: accents[item.name]?.glow ?? "",
          ownership: hasUserCharacter
            ? isOwned
              ? ("owned" as const)
              : ("other" as const)
            : undefined,
        };
      }),
    [hasUserCharacter, matchedCharacter],
  );

  return (
    <main
      dir="rtl"
      className="min-h-screen overflow-x-hidden bg-[#F7F8FA] text-[#1F2937]"
    >
      <header className="border-b border-[#EEF0F4] bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#3949AB] text-xs text-white">
              ♪
            </span>
            <span className="text-sm font-semibold">شخصیت صوتی تو</span>
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <Link
              href="/recommendations"
              className="inline-flex h-9 items-center text-sm font-medium text-[#667085] hover:text-[#3949AB]"
            >
              پیشنهاد کتاب
            </Link>
            {isLoggedIn ? (
              <>
                <span className="hidden h-9 items-center text-xs text-[#98A2B3] sm:inline-flex">
                  {session?.username}
                </span>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C9CCDC] bg-[#EEF0FF] px-3 text-xs font-bold leading-none text-[#3949AB] transition hover:bg-[#E4E7FF]"
                >
                  <LogIn size={14} className="shrink-0" />
                  ورود با حساب دیگر
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-bold leading-none text-[#667085] transition hover:bg-[#F8F9FC]"
                >
                  <LogOut size={14} className="shrink-0" />
                  خروج
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#3949AB] px-3 text-xs font-bold leading-none text-white transition hover:bg-[#303F9F]"
              >
                <LogIn size={14} className="shrink-0" />
                ورود
              </Link>
            )}
          </div>
        </div>
      </header>

      <article className="mx-auto max-w-5xl px-5 py-10">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#3949AB]">
          VOICE CHARACTERS
        </p>
        <h1 className="mt-2 text-2xl font-bold leading-snug sm:text-3xl">
          شخصیت‌های صوتی
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#4B5563]">
          {hasUserCharacter
            ? `شخصیت صوتی تو «${matchedCharacter?.name}» است؛ کارت فعال را ببین و بقیه را مقایسه کن.`
            : "شش سبک شنیداری، به‌علاوه یک شخصیت ناشناس برای وقتی که هنوز معلوم نیست صدایت به کدام‌شان نزدیک است. کارت را بکشید، روی آن بزنید یا از دکمه‌ها استفاده کنید؛ ارزیابی بعداً جای علامت سؤال را پر می‌کند."}
        </p>
        {hasUserCharacter ? (
          <Link
            href="/recommendations"
            className="mt-4 inline-flex w-full items-center justify-center rounded-2xl bg-[#FF6B5E] px-7 py-3 text-sm font-bold text-white hover:bg-[#F45F53] sm:w-auto"
          >
            مشاهده پیشنهادهای کتاب
          </Link>
        ) : (
          <Link
            href="/login"
            className="mt-4 inline-flex w-full items-center justify-center rounded-2xl bg-[#FF6B5E] px-7 py-3 text-sm font-bold text-white hover:bg-[#F45F53] sm:w-auto"
          >
            {participantEntryCta()}
          </Link>
        )}
        <section className="mt-6 rounded-[2rem] border border-[#E8EAF0] bg-white px-3 py-6 shadow-[0_12px_40px_rgba(31,41,55,0.05)] sm:px-6">
          <FanCardCarousel
            items={cards}
            activeIndex={activeIndex}
            onActiveChange={setActiveIndex}
            focusId={matchedCharacter?.name ?? UNKNOWN_CHARACTER.name}
          />
        </section>

        <section className="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-[#E8EAF0] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${character.tint}`}
              >
                {character.name}
              </span>
              {isUsersCharacter && (
                <span className="inline-flex rounded-full bg-[#3949AB] px-3 py-1 text-xs font-bold text-white">
                  شخصیت تو
                </span>
              )}
              {hasUserCharacter && !isUsersCharacter && !mystery && (
                <span className="inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-bold text-[#667085]">
                  غیرفعال
                </span>
              )}
            </div>
            <h2 className="mt-3 text-xl font-black">{character.desc}</h2>
            <p className="mt-3 text-sm leading-7 text-[#6B7280]">
              {mystery
                ? "این کارت مال وقتی است که شخصیت صوتی‌ات هنوز پیدا نشده. بعد از ارزیابی، یکی از شش شخصیت جای این علامت سؤال را می‌گیرد."
                : isUsersCharacter
                  ? "این همان شخصیت صوتی‌ای است که با سبک شنیداری تو هم‌خوان شده؛ پیشنهادهای کتاب بر اساس همین کارت ساخته می‌شوند."
                  : "این شخصیت نماینده یکی از سبک‌های صوتی پژوهش است. ویژگی‌های زیر از روی لحن، سرعت، انرژی، حالت صدا و موسیقی این کاراکتر آمده‌اند."}
            </p>
          </div>

          <div className={`rounded-3xl p-6 ${accent.panel}`}>
            {mystery ? (
              <>
                <h3 className="text-sm font-extrabold">ویژگی‌های شنیداری</h3>
                <p className="mt-4 text-sm leading-7">
                  هنوز هیچ نوار لحن، سرعت یا انرژی برای این شخصیت نداریم. اول
                  گوش بده، نظر بده، بعد این علامت سؤال تبدیل می‌شود به Nova،
                  Luna، Pip، Rex، Zia یا Milo.
                </p>
              </>
            ) : (
              <>
                <h3 className="text-sm font-extrabold">ویژگی‌های شنیداری</h3>
                <div className="mt-4 space-y-4">
                  {summary.map((aspect) => (
                    <div key={aspect.key}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-bold">{aspect.label}</span>
                        <span className="opacity-80">{aspect.leaning}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/70">
                        <div
                          className="h-full rounded-full bg-current opacity-70"
                          style={{ width: `${aspect.value}%` }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-[11px] opacity-70">
                        <span>{aspect.low}</span>
                        <span>{aspect.high}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        <p className="mt-4 text-center text-xs text-[#98A2B3]">
          {AUDIO_ASPECTS.length} ویژگی · {DISPLAY_CHARACTERS.length} شخصیت
        </p>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center rounded-2xl border border-[#E5E7EB] bg-white px-7 py-3 text-sm font-bold text-[#1F2937] sm:w-auto"
          >
            بازگشت به معرفی
          </Link>
        </div>
      </article>
    </main>
  );
}
