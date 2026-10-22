"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  AudioLines,
  Check,
  Crown,
  Headphones,
  LogOut,
  MessageSquareText,
  SlidersHorizontal,
  Sparkles,
  Star,
  UserRound,
  WandSparkles,
} from "lucide-react";
import { genderLabel } from "@/lib/profile";
import {
  UNKNOWN_CHARACTER,
  type AspectKey,
  type AspectValues,
  isUnknownCharacter,
} from "@/lib/characters";
import { toastError, toastSuccess } from "@/components/ToastHost";

type Track = {
  id: string;
  title: string;
  author: string | null;
  narrator: string | null;
  audioUrl: string;
  tier: "free" | "premium";
};

type CompareGroup = {
  id: string;
  title: string;
  author: string | null;
  free: Track;
  premium: Track;
};

type SampleScores = {
  music: number;
  narrator: number;
  narrative: number;
};

type SavedEvaluation = {
  groupId: string;
  preferredTier: "free" | "premium";
  comment: string;
  free: SampleScores;
  premium: SampleScores;
};

type Result = {
  profile: {
    name: string;
    username: string;
    publicId: string;
    age: number | null;
    audiobooksListened: number | null;
    favoriteGenre: string | null;
    gender: string | null;
    genderLabel: string;
  };
  preference: AspectValues;
  preferenceSummary: {
    key: AspectKey;
    label: string;
    low: string;
    high: string;
    value: number;
    leaning: string;
  }[];
  character: { name: string; src: string; desc: string; tint: string } | null;
};

const ratingLabels = ["", "خیلی ضعیف", "ضعیف", "متوسط", "خوب", "عالی"];

const SCORE_FIELDS: { key: keyof SampleScores; label: string }[] = [
  { key: "music", label: "موسیقی" },
  { key: "narrator", label: "راوی" },
  { key: "narrative", label: "لحن و دیگر ویژگی‌های روایی" },
];

function emptyScores(): SampleScores {
  return { music: 0, narrator: 0, narrative: 0 };
}

function scoresComplete(scores: SampleScores) {
  return SCORE_FIELDS.every(({ key }) => scores[key] >= 1 && scores[key] <= 5);
}

function StarRow({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center gap-1" dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= value;
        return (
          <button
            key={n}
            type="button"
            aria-label={`${n} از ۵`}
            onClick={() => onChange(n)}
            className="grid h-8 w-8 place-items-center rounded-lg transition hover:bg-[#F3F4F7]"
          >
            <Star
              size={18}
              fill={active ? "currentColor" : "none"}
              className={active ? "text-[#F5B942]" : "text-[#C9CDD6]"}
            />
          </button>
        );
      })}
      {value > 0 && (
        <span className="mr-2 text-[10px] font-bold text-[#667085]" dir="rtl">
          {ratingLabels[value]}
        </span>
      )}
    </div>
  );
}

