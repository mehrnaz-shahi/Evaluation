"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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

type Sample = {
  id: string;
  title: string;
  description: string | null;
  author: string | null;
  narrator: string | null;
  audioUrl: string;
  genre: { name: string };
  aspects: AspectValues;
};

type SavedEvaluation = {
  sampleId: string;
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
  const [samples, setSamples] = useState<Sample[]>([]);
  const [evaluations, setEvaluations] = useState<SavedEvaluation[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [index, setIndex] = useState(0);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [aspects, setAspects] = useState<AspectValues>(emptyAspects());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showResult, setShowResult] = useState(false);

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
        setSamples(data.samples || []);
        setEvaluations(data.evaluations || []);
        setResult(data.result || null);
        const savedIds = new Set((data.evaluations || []).map((item: SavedEvaluation) => item.sampleId));
        const next = (data.samples || []).findIndex((sample: Sample) => !savedIds.has(sample.id));
        if (next === -1 && (data.samples || []).length > 0 && (data.evaluations || []).length >= (data.samples || []).length) {
          setShowResult(true);
          setIndex(Math.max((data.samples || []).length - 1, 0));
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

  const sample = samples[index];
  const saved = evaluations.find((item) => item.sampleId === sample?.id);

  useEffect(() => {
    if (!sample) return;
    setRating(saved?.rating ?? 0);
    setComment(saved?.comment ?? "");
    setAspects(saved?.aspects ?? sample.aspects);
  }, [sample, saved]);

  const canSubmit = rating >= 1 && comment.trim().length >= 5 && !submitting;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!sample) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/stage2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sampleId: sample.id,
          rating,
          comment: comment.trim(),
          aspects,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ثبت نظر انجام نشد.");
      const nextEvaluation: SavedEvaluation = {
        sampleId: sample.id,
        rating,
        comment: comment.trim(),
        aspects,
      };
      const nextEvaluations = [
        ...evaluations.filter((item) => item.sampleId !== sample.id),
        nextEvaluation,
      ];
      setEvaluations(nextEvaluations);
      if (data.result) setResult(data.result);
      toastSuccess("نظر شما ثبت شد.");
      if (data.complete || index >= samples.length - 1) {
        setShowResult(true);
      } else {
        setIndex(index + 1);
      }
    } catch (e) {
      toastError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setSubmitting(false);
    }
  }

  const profileRows = useMemo(() => {
    if (!result) return [];
    return [
      ["نام", result.profile.name || "—"],
      ["نام کاربری", result.profile.username || "—"],
      ["سن", result.profile.age != null ? `${result.profile.age} سال` : "—"],
      ["جنسیت", result.profile.genderLabel || genderLabel(result.profile.gender)],
      ["ژانر مورد علاقه", result.profile.favoriteGenre || "—"],
      [
        "کتاب‌های صوتی شنیده‌شده",
        result.profile.audiobooksListened != null ? String(result.profile.audiobooksListened) : "—",
      ],
    ];
  }, [result]);

  if (loading) {
    return (
      <main dir="rtl" className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6">
        <p className="text-sm text-[#6B7280]">در حال بارگذاری مرحله دوم...</p>
      </main>
    );
  }

  if (error && samples.length === 0) {
    return (
      <main dir="rtl" className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow">
          <p className="text-[#1F2937]">{error}</p>
          <button
            type="button"
            onClick={() => location.reload()}
            className="mt-5 rounded-2xl bg-[#3949AB] px-6 py-3 font-bold text-white"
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
    return (
      <main dir="rtl" className="min-h-screen bg-[#F7F8FA] text-[#1F2937]">
        <header className="border-b border-[#EEF0F4] bg-white/80">
          <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
            <p className="text-sm font-bold">نتیجه مرحله دوم</p>
            <button type="button" onClick={logout} className="text-xs font-semibold text-[#667085]">
              خروج
            </button>
          </div>
        </header>

        <article className="mx-auto max-w-2xl space-y-5 px-5 py-8">
          <section className="overflow-hidden rounded-3xl border border-[#E8EAF0] bg-white p-6 text-center shadow-sm">
            <p className="text-[11px] font-bold tracking-wide text-[#3949AB]">
              {mystery ? "شخصیت صوتی هنوز مشخص نیست" : "شخصیت صوتی شما"}
            </p>
            <img
              src={character.src}
              alt={character.name}
              className="mx-auto mt-4 h-56 w-40 object-contain object-bottom"
            />
            <h1 className="mt-4 text-2xl font-black">{character.name}</h1>
            <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${character.tint}`}>
              {character.desc}
            </span>
            <p className="mt-4 text-sm leading-7 text-[#6B7280]">
              {mystery
                ? "تا وقتی ارزیابی مرحله دوم کامل شود، شخصیت صوتی‌ات همین علامت سؤال می‌ماند."
                : "بر اساس امتیاز و انتخاب ویژگی‌های صوتی شما، این شخصیت به سلیقه شنیداری‌تان نزدیک‌تر است."}
            </p>
          </section>

          <section className="rounded-3xl border border-[#E8EAF0] bg-white p-6 shadow-sm">
            <h2 className="text-base font-extrabold">پروفایل شما</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {profileRows.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 border-b border-[#F3F4F6] pb-3 last:border-b-0">
                  <dt className="text-[#98A2B3]">{label}</dt>
                  <dd className="font-bold text-[#111827]">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-3xl border border-[#E8EAF0] bg-white p-6 shadow-sm">
            <h2 className="text-base font-extrabold">ترجیحات شنیداری</h2>
            <div className="mt-4 space-y-4">
              {result.preferenceSummary.map((aspect) => (
                <div key={aspect.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-[#344054]">{aspect.label}</span>
                    <span className="text-[#667085]">{aspect.leaning}</span>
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

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setShowResult(false)}
              className="flex-1 rounded-2xl border border-[#E5E7EB] px-5 py-3 text-sm font-bold text-[#1F2937]"
            >
              بازبینی نمونه‌ها
            </button>
            <button
              type="button"
              onClick={() => router.push("/complete")}
              className="flex-1 rounded-2xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white"
            >
              پایان
            </button>
          </div>
        </article>
      </main>
    );
  }

  if (!sample) {
    return (
      <main dir="rtl" className="grid min-h-screen place-items-center bg-[#F7F8FA] p-6">
        <p className="text-sm text-[#6B7280]">نمونه‌ای برای مرحله دوم آماده نشده است.</p>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#F7F8FA] text-[#1F2937]">
      <header className="border-b border-[#EEF0F4] bg-white/80">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-sm font-bold">مرحله دوم · نسخه شخصی</p>
            <p className="mt-0.5 text-xs text-[#98A2B3]">
              نمونه {index + 1} از {samples.length}
            </p>
          </div>
          <button type="button" onClick={logout} className="text-xs font-semibold text-[#667085]">
            خروج
          </button>
        </div>
      </header>

      <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-5 px-5 py-7">
        <section className="rounded-3xl border border-[#E8EAF0] bg-white p-5 shadow-sm">
          <span className="rounded-lg bg-[#3949AB]/10 px-2.5 py-1 text-[11px] font-bold text-[#3949AB]">
            {sample.genre.name}
          </span>
          <h1 className="mt-3 text-xl font-black">{sample.title}</h1>
          {(sample.author || sample.narrator) && (
            <p className="mt-2 text-xs text-[#667085]">
              {[sample.author && `نویسنده: ${sample.author}`, sample.narrator && `راوی: ${sample.narrator}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          {sample.description && (
            <p className="mt-3 text-sm leading-7 text-[#6B7280]">{sample.description}</p>
          )}
          <audio key={sample.audioUrl} controls className="mt-4 h-12 w-full" src={sample.audioUrl} />
        </section>

        <section className="rounded-3xl border border-[#E8EAF0] bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold">امتیاز شما</h2>
          <div className="mt-4 grid grid-cols-5 gap-2" dir="ltr">
            {[1, 2, 3, 4, 5].map((n) => {
              const active = n === rating;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`flex min-h-[72px] flex-col items-center justify-center rounded-2xl border transition ${
                    active
                      ? "border-[#3949AB] bg-[#3949AB]/10"
                      : "border-[#E7E9EF] bg-white hover:bg-[#FAFAFC]"
                  }`}
                >
                  <span className={`text-2xl ${active ? "text-[#F5B942]" : "text-[#D4D7DF]"}`}>★</span>
                  <span className="mt-1 text-[11px] font-semibold text-[#9CA3AF]">{n}</span>
                </button>
              );
            })}
          </div>
          {rating > 0 && (
            <p className="mt-3 text-center text-xs font-bold text-[#A16D00]">{ratingLabels[rating]}</p>
          )}
        </section>

        <section className="rounded-3xl border border-[#E8EAF0] bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold">ویژگی‌های این صدا</h2>
          <p className="mt-2 text-xs leading-6 text-[#98A2B3]">
            مقدار هر نوار، ویژگی این نمونه صوتی را نشان می‌دهد. اگر حس شما فرق دارد، آن را جابه‌جا کنید.
          </p>
          <div className="mt-5 space-y-5">
            {AUDIO_ASPECTS.map((aspect) => (
              <label key={aspect.key} className="block">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#344054]">{aspect.label}</span>
                  <span className="tabular-nums text-[#667085]">{aspects[aspect.key]}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={aspects[aspect.key]}
                  onChange={(e) =>
                    setAspects((prev) => ({ ...prev, [aspect.key]: Number(e.target.value) }))
                  }
                  className="h-2 w-full cursor-pointer accent-[#3949AB]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[#98A2B3]">
                  <span>{aspect.low}</span>
                  <span>{aspect.high}</span>
                </div>
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-[#E8EAF0] bg-white p-5 shadow-sm">
          <label htmlFor="stage2-comment" className="text-base font-extrabold">
            نظر شما
          </label>
          <textarea
            id="stage2-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            minLength={5}
            maxLength={3000}
            rows={5}
            placeholder="این صدا چه حسی به شما داد؟"
            className="mt-3 w-full resize-none rounded-2xl border border-[#E2E5EB] bg-[#FAFBFC] p-4 text-sm leading-7 outline-none focus:border-[#3949AB] focus:bg-white"
          />
        </section>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full rounded-2xl bg-[#3949AB] px-5 py-3.5 text-sm font-bold text-white disabled:opacity-40"
        >
          {submitting
            ? "در حال ذخیره..."
            : index >= samples.length - 1
              ? "ثبت و دیدن شخصیت صوتی"
              : "ثبت و نمونه بعد"}
        </button>
      </form>
    </main>
  );
}
