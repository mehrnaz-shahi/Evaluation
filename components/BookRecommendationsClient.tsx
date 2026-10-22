'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Loader2 } from 'lucide-react';

type SuggestedBook = {
  id: string;
  name: string;
  author: string | null;
  translator: string | null;
  url: string | null;
  description: string | null;
  characterName: string | null;
};

type CharacterInfo = {
  name: string;
  desc: string;
  src: string;
  tint: string;
} | null;

type Motif = 'moon' | 'maze' | 'sun' | 'waves' | 'orbit' | 'doors';

const PALETTES: [string, string, string][] = [
  ['#CBC7FF', '#7569CC', '#211A4B'],
  ['#D6B28A', '#6B4131', '#1F1716'],
  ['#F4D08A', '#B86D36', '#422414'],
  ['#FFB77A', '#EC5F45', '#541D25'],
  ['#A8DFCB', '#3B9587', '#123D3A'],
  ['#E6B5E8', '#9B4E9E', '#35143F'],
];

const MOTIFS: Motif[] = ['moon', 'maze', 'sun', 'waves', 'orbit', 'doors'];
const INKS = ['#F8F6FF', '#FFF8EF', '#FFF9EB', '#FFF7F1', '#F1FFF9', '#FFF5FF'];

function Arrow({ direction }: { direction: 'right' | 'left' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`h-4 w-4 ${direction === 'left' ? 'rotate-180' : ''}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M5 12h14M14 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CoverArt({
  name,
  author,
  number,
  colors,
  ink,
  motif,
}: {
  name: string;
  author: string | null;
  number: string;
  colors: [string, string, string];
  ink: string;
  motif: Motif;
}) {
  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: `linear-gradient(145deg, ${colors[0]}, ${colors[1]} 58%, ${colors[2]})` }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,white_0_1px,transparent_1.5px)] bg-size-[18px_18px] opacity-20" />
      {motif === 'moon' && (
        <>
          <div className="absolute top-[19%] left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-[#FFF5CE] shadow-[0_0_60px_rgba(255,245,206,.55)]" />
          <div className="absolute top-[16%] left-[55%] h-32 w-32 rounded-full bg-[#7770CA]" />
        </>
      )}
      {motif === 'maze' && (
        <div className="absolute top-[15%] left-1/2 h-44 w-44 -translate-x-1/2 rotate-45 border-12 border-double border-[#F6D5A7]/70 shadow-[inset_0_0_0_16px_rgba(31,23,22,.25)]" />
      )}
      {motif === 'sun' && (
        <>
          <div className="absolute top-[17%] left-1/2 h-32 w-32 -translate-x-1/2 rounded-full border-18 border-[#FFF0B8]/90" />
          <div className="absolute top-[10%] left-1/2 h-48 w-1 -translate-x-1/2 rotate-45 bg-[#FFF0B8]/70" />
          <div className="absolute top-[10%] left-1/2 h-48 w-1 -translate-x-1/2 -rotate-45 bg-[#FFF0B8]/70" />
        </>
      )}
      {motif === 'waves' && (
        <div className="absolute top-[10%] right-[-12%] h-64 w-64 rounded-full border-20 border-[#FFE1B5]/70 shadow-[0_0_0_22px_rgba(255,225,181,.22),0_0_0_45px_rgba(255,225,181,.14)]" />
      )}
      {motif === 'orbit' && (
        <>
          <div className="absolute top-[17%] left-1/2 h-38 w-38 -translate-x-1/2 rounded-full border border-[#E7FFF4]/80" />
          <div className="absolute top-[24%] left-1/2 h-14 w-14 -translate-x-1/2 rounded-full bg-[#E7FFF4]/85" />
          <div className="absolute top-[31%] left-[25%] h-4 w-4 rounded-full bg-[#E7FFF4]" />
        </>
      )}
      {motif === 'doors' && (
        <>
          <div className="absolute top-[13%] left-1/2 h-48 w-32 -translate-x-1/2 border-6 border-[#FCE2FD]/75" />
          <div className="absolute top-[19%] left-1/2 h-36 w-20 -translate-x-1/2 bg-[#FCE2FD]/20 shadow-[inset_18px_0_35px_rgba(255,255,255,.18)]" />
          <div className="absolute top-[34%] left-[56%] h-3 w-3 rounded-full bg-[#FCE2FD]" />
        </>
      )}

      <div
        className="absolute inset-x-7 top-7 flex items-center justify-between text-[9px] font-bold tracking-[.25em] uppercase"
        style={{ color: ink }}
      >
        <span>Audio Pick</span>
        <span>{number}</span>
      </div>
      <div className="absolute inset-x-7 bottom-8 text-right" style={{ color: ink }}>
        <h3 className="text-3xl font-black leading-tight">{name}</h3>
        {author && <p className="mt-3 text-xs font-semibold opacity-80">{author}</p>}
      </div>
    </div>
  );
}

export default function BookRecommendationsClient() {
  const [books, setBooks] = useState<SuggestedBook[]>([]);
  const [character, setCharacter] = useState<CharacterInfo>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const activeRef = useRef(activeIndex);
  activeRef.current = activeIndex;

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch('/api/recommendations');
        if (!response.ok) throw new Error('خطا در دریافت پیشنهادها.');
        const data = await response.json();
        setBooks(data.books || []);
        setCharacter(data.character || null);
        setActiveIndex(0);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selectBook = useCallback(
    (index: number, nextDirection?: 1 | -1) => {
      if (books.length === 0) return;
      const wrapped = (index + books.length) % books.length;
      if (wrapped === activeRef.current) return;
      setDirection(nextDirection ?? (wrapped > activeRef.current ? 1 : -1));
      setActiveIndex(wrapped);
    },
    [books.length],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') selectBook(activeRef.current + 1, 1);
      if (event.key === 'ArrowRight') selectBook(activeRef.current - 1, -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectBook]);

  if (loading) {
    return (
      <main dir="rtl" className="grid min-h-screen place-items-center bg-[#171D48] text-white">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin" size={28} />
          <p className="mt-4 text-sm text-white/60">در حال آماده‌سازی پیشنهادها...</p>
        </div>
      </main>
    );
  }

  if (error || books.length === 0) {
    return (
      <main dir="rtl" className="grid min-h-screen place-items-center bg-[#171D48] px-6 text-white">
        <div className="w-full max-w-md rounded-4xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur">
          <h1 className="text-xl font-black">پیشنهاد کتاب</h1>
          <p className="mt-3 text-sm leading-7 text-white/65">
            {error || 'هنوز کتاب پیشنهادی فعالی ثبت نشده است.'}
          </p>
          <Link href="/" className="mt-6 inline-flex rounded-full bg-white px-5 py-3 text-xs font-black text-black">
            بازگشت
          </Link>
        </div>
      </main>
    );
  }

  const book = books[activeIndex];
  const colors = PALETTES[activeIndex % PALETTES.length];
  const motif = MOTIFS[activeIndex % MOTIFS.length];
  const ink = INKS[activeIndex % INKS.length];
  const number = String(activeIndex + 1).padStart(2, '0');

  return (
    <main
      dir="rtl"
      className="relative min-h-screen overflow-hidden text-white transition-colors duration-700"
      style={{ backgroundColor: colors[2] }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-65 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 67% 43%, ${colors[1]}80, transparent 37%), radial-gradient(circle at 8% 85%, ${colors[0]}25, transparent 32%)`,
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-[18%] overflow-hidden whitespace-nowrap text-center text-[clamp(4rem,12vw,11rem)] font-black tracking-[-.07em] text-white/[0.045]">
        AUDIO BOOKS
      </div>

      <header className="relative z-30 border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
          <Link href="/" className="flex items-center gap-2 text-sm font-bold">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/10">♪</span>
            <span>پیشنهادهای شنیداری</span>
          </Link>
          <div className="flex items-center gap-3">
            {character && (
              <span className="hidden rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold sm:inline-flex">
                برای {character.name}
              </span>
            )}
            <Link
              href="/characters"
              className="rounded-full border border-white/15 px-4 py-2 text-xs font-bold text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              شخصیت‌ها
            </Link>
          </div>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl items-center gap-8 px-5 py-8 lg:grid-cols-[.78fr_1fr_1.05fr] lg:px-8 lg:py-5">
        <nav className="order-2 lg:order-1" aria-label="فهرست پیشنهادهای کتاب">
          <p className="mb-5 text-[10px] font-bold tracking-[.22em] text-white/45">SELECT A STORY</p>
          <div className="space-y-1">
            {books.map((item, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectBook(index)}
                  className={`group flex w-full items-center gap-3 border-b py-3 text-right transition-all duration-300 ${
                    selected ? 'border-white/50 text-white' : 'border-white/10 text-white/40 hover:border-white/25 hover:text-white/75'
                  }`}
                >
                  <span className={`text-[10px] tabular-nums ${selected ? 'text-white' : 'text-white/25'}`}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{item.name}</span>
                  <span className={`h-1.5 rounded-full bg-white transition-all ${selected ? 'w-6' : 'w-0'}`} />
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
            >
              <Arrow direction="right" />
            </button>
            <button
              type="button"
              aria-label="کتاب بعدی"
              onClick={() => selectBook(activeIndex + 1, 1)}
              className="grid h-11 w-11 place-items-center rounded-full border border-white/20 transition hover:scale-105 hover:bg-white hover:text-black"
            >
              <Arrow direction="left" />
            </button>
          </div>
        </nav>

        <div className="order-1 flex items-center justify-center lg:order-2">
          <div className="relative w-[min(72vw,340px)]">
            <div
              className="absolute inset-3 translate-x-5 translate-y-5 rotate-4 rounded-2xl border border-white/15 transition-colors duration-700"
              style={{ backgroundColor: colors[1] }}
            />
            <div
              key={book.id}
              className={`relative aspect-[.68] overflow-hidden rounded-2xl shadow-[0_40px_90px_rgba(0,0,0,.45)] ${
                direction > 0 ? 'fx-cover-in-next' : 'fx-cover-in-prev'
              }`}
            >
              <CoverArt
                name={book.name}
                author={book.author}
                number={number}
                colors={colors}
                ink={ink}
                motif={motif}
              />
            </div>
            {/* {character && (
              <div className="absolute left-1/2 bottom-7 hidden rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-[9px] font-bold tracking-[.18em] text-white/70 backdrop-blur sm:block">
                FOR {character.name.toUpperCase()}
              </div>
            )} */}
          </div>
        </div>

        <article key={`${book.id}-details`} className="order-3 fx-details-in">
          <div className="flex items-center gap-3 text-[10px] font-bold tracking-[.2em] text-white/50">
            <span>{book.characterName || character?.name || 'پیشنهاد عمومی'}</span>
            {book.translator && (
              <>
                <span className="h-px w-10 bg-white/25" />
                <span>مترجم: {book.translator}</span>
              </>
            )}
          </div>
          <h1 className="mt-5 max-w-xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            {book.name}
          </h1>
          {book.author && <p className="mt-2 text-sm font-bold text-white/55">{book.author}</p>}
          {book.description && (
            <p className="mt-7 max-w-lg text-sm leading-8 text-white/70">{book.description}</p>
          )}

          <dl className="mt-8 grid max-w-lg grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
              <dt className="text-white/40">نویسنده</dt>
              <dd className="mt-1.5 font-bold text-white/85">{book.author || '—'}</dd>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
              <dt className="text-white/40">مترجم</dt>
              <dd className="mt-1.5 font-bold text-white/85">{book.translator || '—'}</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {book.url ? (
              <a
                href={book.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 text-xs font-black text-black transition hover:scale-[1.03]"
              >
                مشاهده کتاب
                <ExternalLink size={14} />
              </a>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-xs font-black text-white transition hover:bg-white/15"
              >
                پیدا کردن پیشنهاد من
                <Arrow direction="left" />
              </Link>
            )}
            <span className="text-[10px] text-white/35">
              {number} / {String(books.length).padStart(2, '0')}
            </span>
          </div>
        </article>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 h-1 bg-white/10">
        <div
          className="h-full bg-white transition-[width] duration-700 ease-out"
          style={{ width: `${((activeIndex + 1) / books.length) * 100}%` }}
        />
      </div>

      <style jsx global>{`
        @keyframes fxCoverNext {
          from { opacity: 0; transform: translate3d(60px, 18px, 0) scale(.92) rotate(3deg); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1) rotate(0); }
        }
        @keyframes fxCoverPrev {
          from { opacity: 0; transform: translate3d(-60px, -18px, 0) scale(.92) rotate(-3deg); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1) rotate(0); }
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