export default function Stage2Client() {
  const router = useRouter();
  const [groups, setGroups] = useState<CompareGroup[]>([]);
  const [evaluations, setEvaluations] = useState<SavedEvaluation[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [index, setIndex] = useState(0);
  const [preferredTier, setPreferredTier] = useState<"free" | "premium" | "">(
    "",
  );
  const [freeScores, setFreeScores] = useState<SampleScores>(emptyScores);
  const [premiumScores, setPremiumScores] = useState<SampleScores>(emptyScores);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [playingTier, setPlayingTier] = useState<"free" | "premium" | "">("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/stage2");
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok) throw new Error("خطا در دریافت مرحله دوم.");
        const data = await res.json();
        setGroups(data.groups || []);
        setEvaluations(data.evaluations || []);
        setResult(data.result || null);
        const savedIds = new Set(
          (data.evaluations || []).map((item: SavedEvaluation) => item.groupId),
        );
        const next = (data.groups || []).findIndex(
          (group: CompareGroup) => !savedIds.has(group.id),
        );
        if (
          next === -1 &&
          (data.groups || []).length > 0 &&
          (data.evaluations || []).length >= (data.groups || []).length
        ) {
          setShowResult(true);
          setIndex(Math.max((data.groups || []).length - 1, 0));
        } else {
          setIndex(next === -1 ? 0 : next);
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : "خطای ناشناخته";
        setError(message);
        toastError(message);
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const group = groups[index];
  const saved = evaluations.find((item) => item.groupId === group?.id);

  useEffect(() => {
    if (!group) return;
    setPreferredTier(saved?.preferredTier ?? "");
    setFreeScores(saved?.free ?? emptyScores());
    setPremiumScores(saved?.premium ?? emptyScores());
    setComment(saved?.comment ?? "");
    setPlayingTier("");
  }, [group, saved]);

  const canSubmit =
    Boolean(preferredTier) &&
    scoresComplete(freeScores) &&
    scoresComplete(premiumScores) &&
    !submitting;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!group || !preferredTier) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/stage2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: group.id,
          preferredTier,
          free: freeScores,
          premium: premiumScores,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ثبت نظر انجام نشد.");

      const nextEvaluation: SavedEvaluation = {
        groupId: group.id,
        preferredTier,
        comment: comment.trim(),
        free: freeScores,
        premium: premiumScores,
      };
      setEvaluations((current) => {
        const without = current.filter((item) => item.groupId !== group.id);
        return [...without, nextEvaluation];
      });
      if (data.result) setResult(data.result);
      toastSuccess("پاسخ شما ثبت شد.");

      if (data.complete || index >= groups.length - 1) {
        setShowResult(true);
      } else {
        setIndex((value) => value + 1);
      }
    } catch (e) {
      toastError(e instanceof Error ? e.message : "ثبت نظر انجام نشد.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main
        dir="rtl"
        className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6"
      >
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#3949AB]/15 border-t-[#3949AB]" />
          <p className="text-sm text-[#6B7280]">
            در حال آماده‌سازی تجربه شخصی شما...
          </p>
        </div>
      </main>
    );
  }

  if (error && groups.length === 0) {
    return (
      <main
        dir="rtl"
        className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6"
      >
        <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-[0_12px_40px_rgba(31,41,55,0.06)]">
          <p className="text-[#1F2937]">{error}</p>
          <button
            type="button"
            onClick={() => location.reload()}
            className="mt-6 rounded-xl bg-[#3949AB] px-6 py-3 text-sm font-bold text-white"
          >
            تلاش دوباره
          </button>
        </div>
      </main>
    );
  }

  if (showResult && result) {
    const character = result.character ?? UNKNOWN_CHARACTER;
    const mystery = isUnknownCharacter(character);
    const profileRows: [string, string][] = [
      ["نام", result.profile.name || "—"],
      ["نام کاربری", result.profile.username || "—"],
      ["سن", result.profile.age != null ? String(result.profile.age) : "—"],
      [
        "جنسیت",
        result.profile.genderLabel || genderLabel(result.profile.gender),
      ],
      ["ژانر محبوب", result.profile.favoriteGenre || "—"],
    ];
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-[radial-gradient(circle_at_top_right,#EEF0FF_0,transparent_30%),#F6F7FB] text-[#1F2937]"
      >
        <header className="border-b border-[#E8EAF0]/80 bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6 md:px-8">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-linear-to-br from-[#6574D8] to-[#303A8C] text-white shadow-lg shadow-indigo-500/15">
                <WandSparkles size={20} />
              </span>
              <div>
                <p className="text-sm font-black">نتیجه تجربه شخصی</p>
                <p className="mt-0.5 text-xs text-[#9CA3AF]">
                  مرحله دوم ارزیابی کتاب صوتی
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs font-bold text-[#667085]"
            >
              <LogOut size={14} />
              خروج
            </button>
          </div>
        </header>

        <article className="mx-auto max-w-5xl space-y-5 px-4 py-7 sm:px-6 md:px-8 md:py-10">
          <section className="relative overflow-hidden rounded-4xl bg-linear-to-l from-[#1D2458] via-[#3949AB] to-[#6A78DA] text-white shadow-[0_24px_70px_rgba(45,55,135,.22)]">
            <div className="relative grid items-center gap-5 p-6 sm:p-8 md:grid-cols-[1fr_240px] md:p-10">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white/85">
                  <Sparkles size={13} />
                  {mystery
                    ? "شخصیت صوتی هنوز مشخص نیست"
                    : "شخصیت صوتی شما آماده است"}
                </span>
                <h1 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">
                  {character.name}
                </h1>
                <span
                  className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${character.tint}`}
                >
                  {character.desc}
                </span>
              </div>
              <div className="mx-auto flex h-64 w-52 items-end justify-center rounded-4xl border border-white/15 bg-white/10 px-3 pt-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={character.src}
                  alt={character.name}
                  className="h-full w-full object-contain object-bottom drop-shadow-2xl"
                />
              </div>
            </div>
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            <section className="rounded-4xl border border-white bg-white p-6 shadow-[0_16px_45px_rgba(31,41,55,.06)]">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EEF0FF] text-[#3949AB]">
                  <UserRound size={19} />
                </span>
                <h2 className="font-black">پروفایل شما</h2>
              </div>
              <dl className="mt-5 space-y-3 text-sm">
                {profileRows.map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 border-b border-[#F0F1F4] pb-3 last:border-0 last:pb-0"
                  >
                    <dt className="text-[#98A2B3]">{label}</dt>
                    <dd className="text-left font-extrabold text-[#344054]">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="rounded-4xl border border-white bg-white p-6 shadow-[0_16px_45px_rgba(31,41,55,.06)]">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600">
                  <SlidersHorizontal size={19} />
                </span>
                <h2 className="font-black">ترجیحات شنیداری</h2>
              </div>
              <div className="mt-5 space-y-5">
                {result.preferenceSummary.map((aspect) => (
                  <div key={aspect.key}>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#344054]">
                        {aspect.label}
                      </span>
                      <span className="rounded-full bg-[#F4F5F8] px-2.5 py-1 font-bold text-[#667085]">
                        {aspect.leaning}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#EEF0F4]">
                      <div
                        className="h-full rounded-full bg-[#3949AB]"
                        style={{ width: `${aspect.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </article>
      </main>
    );
  }

  if (!group) {
    return (
      <main
        dir="rtl"
        className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6"
      >
        <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-[0_12px_40px_rgba(31,41,55,.06)]">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#EEF0FF] text-[#3949AB]">
            <Headphones size={24} />
          </span>
          <p className="mt-5 text-sm leading-7 text-[#6B7280]">
            هنوز گروه مقایسه‌ای برای مرحله دوم شما تخصیص داده نشده است.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[radial-gradient(circle_at_top_right,#EEF0FF_0,transparent_28%),#F6F7FB] text-[#1F2937]"
    >
      <header className="border-b border-[#E8EAF0]/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6 md:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-linear-to-br from-[#6574D8] to-[#303A8C] text-white">
              <WandSparkles size={20} />
            </span>
            <div>
              <p className="text-sm font-black">مقایسه نسخه‌ها</p>
              <p className="mt-0.5 hidden text-xs text-[#9CA3AF] sm:block">
                مرحله دوم · شخصی‌سازی‌نشده و شخصی‌سازی‌شده
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs font-bold text-[#667085]"
          >
            <LogOut size={14} />
            خروج
          </button>
        </div>
      </header>

      <form
        onSubmit={onSubmit}
        className="mx-auto max-w-5xl px-4 py-6 sm:px-6 md:px-8 md:py-10"
      >
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#DEE2FF] bg-[#F3F4FF]/80 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#3949AB] shadow-sm">
            <Sparkles size={18} />
          </span>
          <div>
            <h1 className="text-sm font-black text-[#273273] sm:text-base">
              هر دو نسخه را گوش دهید، امتیاز دهید، بعد مقایسه کنید
            </h1>
            <p className="mt-1 text-xs leading-6 text-[#69719A]">
              برای هر نسخه موسیقی، راوی و لحن روایی را امتیاز دهید؛ سپس بگویید
              کدام را ترجیح می‌دهید.
            </p>
          </div>
        </div>

      
<section
  dir="rtl"
  className="overflow-hidden rounded-[28px] border border-slate-200/80
    bg-white shadow-[0_16px_50px_rgba(15,23,42,0.06)]"
>
  {/* Book header */}
  <header className="relative isolate overflow-hidden bg-gradient-to-br
    from-[#20265C] via-[#3949AB] to-[#7778E8] px-6 py-8 text-white
    sm:px-9 sm:py-10"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -left-16 -top-24 -z-10
        size-64 rounded-full border border-white/10
        shadow-[0_0_0_28px_rgba(255,255,255,0.035),
        0_0_0_58px_rgba(255,255,255,0.025)]"
    />

    <div className="flex items-center gap-2 text-xs font-bold
      tracking-wide text-indigo-100/80"
    >
      <span className="size-1.5 rounded-full bg-indigo-200" />
      کتاب · مقایسه صوتی
    </div>

    <h2 className="mt-4 max-w-2xl text-2xl font-black leading-relaxed
      tracking-tight sm:text-3xl"
    >
      {group.title}
    </h2>

    {group.author && (
      <p className="mt-2 text-sm font-medium text-white/70">
        {group.author}
      </p>
    )}

    <div className="mt-6 flex items-center gap-2 text-xs text-white/75">
      <span className="rounded-full border border-white/20
        bg-white/10 px-3 py-1.5 backdrop-blur-sm"
      >
        مقایسه دو نسخه
      </span>
      <span>به فایل‌ها گوش دهید و امتیاز دهید</span>
    </div>
  </header>

  {/* Audio comparison */}
  <div className="grid gap-4 border-b border-slate-100
    bg-slate-50/70 p-4 sm:p-6 lg:grid-cols-2"
  >
    {[
      {
        key: "premium" as const,
        track: group.premium,
        label: "نسخه شخصی‌سازی‌شده",
        subtitle: "نسخه متناسب با شما",
        icon: Crown,
        tone: "bg-amber-50 text-amber-600",
        scores: premiumScores,
        setScores: setPremiumScores,
        accent: "amber",
      },
      {
        key: "free" as const,
        track: group.free,
        label: "نسخه شخصی‌سازی‌نشده",
        subtitle: "نسخه استاندارد",
        icon: Headphones,
        tone: "bg-indigo-50 text-indigo-600",
        scores: freeScores,
        setScores: setFreeScores,
        accent: "indigo",
      },
    ].map(
      ({
        key,
        track,
        label,
        subtitle,
        icon: Icon,
        tone,
        scores,
        setScores,
      }) => {
        const isPlaying = playingTier === key;

        return (
          <article
            key={key}
            className={`min-w-0 rounded-2xl border bg-white p-5
              transition-all duration-200
              ${
                isPlaying
                  ? "border-indigo-200 shadow-md shadow-indigo-950/5"
                  : "border-slate-200/80 shadow-sm hover:border-slate-300"
              }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`grid size-11 shrink-0 place-items-center
                  rounded-2xl ${tone}`}
              >
                <Icon size={20} />
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {label}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {subtitle}
                </p>
              </div>

              <span
                className={`rounded-full px-2.5 py-1 text-[10px]
                  font-bold ${
                    isPlaying
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
              >
                {isPlaying ? "در حال پخش" : "فایل صوتی"}
              </span>
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-3">
              <p className="mb-2 truncate text-xs font-semibold
                text-slate-600"
              >
                {track.title}
              </p>

              <audio
                key={track.audioUrl}
                controls
                preload="none"
                className="h-10 w-full"
                src={track.audioUrl}
                onPlay={() => setPlayingTier(key)}
                onPause={() =>
                  setPlayingTier((current) =>
                    current === key ? "" : current
                  )
                }
                onEnded={() =>
                  setPlayingTier((current) =>
                    current === key ? "" : current
                  )
                }
              />
            </div>

            <div className="mt-5">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-slate-800">
                  ارزیابی این نسخه
                </h4>
                <span className="text-[10px] text-slate-400">
                  بر اساس تجربه شما
                </span>
              </div>

              <div className="space-y-1">
                {SCORE_FIELDS.map(
                  ({ key: field, label: fieldLabel }) => (
                    <div
                      key={field}
                      className="flex flex-col gap-2 rounded-xl
                        px-2 py-3 transition hover:bg-slate-50
                        sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="text-xs font-semibold
                        leading-5 text-slate-600"
                      >
                        {fieldLabel}
                      </span>

                      <StarRow
                        value={scores[field]}
                        onChange={(next) =>
                          setScores((prev) => ({
                            ...prev,
                            [field]: next,
                          }))
                        }
                      />
                    </div>
                  )
                )}
              </div>
            </div>
          </article>
        );
      }
    )}
  </div>

  {/* Preference */}
  <div className="border-b border-slate-100 p-5 sm:p-8">
    <div className="mb-5 flex items-start gap-3">
      <span className="grid size-11 shrink-0 place-items-center
        rounded-2xl bg-violet-50 text-violet-600"
      >
        <AudioLines size={21} />
      </span>

      <div>
        <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
          کدام نسخه را ترجیح می‌دهید؟
        </h3>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          تجربه خود از هر دو نسخه را در نظر بگیرید.
        </p>
      </div>
    </div>

    <div className="grid gap-3 sm:grid-cols-2">
      {[
        {
          key: "premium" as const,
          label: "نسخه شخصی‌سازی‌شده",
          description: "نسخه شخصی‌سازی‌شده بهتر است",
          icon: Crown,
          selected: preferredTier === "premium",
          activeClass:
            "border-amber-400 bg-amber-50/70 ring-2 ring-amber-400/15",
          iconClass: "bg-amber-100 text-amber-700",
        },
        {
          key: "free" as const,
          label: "نسخه شخصی‌سازی‌نشده",
          description: "نسخه استاندارد بهتر است",
          icon: Headphones,
          selected: preferredTier === "free",
          activeClass:
            "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/10",
          iconClass: "bg-indigo-100 text-indigo-600",
        },
      ].map((option) => {
        const Icon = option.icon;

        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={option.selected}
            onClick={() => setPreferredTier(option.key)}
            className={`group flex items-center gap-3 rounded-2xl
              border p-4 text-right transition duration-200
              hover:-translate-y-0.5 hover:shadow-sm
              focus-visible:outline-none focus-visible:ring-4
              focus-visible:ring-indigo-500/20 ${
                option.selected
                  ? option.activeClass
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
          >
            <span className={`grid size-10 shrink-0 place-items-center
              rounded-xl ${option.iconClass}`}
            >
              <Icon size={19} />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-sm font-extrabold
                text-slate-900"
              >
                {option.label}
              </span>
              <span className="mt-1 block text-xs leading-5
                text-slate-500"
              >
                {option.description}
              </span>
            </span>

            <span
              className={`grid size-5 shrink-0 place-items-center
                rounded-full border transition ${
                  option.selected
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-300 bg-white text-transparent"
                }`}
            >
              {option.selected && (
                <Check size={12} strokeWidth={3} />
              )}
            </span>
          </button>
        );
      })}
    </div>
  </div>

  {/* Optional feedback */}
  <div className="p-5 sm:p-8">
    <div className="rounded-2xl border border-slate-200/80
      bg-slate-50/70 p-4 sm:p-5"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center
          rounded-xl bg-white text-sky-600 shadow-sm ring-1
          ring-slate-200/70"
        >
          <MessageSquareText size={19} />
        </span>

        <div>
          <label
            htmlFor="stage2-comment"
            className="text-sm font-extrabold text-slate-900"
          >
            توضیح بیشتر
          </label>
          <p className="mt-1 text-xs text-slate-500">
            اگر مایلید، دلیل انتخاب خود را بنویسید.
          </p>
        </div>

        <span className="mr-auto rounded-full bg-white px-2.5
          py-1 text-[10px] font-medium text-slate-400 ring-1
          ring-slate-200"
        >
          اختیاری
        </span>
      </div>

      <textarea
        id="stage2-comment"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={3000}
        rows={4}
        placeholder="نظر خود را درباره کیفیت صدا، لحن یا تجربه شنیدن بنویسید..."
        className="mt-4 w-full resize-y rounded-xl border
          border-slate-200 bg-white p-4 text-sm leading-7
          text-slate-800 placeholder:text-slate-400
          outline-none transition
          focus:border-indigo-400 focus:ring-4
          focus:ring-indigo-500/10"
      />

      <p className="mt-2 text-left text-[11px] text-slate-400">
        {comment.length.toLocaleString("fa-IR")} از ۳۰۰۰ نویسه
      </p>
    </div>
  </div>

  {/* Submission */}
  <footer className="border-t border-slate-100 bg-white
    p-5 sm:px-8 sm:py-6"
  >
    <button
      type="submit"
      disabled={!canSubmit}
      className="flex w-full items-center justify-center gap-2
        rounded-2xl bg-gradient-to-l from-[#303F9F] to-[#4F46C8]
        px-6 py-4 text-sm font-extrabold text-white
        shadow-lg shadow-indigo-900/15 transition duration-200
        hover:-translate-y-0.5 hover:shadow-xl
        hover:shadow-indigo-900/20
        focus-visible:outline-none focus-visible:ring-4
        focus-visible:ring-indigo-500/25
        disabled:cursor-not-allowed disabled:opacity-40
        disabled:shadow-none disabled:hover:translate-y-0"
    >
      {submitting ? (
        <>
          <span className="size-4 animate-spin rounded-full
            border-2 border-white/40 border-t-white"
          />
          در حال ذخیره...
        </>
      ) : index >= groups.length - 1 ? (
        <>
          ثبت پاسخ‌ها و مشاهده شخصیت صوتی
          <WandSparkles size={18} />
        </>
      ) : (
        <>
          ثبت و ادامه مقایسه
          <ArrowLeft size={18} />
        </>
      )}
    </button>

    <p className="mt-3 text-center text-[11px] leading-5
      text-slate-400"
    >
      پاسخ‌های شما برای ارزیابی تجربه شنیداری ثبت می‌شوند.
    </p>
  </footer>
</section>

      </form>
    </main>
  );
}
