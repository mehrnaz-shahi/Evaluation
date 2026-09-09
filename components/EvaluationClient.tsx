"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AudioPlayer from "./AudioPlayer";
import bookIcon from "@/assets/books.svg";

type Sample = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverImage: string | null;
  audioUrl: string;
  order: number;
  genre: { id?: string; name: string };
};
type Evaluation = { sampleId: string; rating: number; comment: string };

export default function EvaluationClient({
  name,
  username,
}: {
  name: string;
  username: string;
}) {
  const router = useRouter();
  const [samples, setSamples] = useState<Sample[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [i, setI] = useState(0);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [samplesRes, evaluationsRes] = await Promise.all([
          fetch("/api/samples"),
          fetch("/api/evaluations"),
        ]);
        if (samplesRes.status === 401 || evaluationsRes.status === 401) {
          router.replace("/");
          return;
        }
        if (!samplesRes.ok || !evaluationsRes.ok)
          throw new Error("خطا در دریافت اطلاعات.");
        const sampleData = await samplesRes.json();
        const evaluationData = await evaluationsRes.json();
        setSamples(sampleData.samples);
        setEvaluations(evaluationData.evaluations);
        const completed = new Set(
          evaluationData.evaluations.map((e: Evaluation) => e.sampleId),
        );
        const next = sampleData.samples.findIndex(
          (s: Sample) => !completed.has(s.id),
        );
        setI(next === -1 ? Math.max(sampleData.samples.length - 1, 0) : next);
      } catch (e) {
        setError(e instanceof Error ? e.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  useEffect(() => {
    if (!samples[i]) return;
    const existing = evaluations.find((e) => e.sampleId === samples[i].id);
    setRating(existing?.rating ?? 0);
    setComment(existing?.comment ?? "");
    setPlaying(false);
  }, [i, samples, evaluations]);

  const sample = samples[i];
  const progress = samples.length ? ((i + 1) / samples.length) * 100 : 0;
  const canSubmit =
    rating >= 1 && rating <= 5 && comment.trim().length >= 5 && !submitting;
  const completedCount = useMemo(() => evaluations.length, [evaluations]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  async function submit() {
    if (!sample || !canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sampleId: sample.id,
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ثبت نظر انجام نشد.");
      setEvaluations((prev) => [
        ...prev.filter((e) => e.sampleId !== sample.id),
        data.evaluation,
      ]);
      if (i === samples.length - 1) router.push("/complete");
      else setI((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading)
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <p className="text-[#6B7280]">در حال آماده‌سازی نمونه‌ها...</p>
      </main>
    );
  if (error && !sample) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <div className="rounded-3xl bg-white p-8 text-center soft-shadow">
          <p className="text-[#1F2937]">{error}</p>
          <button
            onClick={() => location.reload()}
            className="mt-5 rounded-2xl bg-[#3949AB] px-6 py-3 font-bold text-white"
          >
            تلاش دوباره
          </button>
        </div>
      </main>
    );
  }
  if (!sample) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <div className="rounded-3xl bg-white p-8 text-center soft-shadow">
          <p>نمونه‌ای برای ارزیابی وجود ندارد.</p>
          <button
            onClick={logout}
            className="mt-5 rounded-2xl bg-[#3949AB] px-6 py-3 font-bold text-white"
          >
            خروج
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8 md:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 soft-shadow">
          <div>
            <p className="font-bold text-[#1F2937]">{name}</p>
            <p className="mt-1 text-sm text-[#6B7280]">
              نام کاربری:{" "}
              <span dir="ltr" className="font-bold text-[#3949AB]">
                {username}
              </span>
            </p>
          </div>
          <button
            onClick={logout}
            className="rounded-2xl border border-[#E5E7EB] px-4 py-2 font-bold text-[#1F2937]"
          >
            خروج
          </button>
        </div>
        <header className="mb-8">
          <div className="mb-3 flex items-center justify-between text-sm text-[#6B7280]">
            <span>
              نمونه {i + 1} از {samples.length}
            </span>
            <span>{completedCount} نظر ثبت شده</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
            <div
              className="h-full rounded-full bg-[#3949AB] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </header>
        <article className="soft-shadow rounded-4xl bg-white p-6 md:p-10">
          <div className="flex items-start gap-4">
            <div className="flex h-16 min-w-16 items-center justify-center rounded-lg bg-[#3949AB]">
              <img
                src={typeof bookIcon === "string" ? bookIcon : bookIcon.src}
                alt=""
                className="h-8 w-8 brightness-0 invert"
              />
            </div>
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-[#1F2937]">
                {sample.title}
              </h1>
              <span className="rounded-full text-sm font-medium text-[#3949AB]">
                {sample.genre.name}
              </span>
              {sample.description && (
                <p className="mt-3 leading-8 text-[#6B7280]">
                  {sample.description}
                </p>
              )}
            </div>
          </div>
          <div className="rounded-3xl bg-[#F7F8FA] p-6">
            <audio controls className="w-full" src={sample.audioUrl} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
            <div className="mt-3 text-sm text-[#6B7280]">{playing ? 'در حال پخش نمونه...' : 'برای شنیدن نمونه، دکمه پخش را بزنید.'}</div>
          </div>
          {/* Audio player */}
          {/* <div className="rounded-2xl bg-[#F7F8FA] px-4 py-4 md:px-5 md:py-5">
            <AudioPlayer
              src={sample.audioUrl}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
            />
          </div> */}
          <div className="mt-4 border-t border-t-neutral-300 pt-4">
            <h2 className="text-lg font-bold text-[#3949AB]">امتیاز شما</h2>
            <div className="flex items-center justify-between">
              <div className="mt-2 text-sm text-[#6B7280]">
                {rating
                  ? ["", "خیلی ضعیف", "ضعیف", "متوسط", "خوب", "عالی"][rating]
                  : "امتیاز خود را انتخاب کنید"}
              </div>
              <div className="mt-3 flex gap-2" dir="ltr">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} ستاره`}
                    onClick={() => setRating(n)}
                    className={`!text-2xl transition-transform hover:scale-110 ${n <= rating ? "text-[#F5B942]" : "text-[#D1D5DB]"}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <label
              className="text-lg font-bold text-[#3949AB]"
              htmlFor="comment"
            >
              نظر شما
            </label>
            <textarea
              id="comment"
              value={comment}
              maxLength={3000}
              onChange={(e) => setComment(e.target.value)}
              rows={6}
              placeholder="چه چیزی باعث شد این نمونه را دوست داشته باشید یا نداشته باشید؟"
              className="mt-3 w-full resize-none rounded-2xl border border-[#E5E7EB] bg-white p-4 leading-8 outline-none transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
            />
            <div className="mt-2 flex justify-between text-sm text-[#6B7280]">
              <span>
                می‌توانید درباره‌ی صدا، نحوه‌ی خواندن، لحن، سرعت، مکث‌ها یا هر
                ویژگی دیگری بنویسید.
              </span>
              <span>{comment.length}/3000</span>
            </div>
          </div>
          {error && (
            <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            disabled={!canSubmit}
            onClick={submit}
            className="mt-8 w-full rounded-2xl bg-[#FF6B5E] px-6 py-4 font-bold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting
              ? "در حال ثبت..."
              : i === samples.length - 1
                ? "ثبت و پایان"
                : "ثبت نظر و نمونه بعدی"}
          </button>
        </article>
      </div>
    </main>
  );
}
