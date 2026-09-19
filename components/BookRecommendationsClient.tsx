"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

type Book = {
  id: string;
  title: string;
  englishTitle: string;
  author: string;
  narrator: string;
  genre: string;
  duration: string;
  character: string;
  summary: string;
  reason: string;
  number: string;
  colors: [string, string, string];
  ink: string;
  motif: "moon" | "maze" | "sun" | "waves" | "orbit" | "doors";
};

const BOOKS: Book[] = [
  {
    id: "midnight-library",
    title: "کتابخانه نیمه‌شب",
    englishTitle: "The Midnight Library",
    author: "مت هیگ",
    narrator: "روایت آرام و احساسی",
    genre: "داستانی · فانتزی",
    duration: "۸ ساعت و ۴۲ دقیقه",
    character: "Luna",
    summary:
      "میان زندگی و مرگ، کتابخانه‌ای هست که هر کتاب آن فرصتی برای امتحان‌کردن یک زندگی دیگر است.",
    reason: "برای شنونده‌ای که روایت‌های لطیف، درون‌نگر و امیدبخش را دوست دارد.",
    number: "01",
    colors: ["#CBC7FF", "#7569CC", "#211A4B"],
    ink: "#F8F6FF",
    motif: "moon",
  },
  {
    id: "symphony-of-the-dead",
    title: "سمفونی مردگان",
    englishTitle: "Symphony of the Dead",
    author: "عباس معروفی",
    narrator: "روایت عمیق و نمایشی",
    genre: "ادبی · درام",
    duration: "۹ ساعت و ۱۸ دقیقه",
    character: "Rex",
    summary:
      "روایتی چندصدایی از یک خانواده، حسادت، سرنوشت و شهری سرد که آرام‌آرام شخصیت‌ها را در خود فرو می‌برد.",
    reason: "برای دوست‌داران روایت‌های جدی، چندلایه و صداهای مقتدر.",
    number: "02",
    colors: ["#D6B28A", "#6B4131", "#1F1716"],
    ink: "#FFF8EF",
    motif: "maze",
  },
  {
    id: "a-man-called-ove",
    title: "مردی به نام اُوه",
    englishTitle: "A Man Called Ove",
    author: "فردریک بکمن",
    narrator: "روایت گرم و صمیمی",
    genre: "داستانی · طنز",
    duration: "۱۰ ساعت و ۵ دقیقه",
    character: "Milo",
    summary:
      "پیرمردی سخت‌گیر با ورود همسایه‌های تازه، دوباره با دوستی، خنده و معنای زندگی روبه‌رو می‌شود.",
    reason: "برای لحظه‌هایی که یک صدای گرم و داستانی انسانی لازم داری.",
    number: "03",
    colors: ["#F4D08A", "#B86D36", "#422414"],
    ink: "#FFF9EB",
    motif: "sun",
  },
  {
    id: "the-part-about-the-whole",
    title: "جزء از کل",
    englishTitle: "A Fraction of the Whole",
    author: "استیو تولتز",
    narrator: "روایت پرتحرک و بازیگوش",
    genre: "داستانی · طنز سیاه",
    duration: "۲۳ ساعت و ۳۱ دقیقه",
    character: "Zia",
    summary:
      "ماجرایی بلند، غیرقابل‌پیش‌بینی و سرشار از ایده‌های عجیب درباره پدر، پسر و جهانی که هیچ‌وقت منطقی نیست.",
    reason: "برای ذهن‌های پرانرژی که از پیچش داستان و شوخی‌های تیز لذت می‌برند.",
    number: "04",
    colors: ["#FFB77A", "#EC5F45", "#541D25"],
    ink: "#FFF7F1",
    motif: "waves",
  },
  {
    id: "man-search-for-meaning",
    title: "انسان در جست‌وجوی معنا",
    englishTitle: "Man's Search for Meaning",
    author: "ویکتور فرانکل",
    narrator: "روایت روشن و متفکرانه",
    genre: "روان‌شناسی · زندگی‌نامه",
    duration: "۵ ساعت و ۱۲ دقیقه",
    character: "Pip",
    summary:
      "تجربه‌ای انسانی و تأملی درباره تاب‌آوری، آزادی درونی و پیدا کردن معنا حتی در دشوارترین شرایط.",
    reason: "برای شنونده‌ای که بیان طبیعی، شفاف و بی‌اغراق را ترجیح می‌دهد.",
    number: "05",
    colors: ["#A8DFCB", "#3B9587", "#123D3A"],
    ink: "#F1FFF9",
    motif: "orbit",
  },
  {
    id: "the-forty-rules",
    title: "ملت عشق",
    englishTitle: "The Forty Rules of Love",
    author: "الیف شافاک",
    narrator: "روایت سینمایی و چندصدایی",
    genre: "تاریخی · عاشقانه",
    duration: "۱۴ ساعت و ۲۶ دقیقه",
    character: "Nova",
    summary:
      "دو خط زمانی، دو روایت عشق و سفری میان زندگی امروز و دیدار شمس و مولانا.",
    reason: "برای کسانی که فضای موسیقایی، شخصیت‌های متعدد و اجرای نمایشی را می‌پسندند.",
    number: "06",
    colors: ["#E6B5E8", "#9B4E9E", "#35143F"],
    ink: "#FFF5FF",
    motif: "doors",
  },
];

