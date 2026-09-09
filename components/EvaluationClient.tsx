"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import bookIcon from "@/assets/books.svg";

type Sample = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverImage: string | null;
  audioUrl: string;
  order: number;
  genre: {
    id?: string;
    name: string;
  };
};

type Evaluation = {
  sampleId: string;
  rating: number;
  comment: string;
};

const ratingLabels = ["", "خیلی ضعیف", "ضعیف", "متوسط", "خوب", "عالی"];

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

        if (!samplesRes.ok || !evaluationsRes.ok) {
          throw new Error("خطا در دریافت اطلاعات.");
        }

        const sampleData = await samplesRes.json();
        const evaluationData = await evaluationsRes.json();

        setSamples(sampleData.samples);
        setEvaluations(evaluationData.evaluations);

        const completed = new Set(
          evaluationData.evaluations.map(
            (e: Evaluation) => e.sampleId
          )
        );

        const next = sampleData.samples.findIndex(
          (s: Sample) => !completed.has(s.id)
        );

        setI(
          next === -1
            ? Math.max(sampleData.samples.length - 1, 0)
            : next
        );
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "خطای ناشناخته"
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  useEffect(() => {
    if (!samples[i]) return;

    const existing = evaluations.find(
      (e) => e.sampleId === samples[i].id
    );

    setRating(existing?.rating ?? 0);
    setComment(existing?.comment ?? "");
    setPlaying(false);
  }, [i, samples, evaluations]);

  const sample = samples[i];

  const completedCount = useMemo(
    () => evaluations.length,
    [evaluations]
  );

  const progress = samples.length
    ? ((i + 1) / samples.length) * 100
    : 0;

  const canSubmit =
    rating >= 1 &&
    rating <= 5 &&
    comment.trim().length >= 5 &&
    !submitting;

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
    });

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
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sampleId: sample.id,
          rating,
          comment: comment.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "ثبت نظر انجام نشد."
        );
      }

      setEvaluations((prev) => [
        ...prev.filter(
          (e) => e.sampleId !== sample.id
        ),
        data.evaluation,
      ]);

      if (i === samples.length - 1) {
        router.push("/complete");
      } else {
        setI((v) => v + 1);
      }

      scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "خطای ناشناخته"
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-[#F7F8FA] grid place-items-center p-6"
      >
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#3949AB]/15 border-t-[#3949AB]" />
          <p className="text-sm text-[#6B7280]">
            در حال آماده‌سازی نمونه‌ها...
          </p>
        </div>
      </main>
    );
  }

  if (error && !sample) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-[#F7F8FA] grid place-items-center p-6"
      >
        <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-[0_12px_40px_rgba(31,41,55,0.06)]">
          <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-500">
            !
          </div>

          <p className="text-[#1F2937]">{error}</p>

          <button
            onClick={() => location.reload()}
            className="mt-6 rounded-xl bg-[#3949AB] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#303F9F]"
          >
            تلاش دوباره
          </button>
        </div>
      </main>
    );
  }

  if (!sample) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-[#F7F8FA] grid place-items-center p-6"
      >
        <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-[0_12px_40px_rgba(31,41,55,0.06)]">
          <p className="text-[#1F2937]">
            نمونه‌ای برای ارزیابی وجود ندارد.
          </p>

          <button
            onClick={logout}
            className="mt-6 rounded-xl bg-[#3949AB] px-6 py-3 text-sm font-bold text-white"
          >
            خروج
          </button>
        </div>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#F7F8FA] text-[#1F2937]"
    >
      {/* Top study bar */}
      <div className="border-b border-[#E8EAF0] bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-5xl items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#3949AB]">
              <Image
                src={bookIcon.src}
                alt=""
                width={22}
                height={22}
                className="invert"
              />
            </div>

            <div>
              <p className="text-sm font-bold text-[#1F2937]">
                ارزیابی کتاب صوتی
              </p>
              <p className="hidden text-xs text-[#9CA3AF] sm:block">
                تجربه شنیداری شما برای ما مهم است
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="text-xs font-semibold text-[#6B7280] transition hover:text-[#3949AB]"
          >
            خروج
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="sticky top-0 z-20 border-b border-[#E8EAF0] bg-[#F7F8FA]/95 backdrop-blur">
        <div className="mx-auto max-w-5xl px-5 py-4 md:px-8">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
              <span className="text-[#3949AB]">
                نمونه {i + 1}
              </span>

              <span className="text-[#C4C7CF]">/</span>

              <span>{samples.length}</span>
            </div>

            <span className="text-xs text-[#9CA3AF]">
              {completedCount} مورد تکمیل شده
            </span>
          </div>

          <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
            <div
              className="h-full rounded-full bg-[#3949AB] transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="mx-auto max-w-4xl px-5 py-8 md:px-8 md:py-14">
        {/* Intro */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold text-[#3949AB]">
            تجربه شنیداری
          </p>

          <h1 className="text-2xl font-black tracking-tight md:text-3xl">
            این نمونه را گوش دهید و تجربه‌تان را ثبت کنید
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#6B7280]">
            بعد از شنیدن نمونه، بر اساس کیفیت و تجربه‌ی صوتی آن
            امتیاز و نظر خود را ثبت کنید.
          </p>
        </div>

        {/* Sample */}
        <section className="overflow-hidden rounded-[32px] bg-white shadow-[0_16px_50px_rgba(31,41,55,0.07)]">
          {/* Book header */}
          <div className="p-5 md:p-7">
            <div className="flex gap-5">
              {/* Cover */}
              <div className="relative h-[100px] w-[92px] shrink-0 overflow-hidden rounded-2xl bg-[#EEF0FF] shadow-sm md:h-[128px] md:w-[100px]">
                {sample.coverImage ? (
                  <Image
                    src={sample.coverImage}
                    alt={sample.title}
                    fill
                    sizes="100px"
                    className="object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center bg-[#3949AB]">
                    <Image
                      src={bookIcon.src}
                      alt=""
                      width={44}
                      height={44}
                      className="invert opacity-90"
                    />
                  </div>
                )}
              </div>

              {/* Metadata */}
              <div className="min-w-0 pt-1">
                <span className="inline-flex rounded-full bg-[#3949AB]/10 px-3 py-1 text-xs font-bold text-[#3949AB]">
                  {sample.genre.name}
                </span>

                <h2 className="mt-3 text-xl font-extrabold leading-8 md:text-2xl">
                  {sample.title}
                </h2>

                {sample.description && (
                  <p className="mt-2 line-clamp-2 text-sm leading-7 text-[#6B7280]">
                    {sample.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Audio */}
          <div className="border-y border-[#EEF0F4] bg-[#FAFAFC] p-5 md:p-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-[#1F2937]">
                  نمونه صوتی
                </p>

                <p className="mt-1 text-xs text-[#9CA3AF]">
                  {playing
                    ? "در حال پخش..."
                    : "برای شروع، دکمه پخش را بزنید"}
                </p>
              </div>

              <div
                className={`grid h-10 w-10 place-items-center rounded-full ${
                  playing
                    ? "bg-[#3949AB] text-white"
                    : "bg-[#3949AB]/10 text-[#3949AB]"
                }`}
              >
                <span className="text-sm">
                  {playing ? "▶" : "♪"}
                </span>
              </div>
            </div>

            <audio
              controls
              className="h-12 w-full"
              src={sample.audioUrl}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
            />
          </div>

          {/* Rating */}
          <div className="p-5 md:p-8">
            <div className="mb-5">
              <p className="text-lg font-extrabold">
                تجربه شنیداری این نمونه چطور بود؟
              </p>

              <p className="mt-1 text-sm text-[#9CA3AF]">
                امتیاز خود را بر اساس تجربه‌ی شنیدن انتخاب کنید.
              </p>
            </div>

            <div
              className="grid grid-cols-5 gap-2 md:gap-3"
              dir="ltr"
            >
              {[1, 2, 3, 4, 5].map((n) => {
                const active = n === rating;

                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`${n} ستاره`}
                    className={`
                      group flex min-h-[78px] flex-col
                      items-center justify-center rounded-2xl
                      border transition-all duration-200
                      ${
                        active
                          ? "border-[#3949AB] bg-[#3949AB]/7 shadow-[0_5px_20px_rgba(57,73,171,0.12)]"
                          : "border-[#E7E9EF] bg-white hover:border-[#C7CBE0] hover:bg-[#FAFAFC]"
                      }
                    `}
                  >
                    <span
                      className={`
                        text-2xl transition-transform
                        ${
                          active
                            ? "scale-110 text-[#F5B942]"
                            : "text-[#D4D7DF] group-hover:text-[#B8BCC8]"
                        }
                      `}
                    >
                      ★
                    </span>

                    <span
                      className={`
                        mt-1 text-[11px] font-semibold
                        ${
                          active
                            ? "text-[#3949AB]"
                            : "text-[#9CA3AF]"
                        }
                      `}
                    >
                      {n}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex h-6 items-center justify-center">
              {rating > 0 && (
                <span className="rounded-full bg-[#F5B942]/10 px-3 py-1 text-xs font-bold text-[#A16D00]">
                  {ratingLabels[rating]}
                </span>
              )}
            </div>
          </div>

          {/* Comment */}
          <div className="px-5 pb-5 md:px-8 md:pb-8">
            <div className="rounded-[24px] bg-[#F7F8FA] p-5 md:p-6">
              <label
                htmlFor="comment"
                className="block text-lg font-extrabold"
              >
                درباره تجربه‌تان بنویسید
              </label>

              <p className="mt-1 text-sm leading-6 text-[#8B919D]">
                روی صدا، نحوه‌ی خواندن، لحن، سرعت، مکث‌ها یا
                ویژگی‌های صوتی دیگر تمرکز کنید.
              </p>

              <textarea
                id="comment"
                value={comment}
                maxLength={3000}
                onChange={(e) => setComment(e.target.value)}
                rows={6}
                placeholder="چه چیزی در این نمونه برای شما خوشایند یا ناخوشایند بود؟"
                className="
                  mt-4 w-full resize-none rounded-2xl
                  border border-[#E4E7ED] bg-white
                  p-4 text-sm leading-8 text-[#1F2937]
                  outline-none transition
                  placeholder:text-[#B0B5BF]
                  focus:border-[#3949AB]
                  focus:ring-4 focus:ring-[#3949AB]/10
                "
              />

              <div className="mt-2 flex items-center justify-between text-[11px] text-[#9CA3AF]">
                <span>
                  حداقل ۵ کاراکتر
                </span>

                <span dir="ltr">
                  {comment.length}/3000
                </span>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mx-5 mb-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700 md:mx-8">
              {error}
            </div>
          )}

          {/* CTA */}
          <div className="border-t border-[#EEF0F4] bg-white p-5 md:p-8">
            <button
              disabled={!canSubmit}
              onClick={submit}
              className="
                flex w-full items-center justify-center
                gap-2 rounded-2xl
                bg-[#FF6B5E] px-6 py-4
                text-sm font-extrabold text-white
                shadow-[0_8px_24px_rgba(255,107,94,0.18)]
                transition-all duration-200
                hover:-translate-y-0.5
                hover:bg-[#F45F53]
                hover:shadow-[0_10px_28px_rgba(255,107,94,0.24)]
                disabled:cursor-not-allowed
                disabled:translate-y-0
                disabled:opacity-35
                disabled:shadow-none
              "
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  در حال ثبت...
                </>
              ) : i === samples.length - 1 ? (
                <>
                  ثبت نظر و پایان
                  <span>←</span>
                </>
              ) : (
                <>
                  ثبت نظر و نمونه بعدی
                  <span>←</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Footer context */}
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#A0A5AE]">
          <span>نمونه {i + 1} از {samples.length}</span>
          <span>•</span>
          <span>پاسخ شما محرمانه ثبت می‌شود</span>
        </div>
      </div>
    </main>
  );
}