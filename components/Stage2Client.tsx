"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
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
  AUDIO_ASPECTS,
  UNKNOWN_CHARACTER,
  type AspectKey,
  type AspectValues,
  emptyAspects,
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
  description: string | null;
  genre: { name: string };
  free: Track;
  premium: Track;
  aspects: AspectValues;
};

type SavedEvaluation = {
  groupId: string;
  preferredTier: "free" | "premium";
  rating: number;
  comment: string;
  aspects: AspectValues;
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

export default function Stage2Client() {
  const router = useRouter();
  const [groups, setGroups] = useState<CompareGroup[]>([]);
  const [evaluations, setEvaluations] = useState<SavedEvaluation[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [index, setIndex] = useState(0);
  const [preferredTier, setPreferredTier] = useState<"free" | "premium" | "">("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [aspects, setAspects] = useState<AspectValues>(emptyAspects());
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
        const savedIds = new Set((data.evaluations || []).map((item: SavedEvaluation) => item.groupId));
        const next = (data.groups || []).findIndex((group: CompareGroup) => !savedIds.has(group.id));
        if (next === -1 && (data.groups || []).length > 0 && (data.evaluations || []).length >= (data.groups || []).length) {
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
  const completedIds = useMemo(
    () => new Set(evaluations.map((item) => item.groupId)),
    [evaluations],
  );

  useEffect(() => {
    if (!group) return;
    setPreferredTier(saved?.preferredTier ?? "");
    setRating(saved?.rating ?? 0);
    setComment(saved?.comment ?? "");
    setAspects(saved?.aspects ?? group.aspects);
    setPlayingTier("");
  }, [group, saved]);

  const canSubmit =
    Boolean(preferredTier) && rating >= 1 && comment.trim().length >= 5 && !submitting;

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
          rating,
          comment: comment.trim(),
          aspects,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ثبت نظر انجام نشد.");

      const nextEvaluation: SavedEvaluation = {
        groupId: group.id,
        preferredTier,
        rating,
        comment: comment.trim(),
        aspects,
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
      <main dir="rtl" className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#3949AB]/15 border-t-[#3949AB]" />
          <p className="text-sm text-[#6B7280]">در حال آماده‌سازی تجربه شخصی شما...</p>
        </div>
      </main>
    );
  }

  if (error && groups.length === 0) {
    return (
      <main dir="rtl" className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6">
        <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-[0_12px_40px_rgba(31,41,55,0.06)]">
          <p className="text-[#1F2937]">{error}</p>
          <button type="button" onClick={() => location.reload()} className="mt-6 rounded-xl bg-[#3949AB] px-6 py-3 text-sm font-bold text-white">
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
      ["جنسیت", result.profile.genderLabel || genderLabel(result.profile.gender)],
      ["ژانر محبوب", result.profile.favoriteGenre || "—"],
    ];
    return (
      <main dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,#EEF0FF_0,transparent_30%),#F6F7FB] text-[#1F2937]">
        <header className="border-b border-[#E8EAF0]/80 bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6 md:px-8">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-linear-to-br from-[#6574D8] to-[#303A8C] text-white shadow-lg shadow-indigo-500/15">
                <WandSparkles size={20} />
              </span>
              <div>
                <p className="text-sm font-black">نتیجه تجربه شخصی</p>
                <p className="mt-0.5 text-xs text-[#9CA3AF]">مرحله دوم ارزیابی کتاب صوتی</p>
              </div>
            </div>
            <button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs font-bold text-[#667085]">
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
                  {mystery ? "شخصیت صوتی هنوز مشخص نیست" : "شخصیت صوتی شما آماده است"}
                </span>
                <h1 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">{character.name}</h1>
                <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${character.tint}`}>{character.desc}</span>
              </div>
              <div className="mx-auto flex h-64 w-52 items-end justify-center rounded-4xl border border-white/15 bg-white/10 px-3 pt-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={character.src} alt={character.name} className="h-full w-full object-contain object-bottom drop-shadow-2xl" />
              </div>
            </div>
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            <section className="rounded-4xl border border-white bg-white p-6 shadow-[0_16px_45px_rgba(31,41,55,.06)]">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EEF0FF] text-[#3949AB]"><UserRound size={19} /></span>
                <h2 className="font-black">پروفایل شما</h2>
              </div>
              <dl className="mt-5 space-y-3 text-sm">
                {profileRows.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-4 border-b border-[#F0F1F4] pb-3 last:border-0 last:pb-0">
                    <dt className="text-[#98A2B3]">{label}</dt>
                    <dd className="text-left font-extrabold text-[#344054]">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="rounded-4xl border border-white bg-white p-6 shadow-[0_16px_45px_rgba(31,41,55,.06)]">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600"><SlidersHorizontal size={19} /></span>
                <h2 className="font-black">ترجیحات شنیداری</h2>
              </div>
              <div className="mt-5 space-y-5">
                {result.preferenceSummary.map((aspect) => (
                  <div key={aspect.key}>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#344054]">{aspect.label}</span>
                      <span className="rounded-full bg-[#F4F5F8] px-2.5 py-1 font-bold text-[#667085]">{aspect.leaning}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#EEF0F4]">
                      <div className="h-full rounded-full bg-[#3949AB]" style={{ width: `${aspect.value}%` }} />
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
      <main dir="rtl" className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6">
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
    <main dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,#EEF0FF_0,transparent_28%),#F6F7FB] text-[#1F2937]">
      <header className="border-b border-[#E8EAF0]/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6 md:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-linear-to-br from-[#6574D8] to-[#303A8C] text-white">
              <WandSparkles size={20} />
            </span>
            <div>
              <p className="text-sm font-black">مقایسه نسخه‌ها</p>
              <p className="mt-0.5 hidden text-xs text-[#9CA3AF] sm:block">مرحله دوم · رایگان در برابر ویژه</p>
            </div>
          </div>
          <button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs font-bold text-[#667085]">
            <LogOut size={14} />
            خروج
          </button>
        </div>
      </header>

      <div className="sticky top-0 z-20 border-b border-[#E8EAF0]/80 bg-white/88 shadow-[0_5px_20px_rgba(31,41,55,.035)] backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6 md:px-8">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-black text-[#3949AB]">مقایسه {index + 1} از {groups.length}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F7] px-2.5 py-1 font-bold text-[#667085]">
              {evaluations.length} پاسخ ثبت‌شده
            </span>
          </div>
          <div className="flex items-center" dir="rtl">
            {groups.map((item, itemIndex) => {
              const done = completedIds.has(item.id);
              const current = itemIndex === index;
              return (
                <div key={item.id} className="flex min-w-0 flex-1 items-center last:flex-none">
                  <button
                    type="button"
                    onClick={() => setIndex(itemIndex)}
                    className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-black transition ${
                      current
                        ? "bg-[#3949AB] text-white shadow-[0_0_0_4px_rgba(57,73,171,.13)]"
                        : done
                          ? "bg-emerald-100 text-emerald-700"
                          : "border-2 border-[#D5D8E0] bg-white text-[#9CA3AF]"
                    }`}
                  >
                    {done && !current ? <Check size={14} strokeWidth={3} /> : itemIndex + 1}
                  </button>
                  {itemIndex < groups.length - 1 && (
                    <div className="mx-1.5 h-1 min-w-3 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
                      <div className="h-full rounded-full bg-[#3949AB]" style={{ width: itemIndex < index || done ? "100%" : "0%" }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mx-auto max-w-5xl px-4 py-6 sm:px-6 md:px-8 md:py-10">
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#DEE2FF] bg-[#F3F4FF]/80 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#3949AB] shadow-sm">
            <Sparkles size={18} />
          </span>
          <div>
            <h1 className="text-sm font-black text-[#273273] sm:text-base">هر دو نسخه را گوش دهید و مقایسه کنید</h1>
            <p className="mt-1 text-xs leading-6 text-[#69719A]">
              نسخه رایگان و ویژه را پشت سر هم بشنوید، بعد بگویید کدام را ترجیح می‌دهید.
            </p>
          </div>
        </div>

        <section className="overflow-hidden rounded-4xl border border-white bg-white shadow-[0_20px_60px_rgba(31,41,55,.08)]">
          <div className="relative overflow-hidden bg-linear-to-l from-[#1D2458] via-[#3949AB] to-[#6977DB] p-5 text-white md:p-8">
            <div className="relative">
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold text-white/80">
                {group.genre.name}
              </span>
              <h2 className="mt-4 text-2xl font-black leading-9 sm:text-3xl">{group.title}</h2>
              {group.description && <p className="mt-3 max-w-2xl text-xs leading-6 text-white/60">{group.description}</p>}
            </div>
          </div>

          <div className="grid gap-4 border-b border-[#EEF0F4] bg-[#F8F9FC] p-5 md:grid-cols-2 md:p-7">
            {([
              { key: "free" as const, track: group.free, label: "نسخه رایگان", icon: Headphones, tone: "bg-[#EEF0FF] text-[#3949AB]", ring: preferredTier === "free" },
              { key: "premium" as const, track: group.premium, label: "نسخه ویژه", icon: Crown, tone: "bg-amber-50 text-amber-700", ring: preferredTier === "premium" },
            ]).map(({ key, track, label, icon: Icon, tone, ring }) => (
              <div
                key={key}
                className={`rounded-3xl border bg-white p-4 shadow-sm transition ${
                  ring ? "border-[#3949AB] shadow-[0_10px_28px_rgba(57,73,171,.12)]" : "border-[#E4E7ED]"
                }`}
              >
                <div className="mb-3 flex items-center gap-3">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>
                    <Icon size={18} className={playingTier === key ? "animate-pulse" : ""} />
                  </span>
                  <div>
                    <p className="text-sm font-black">{label}</p>
                    <p className="mt-0.5 text-[11px] text-[#98A2B3]">{playingTier === key ? "در حال پخش..." : "برای مقایسه پخش کنید"}</p>
                  </div>
                </div>
                <audio
                  key={track.audioUrl}
                  controls
                  preload="none"
                  className="h-11 w-full"
                  src={track.audioUrl}
                  onPlay={() => setPlayingTier(key)}
                  onPause={() => setPlayingTier((current) => (current === key ? "" : current))}
                  onEnded={() => setPlayingTier((current) => (current === key ? "" : current))}
                />
              </div>
            ))}
          </div>

          <div className="border-b border-[#EEF0F4] p-5 md:p-8">
            <div className="mb-5 flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EEF0FF] text-[#3949AB]"><AudioLines size={19} /></span>
              <div>
                <h3 className="text-base font-black sm:text-lg">کدام نسخه را ترجیح می‌دهید؟</h3>
                <p className="mt-1 text-sm text-[#9CA3AF]">پس از شنیدن هر دو، انتخاب کنید.</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPreferredTier("free")}
                className={`rounded-2xl border px-4 py-4 text-right transition ${
                  preferredTier === "free"
                    ? "border-[#3949AB] bg-[#EEF0FF] shadow-[0_8px_22px_rgba(57,73,171,.12)]"
                    : "border-[#E7E9EF] bg-white hover:border-[#C7CBE0]"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-black text-[#111827]">
                  <Headphones size={16} className="text-[#3949AB]" />
                  نسخه رایگان بهتر است
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPreferredTier("premium")}
                className={`rounded-2xl border px-4 py-4 text-right transition ${
                  preferredTier === "premium"
                    ? "border-amber-500 bg-amber-50 shadow-[0_8px_22px_rgba(245,158,11,.14)]"
                    : "border-[#E7E9EF] bg-white hover:border-[#C7CBE0]"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-black text-[#111827]">
                  <Crown size={16} className="text-amber-600" />
                  نسخه ویژه بهتر است
                </span>
              </button>
            </div>
          </div>

          <div className="border-b border-[#EEF0F4] p-5 md:p-8">
            <div className="mb-5 flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-500"><Star size={19} /></span>
              <div>
                <h3 className="text-base font-black sm:text-lg">امتیاز کلی این مقایسه</h3>
                <p className="mt-1 text-sm text-[#9CA3AF]">تجربه شنیدن و مقایسه‌تان را امتیاز دهید.</p>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-3" dir="ltr">
              {[1, 2, 3, 4, 5].map((n) => {
                const active = n === rating;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`group flex min-h-20 flex-col items-center justify-center rounded-2xl border transition-all ${
                      active ? "border-[#3949AB] bg-[#EEF0FF]" : "border-[#E7E9EF] bg-white hover:bg-[#FAFAFC]"
                    }`}
                  >
                    <Star size={22} fill={active ? "currentColor" : "none"} className={active ? "text-[#F5B942]" : "text-[#C9CDD6]"} />
                    <span className={`mt-1.5 hidden text-[10px] font-bold sm:block ${active ? "text-[#3949AB]" : "text-[#9CA3AF]"}`}>{ratingLabels[n]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-b border-[#EEF0F4] p-5 md:p-8">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><SlidersHorizontal size={19} /></span>
              <div>
                <h3 className="text-base font-black sm:text-lg">ویژگی‌های نسخه ترجیحی</h3>
                <p className="mt-1 text-sm leading-6 text-[#9CA3AF]">بر اساس نسخه‌ای که انتخاب کردید تنظیم کنید.</p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {AUDIO_ASPECTS.map((aspect) => (
                <label key={aspect.key} className="block rounded-2xl border border-[#E8EAF0] bg-[#FAFBFC] p-4">
                  <div className="mb-3 flex items-center justify-between text-xs">
                    <span className="font-bold text-[#344054]">{aspect.label}</span>
                    <span className="rounded-md bg-white px-2 py-1 font-black tabular-nums text-[#3949AB] shadow-sm">{aspects[aspect.key]}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={aspects[aspect.key]}
                    onChange={(e) => setAspects((prev) => ({ ...prev, [aspect.key]: Number(e.target.value) }))}
                    className="h-2 w-full cursor-pointer accent-[#3949AB]"
                  />
                  <div className="mt-2 flex justify-between text-[11px] font-medium text-[#98A2B3]">
                    <span>{aspect.low}</span>
                    <span>{aspect.high}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="p-5 md:p-8">
            <div className="rounded-3xl border border-[#ECEEF3] bg-[#F8F9FC] p-4 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600"><MessageSquareText size={19} /></span>
                <div>
                  <label htmlFor="stage2-comment" className="text-base font-black sm:text-lg">تفاوت این دو نسخه را بنویسید</label>
                  <p className="mt-1 text-sm leading-6 text-[#8B919D]">چه چیزی باعث شد یکی را به دیگری ترجیح دهید؟</p>
                </div>
              </div>
              <textarea
                id="stage2-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                minLength={5}
                maxLength={3000}
                rows={5}
                placeholder="مثلاً: نسخه ویژه مکث‌های طبیعی‌تری داشت و احساس صمیمیت بیشتری می‌داد..."
                className="mt-4 w-full resize-none rounded-2xl border border-[#E4E7ED] bg-white p-4 text-sm leading-8 outline-none focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />
            </div>
          </div>

          <div className="border-t border-[#EEF0F4] bg-[#FCFCFD] p-5 md:p-8">
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#3949AB] px-6 py-4 text-sm font-extrabold text-white shadow-[0_10px_28px_rgba(57,73,171,.2)] transition hover:-translate-y-0.5 hover:bg-[#303F9F] disabled:cursor-not-allowed disabled:opacity-35"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  در حال ذخیره...
                </>
              ) : index >= groups.length - 1 ? (
                <>
                  ثبت و دیدن شخصیت صوتی
                  <WandSparkles size={17} />
                </>
              ) : (
                <>
                  ثبت و مقایسه بعد
                  <ArrowLeft size={17} />
                </>
              )}
            </button>
          </div>
        </section>
      </form>
    </main>
  );
}