function Arrow({ direction }: { direction: "right" | "left" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`h-4 w-4 ${direction === "left" ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M5 12h14M14 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor">
      <path d="M5 9v6h4l5 4V5L9 9H5Z" strokeWidth="1.8" strokeLinejoin="round" />
      {muted ? (
        <path d="m18 9 4 6m0-6-4 6" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M17 9.5a4 4 0 0 1 0 5M19.5 7a7 7 0 0 1 0 10" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}

function CoverArt({ book }: { book: Book }) {
  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: `linear-gradient(145deg, ${book.colors[0]}, ${book.colors[1]} 58%, ${book.colors[2]})` }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,white_0_1px,transparent_1.5px)] bg-size-[18px_18px] opacity-20" />
      {book.motif === "moon" && (
        <>
          <div className="absolute top-[19%] left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-[#FFF5CE] shadow-[0_0_60px_rgba(255,245,206,.55)]" />
          <div className="absolute top-[16%] left-[55%] h-32 w-32 rounded-full bg-[#7770CA]" />
        </>
      )}
      {book.motif === "maze" && (
        <div className="absolute top-[15%] left-1/2 h-44 w-44 -translate-x-1/2 rotate-45 border-12 border-double border-[#F6D5A7]/70 shadow-[inset_0_0_0_16px_rgba(31,23,22,.25)]" />
      )}
      {book.motif === "sun" && (
        <>
          <div className="absolute top-[17%] left-1/2 h-32 w-32 -translate-x-1/2 rounded-full border-18 border-[#FFF0B8]/90" />
          <div className="absolute top-[10%] left-1/2 h-48 w-1 -translate-x-1/2 rotate-45 bg-[#FFF0B8]/70" />
          <div className="absolute top-[10%] left-1/2 h-48 w-1 -translate-x-1/2 -rotate-45 bg-[#FFF0B8]/70" />
        </>
      )}
      {book.motif === "waves" && (
        <div className="absolute top-[10%] right-[-12%] h-64 w-64 rounded-full border-20 border-[#FFE1B5]/70 shadow-[0_0_0_22px_rgba(255,225,181,.22),0_0_0_45px_rgba(255,225,181,.14)]" />
      )}
      {book.motif === "orbit" && (
        <>
          <div className="absolute top-[17%] left-1/2 h-38 w-38 -translate-x-1/2 rounded-full border border-[#E7FFF4]/80" />
          <div className="absolute top-[24%] left-1/2 h-14 w-14 -translate-x-1/2 rounded-full bg-[#E7FFF4]/85" />
          <div className="absolute top-[31%] left-[25%] h-4 w-4 rounded-full bg-[#E7FFF4]" />
        </>
      )}
      {book.motif === "doors" && (
        <>
          <div className="absolute top-[13%] left-1/2 h-48 w-32 -translate-x-1/2 border-6 border-[#FCE2FD]/75" />
          <div className="absolute top-[19%] left-1/2 h-36 w-20 -translate-x-1/2 bg-[#FCE2FD]/20 shadow-[inset_18px_0_35px_rgba(255,255,255,.18)]" />
          <div className="absolute top-[34%] left-[56%] h-3 w-3 rounded-full bg-[#FCE2FD]" />
        </>
      )}

      <div className="absolute inset-x-7 top-7 flex items-center justify-between text-[9px] font-bold tracking-[.25em] uppercase" style={{ color: book.ink }}>
        <span>Audio Pick</span>
        <span>{book.number}</span>
      </div>
      <div className="absolute inset-x-7 bottom-8 text-right" style={{ color: book.ink }}>
        <p className="text-[10px] tracking-[.22em] opacity-70">{book.englishTitle}</p>
        <h3 className="mt-2 text-3xl font-black leading-tight">{book.title}</h3>
        <p className="mt-3 text-xs font-semibold opacity-80">{book.author}</p>
      </div>
    </div>
  );
}

export default function BookRecommendationsClient() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [direction, setDirection] = useState<1 | -1>(1);
  const audioRef = useRef<AudioContext | null>(null);
  const activeRef = useRef(activeIndex);
  activeRef.current = activeIndex;
  const book = BOOKS[activeIndex];

  const playTone = useCallback(
    (kind: "hover" | "click" | "transition") => {
      if (!soundEnabled || typeof window === "undefined") return;
      const AudioContextClass = window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      const context = audioRef.current ?? new AudioContextClass();
      audioRef.current = context;
      if (context.state === "suspended") void context.resume();

      const now = context.currentTime;
      const gain = context.createGain();
      const oscillator = context.createOscillator();
      const config =
        kind === "hover"
          ? { from: 420, to: 510, volume: 0.6, duration: 0.045, wave: "sine" as OscillatorType }
          : kind === "click"
            ? { from: 210, to: 105, volume: 0.6, duration: 0.11, wave: "triangle" as OscillatorType }
            : { from: 320, to: 610, volume: 0.6, duration: 0.13, wave: "sine" as OscillatorType };

      oscillator.type = config.wave;
      oscillator.frequency.setValueAtTime(config.from, now);
      oscillator.frequency.exponentialRampToValueAtTime(config.to, now + config.duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(config.volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + config.duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + config.duration + 0.01);
    },
    [soundEnabled],
  );

  const selectBook = useCallback(
    (index: number, nextDirection?: 1 | -1) => {
      const wrapped = (index + BOOKS.length) % BOOKS.length;
      if (wrapped === activeRef.current) return;
      setDirection(nextDirection ?? (wrapped > activeRef.current ? 1 : -1));
      setActiveIndex(wrapped);
      playTone("transition");
    },
    [playTone],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") selectBook(activeRef.current + 1, 1);
      if (event.key === "ArrowRight") selectBook(activeRef.current - 1, -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectBook]);

  useEffect(() => {
    return () => {
      void audioRef.current?.close();
    };
  }, []);

  function interactiveSound(kind: "hover" | "click") {
    return {
      onMouseEnter: () => playTone("hover"),
      onPointerDown: () => playTone(kind),
    };
  }

  return (
    <main
      dir="rtl"
      className="relative min-h-screen overflow-hidden text-white transition-colors duration-700"
      style={{ backgroundColor: book.colors[2] }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-65 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 67% 43%, ${book.colors[1]}80, transparent 37%), radial-gradient(circle at 8% 85%, ${book.colors[0]}25, transparent 32%)`,
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-[18%] overflow-hidden whitespace-nowrap text-center text-[clamp(4rem,12vw,11rem)] font-black tracking-[-.07em] text-white/4.5">
        AUDIO BOOKS
      </div>

      <header className="relative z-30 border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-bold"
            onMouseEnter={() => playTone("hover")}
            onPointerDown={() => playTone("click")}
          >
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/10">♪</span>
            <span>پیشنهادهای شنیداری</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/characters"
              className="rounded-full border border-white/15 px-4 py-2 text-xs font-bold text-white/70 transition hover:bg-white/10 hover:text-white"
              {...interactiveSound("click")}
            >
              شخصیت‌ها
            </Link>
            <button
              type="button"
              aria-label={soundEnabled ? "قطع صدای رابط" : "فعال‌کردن صدای رابط"}
              aria-pressed={soundEnabled}
              onClick={() => {
                playTone("click");
                setSoundEnabled((enabled) => !enabled);
              }}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <SoundIcon muted={!soundEnabled} />
            </button>
          </div>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl items-center gap-8 px-5 py-8 lg:grid-cols-[.78fr_1fr_1.05fr] lg:px-8 lg:py-5">
        <nav className="order-2 lg:order-1" aria-label="فهرست پیشنهادهای کتاب">
          <p className="mb-5 text-[10px] font-bold tracking-[.22em] text-white/45">SELECT A STORY</p>
          <div className="space-y-1">
            {BOOKS.map((item, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectBook(index)}
                  onMouseEnter={() => playTone("hover")}
                  onPointerDown={() => playTone("click")}
                  className={`group flex w-full items-center gap-3 border-b py-3 text-right transition-all duration-300 ${
                    selected ? "border-white/50 text-white" : "border-white/10 text-white/40 hover:border-white/25 hover:text-white/75"
                  }`}
                >
                  <span className={`text-[10px] tabular-nums transition ${selected ? "text-white" : "text-white/25"}`}>
                    {item.number}
                  </span>
                  <span className={`min-w-0 flex-1 truncate text-sm font-bold transition-transform ${selected ? "translate-x-0" : "group-hover:-translate-x-1"}`}>
                    {item.title}
                  </span>
                  <span className={`h-1.5 rounded-full bg-white transition-all ${selected ? "w-6" : "w-0"}`} />
                </button>
              );
            })}
          </div>
          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              aria-label="کتاب قبلی"
              onClick={() => selectBook(activeIndex - 1, -1)}
              className="grid h-11 w-11 place-items-center rounded-full border border-white/20 transition hover:scale-105 hover:bg-white hover:text-black"
              {...interactiveSound("click")}
            >
              <Arrow direction="right" />
            </button>
            <button
              type="button"
              aria-label="کتاب بعدی"
              onClick={() => selectBook(activeIndex + 1, 1)}
              className="grid h-11 w-11 place-items-center rounded-full border border-white/20 transition hover:scale-105 hover:bg-white hover:text-black"
              {...interactiveSound("click")}
            >
              <Arrow direction="left" />
            </button>
          </div>
        </nav>

        <div className="order-1 flex items-center justify-center lg:order-2">
          <div className="relative w-[min(72vw,340px)]">
            <div
              className="absolute inset-3 translate-x-5 translate-y-5 rotate-4 rounded-2xl border border-white/15 transition-colors duration-700"
              style={{ backgroundColor: book.colors[1] }}
            />
            <div
              key={book.id}
              className={`relative aspect-[.68] overflow-hidden rounded-2xl shadow-[0_40px_90px_rgba(0,0,0,.45)] ${
                direction > 0 ? "fx-cover-in-next" : "fx-cover-in-prev"
              }`}
            >
              <CoverArt book={book} />
            </div>
            <div className="absolute -right-6 bottom-7 hidden rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-[9px] font-bold tracking-[.18em] text-white/70 backdrop-blur sm:block">
              FOR {book.character.toUpperCase()}
            </div>
          </div>
        </div>

        <article key={`${book.id}-details`} className="order-3 fx-details-in">
          <div className="flex items-center gap-3 text-[10px] font-bold tracking-[.2em] text-white/50">
            <span>{book.genre}</span>
            <span className="h-px w-10 bg-white/25" />
            <span>{book.duration}</span>
          </div>
          <h1 className="mt-5 max-w-xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            {book.title}
          </h1>
          <p className="mt-2 text-sm font-bold text-white/55">{book.author}</p>
          <p className="mt-7 max-w-lg text-sm leading-8 text-white/70">{book.summary}</p>

          <div className="mt-7 max-w-lg border-r-2 border-white/30 pr-4">
            <p className="text-[10px] font-bold tracking-[.15em] text-white/40">چرا این پیشنهاد؟</p>
            <p className="mt-2 text-sm leading-7 text-white/80">{book.reason}</p>
          </div>

          <dl className="mt-8 grid max-w-lg grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-white/10 bg-white/5.5 p-4 backdrop-blur">
              <dt className="text-white/40">سبک اجرا</dt>
              <dd className="mt-1.5 font-bold text-white/85">{book.narrator}</dd>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5.5 p-4 backdrop-blur">
              <dt className="text-white/40">مناسب شخصیت</dt>
              <dd className="mt-1.5 font-bold text-white/85">{book.character}</dd>
            </div>
          </dl>

          <div className="mt-8 flex items-center gap-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 text-xs font-black text-black transition hover:scale-[1.03]"
              {...interactiveSound("click")}
            >
              پیدا کردن پیشنهاد من
              <Arrow direction="left" />
            </Link>
            <span className="text-[10px] text-white/35">
              {String(activeIndex + 1).padStart(2, "0")} / {String(BOOKS.length).padStart(2, "0")}
            </span>
          </div>
        </article>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 h-1 bg-white/10">
        <div
          className="h-full bg-white transition-[width] duration-700 ease-out"
          style={{ width: `${((activeIndex + 1) / BOOKS.length) * 100}%` }}
        />
      </div>

      <style jsx global>{`
        @keyframes fxCoverNext {
          from { opacity: 0; transform: translate3d(60px, 18px, 0) scale(.92) rotate(3deg); clip-path: inset(0 0 100% 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1) rotate(0); clip-path: inset(0 0 0 0); }
        }
        @keyframes fxCoverPrev {
          from { opacity: 0; transform: translate3d(-60px, -18px, 0) scale(.92) rotate(-3deg); clip-path: inset(100% 0 0 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1) rotate(0); clip-path: inset(0 0 0 0); }
        }
        @keyframes fxDetails {
          from { opacity: 0; transform: translate3d(0, 24px, 0); filter: blur(6px); }
          to { opacity: 1; transform: translate3d(0, 0, 0); filter: blur(0); }
        }
        .fx-cover-in-next { animation: fxCoverNext .72s cubic-bezier(.16, 1, .3, 1) both; }
        .fx-cover-in-prev { animation: fxCoverPrev .72s cubic-bezier(.16, 1, .3, 1) both; }
        .fx-details-in { animation: fxDetails .58s .08s cubic-bezier(.16, 1, .3, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .fx-cover-in-next, .fx-cover-in-prev, .fx-details-in { animation: none; }
        }
      `}</style>
    </main>
  );
}
