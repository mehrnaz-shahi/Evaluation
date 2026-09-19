"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Check,
  CheckCircle2,
  ChevronLeft,
  Headphones,
  LogOut,
  MessageSquareText,
  Mic2,
  RotateCcw,
  Send,
  Sparkles,
  Star,
} from "lucide-react";

import bookIcon from "@/assets/books.svg";
import VoiceComment from "@/components/VoiceComment";
import { toastError, toastSuccess } from "@/components/ToastHost";

type Sample = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  author: string | null;
  translator: string | null;
  narrator: string | null;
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
  voiceUrl?: string | null;
  playableVoiceUrl?: string | null;
};

const ratingLabels = ["", "خیلی ضعیف", "ضعیف", "متوسط", "خوب", "عالی"];

export default function EvaluationClient({
  name,
  username,
  startAtFirst = false,
}: {
  name: string;
  username: string;
  startAtFirst?: boolean;
}) {
  const router = useRouter();

  const [samples, setSamples] = useState<Sample[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);

  const [i, setI] = useState(0);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [voiceUrl, setVoiceUrl] = useState("");
  const [playableVoiceUrl, setPlayableVoiceUrl] = useState("");
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [commentMode, setCommentMode] = useState<"text" | "voice">("text");
  const [recordingVoice, setRecordingVoice] = useState(false);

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
          router.replace("/login");
          return;
        }

        if (!samplesRes.ok || !evaluationsRes.ok) {
          throw new Error("خطا در دریافت اطلاعات.");
        }

        const sampleData = await samplesRes.json();
        const evaluationData = await evaluationsRes.json();

        setSamples(sampleData.samples);
        setEvaluations(evaluationData.evaluations);

        if (startAtFirst) {
          setI(0);
        } else {
          const completed = new Set(
            evaluationData.evaluations.map((e: Evaluation) => e.sampleId),
          );

          const next = sampleData.samples.findIndex(
            (s: Sample) => !completed.has(s.id),
          );

          setI(next === -1 ? Math.max(sampleData.samples.length - 1, 0) : next);
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : "خطای ناشناخته";
        setError(message);
        toastError(message);
      } finally {
        setLoading(false);
      }
    })();
  }, [router, startAtFirst]);

  useEffect(() => {
    if (!samples[i]) return;

    const existing = evaluations.find((e) => e.sampleId === samples[i].id);

    setRating(existing?.rating ?? 0);
    setComment(existing?.comment ?? "");
    setVoiceUrl(existing?.voiceUrl ?? "");
    setPlayableVoiceUrl(existing?.playableVoiceUrl ?? existing?.voiceUrl ?? "");
    setVoiceFile(null);
    setRecordingVoice(false);
    setCommentMode(
      existing?.comment?.trim() || !existing?.voiceUrl ? "text" : "voice",
    );
    setPlaying(false);
  }, [i, samples, evaluations]);

  const sample = samples[i];

  const completedIds = useMemo(
    () => new Set(evaluations.map((item) => item.sampleId)),
    [evaluations],
  );

  const requiredCount = Math.min(4, samples.length);
  const completedCount = evaluations.length;
  const canFinish = completedCount >= requiredCount;
  const alreadySaved = Boolean(sample && completedIds.has(sample.id));

  const hasTextComment = comment.trim().length >= 5;
  const hasVoiceComment = Boolean(voiceFile || voiceUrl);
  const canSubmit =
    rating >= 1 &&
    rating <= 5 &&
    (hasTextComment || hasVoiceComment) &&
    !submitting &&
    !recordingVoice;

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

    try {
      let nextVoiceUrl = voiceUrl || null;
      if (voiceFile) {
        const body = new FormData();
        body.set("audio", voiceFile);
        const uploadRes = await fetch("/api/evaluations/voice", {
          method: "POST",
          body,
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(
            uploadData.error || "بارگذاری صدای ضبط‌شده انجام نشد.",
          );
        }
        nextVoiceUrl = uploadData.url;
      }

      const res = await fetch("/api/evaluations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sampleId: sample.id,
          rating,
          comment: comment.trim(),
          voiceUrl: nextVoiceUrl,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "ثبت نظر انجام نشد.");
      }

      const nextEvaluations = [
        ...evaluations.filter((e) => e.sampleId !== sample.id),
        data.evaluation,
      ];
      setEvaluations(nextEvaluations);
      toastSuccess("نظر شما ثبت شد.");

      const nextCanFinish =
        nextEvaluations.length >= Math.min(4, samples.length);

      if (i < samples.length - 1) {
        setI((v) => v + 1);
      } else if (nextCanFinish) {
        router.push("/complete");
      }

      scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (e) {
      toastError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setSubmitting(false);
    }
  }

  function goTo(index: number) {
    if (index < 0 || index >= samples.length || index === i) return;
    setI(index);
    scrollTo({ top: 0, behavior: "smooth" });
  }

  function skipSample() {
    if (i < samples.length - 1) {
      goTo(i + 1);
      return;
    }
    if (canFinish) {
      router.push("/complete");
      return;
    }
    const next = samples.findIndex(
      (item, index) => index !== i && !completedIds.has(item.id),
    );
    if (next >= 0) goTo(next);
  }

  function finishEvaluation() {
    if (canFinish) router.push("/complete");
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
          <p className="text-[#1F2937]">نمونه‌ای برای ارزیابی وجود ندارد.</p>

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
      className="min-h-screen bg-[radial-gradient(circle_at_top_right,#EEF0FF_0,transparent_28%),#F6F7FB] text-[#1F2937]"
    >
      {/* Top study bar */}
      <div className="border-b border-[#E8EAF0]/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6 md:px-8">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-linear-to-br from-[#6574D8] to-[#303A8C] shadow-lg shadow-indigo-500/15">
              <Image
                src={bookIcon.src}
                alt=""
                width={23}
                height={23}
                className="invert"
              />
            </div>

            <div>
              <p className="text-sm font-black text-[#1F2937]">
                ارزیابی کتاب صوتی
              </p>
              <p className="hidden text-xs text-[#9CA3AF] sm:block">
                {[name, username].filter(Boolean).join(" · ") || "شرکت‌کننده"}
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs font-bold text-[#667085] shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={14} />
            خروج
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="sticky top-0 z-20 border-b border-[#E8EAF0]/80 bg-white/88 shadow-[0_5px_20px_rgba(31,41,55,.035)] backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6 md:px-8">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-black text-[#3949AB]">
              نمونه {i + 1} از {samples.length}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold ${
                canFinish
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-[#F3F4F7] text-[#667085]"
              }`}
            >
              {canFinish && <CheckCircle2 size={13} />}
              {completedCount} از {requiredCount} پاسخ لازم
            </span>
          </div>

          <div className="flex items-center" dir="rtl">
            {samples.map((item, index) => {
              const done = completedIds.has(item.id);
              const current = index === i;
              const reached = index <= i || done;

              return (
                <div
                  key={item.id}
                  className="flex min-w-0 flex-1 items-center last:flex-none"
                >
                  <button
                    type="button"
                    onClick={() => goTo(index)}
                    aria-current={current ? "step" : undefined}
                    aria-label={`نمونه ${index + 1}${done ? "، تکمیل‌شده" : ""}`}
                    className={`
                      relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full
                      text-xs font-black transition-all duration-200
                      ${
                        current
                          ? "bg-[#3949AB] text-white shadow-[0_0_0_4px_rgba(57,73,171,0.13)]"
                          : done
                            ? "bg-emerald-100 text-emerald-700"
                            : "border-2 border-[#D5D8E0] bg-white text-[#9CA3AF] hover:border-[#3949AB]/40 hover:text-[#3949AB]"
                      }
                    `}
                  >
                    {done && !current ? (
                      <Check size={14} strokeWidth={3} />
                    ) : (
                      index + 1
                    )}
                  </button>

                  {index < samples.length - 1 && (
                    <div className="mx-1.5 h-1 min-w-3 flex-1 overflow-hidden rounded-full bg-[#E5E7EB] md:mx-2">
                      <div
                        className="h-full rounded-full bg-[#3949AB] transition-all duration-300"
                        style={{ width: reached ? "100%" : "0%" }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 md:px-8 md:py-10">
        {/* Intro */}
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#DEE2FF] bg-[#F3F4FF]/80 p-4 sm:items-center">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#3949AB] shadow-sm">
            <Sparkles size={18} />
          </span>
          <div>
            <h1 className="text-sm font-black text-[#273273] sm:text-base">
              گوش دهید و تجربه واقعی‌تان را ثبت کنید
            </h1>
            <p className="mt-1 text-xs leading-6 text-[#69719A]">
              پاسخ به {requiredCount} نمونه کافی است؛ نمونه‌های بیشتر
              اختیاری‌اند و به دقیق‌تر شدن پژوهش کمک می‌کنند.
            </p>
          </div>
        </div>

        {/* Sample */}
        <section className="overflow-hidden rounded-4xl border border-white bg-white shadow-[0_20px_60px_rgba(31,41,55,0.08)]">
          {/* Book header */}
          <div className="relative overflow-hidden bg-linear-to-l from-[#1D2458] via-[#3949AB] to-[#6977DB] p-5 text-white md:p-8">
            <div className="absolute -top-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute inset-x-0 bottom-0 flex h-16 items-end gap-1 px-8 opacity-10">
              {Array.from({ length: 54 }).map((_, index) => (
                <span
                  key={index}
                  className="flex-1 rounded-t-full bg-white"
                  style={{ height: 7 + ((index * 13) % 42) }}
                />
              ))}
            </div>
            <div className="relative flex gap-4 sm:gap-6">
              {/* Cover */}
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-3xl border border-white/20 bg-white/10 shadow-xl sm:h-24 sm:w-24">
                {sample.coverImage ? (
                  <Image
                    src={sample.coverImage}
                    alt={sample.title}
                    fill
                    sizes="100px"
                    className="object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center">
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
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold text-white/80 backdrop-blur">
                    {sample.genre.name}
                  </span>
                  {alreadySaved && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-3 py-1 text-[10px] font-bold text-emerald-100">
                      <Check size={11} />
                      قبلاً ثبت شده
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-xl font-black leading-8 sm:text-2xl md:text-3xl">
                  {sample.title}
                </h2>

                <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/65">
                  {sample.author && (
                    <div className="flex gap-1">
                      <dt className="shrink-0 font-bold text-white/45">
                        نویسنده:
                      </dt>
                      <dd>{sample.author}</dd>
                    </div>
                  )}
                  {sample.translator && (
                    <div className="flex gap-1">
                      <dt className="shrink-0 font-bold text-white/45">
                        مترجم:
                      </dt>
                      <dd>{sample.translator}</dd>
                    </div>
                  )}
                  {sample.narrator && (
                    <div className="flex gap-1">
                      <dt className="shrink-0 font-bold text-white/45">
                        راوی:
                      </dt>
                      <dd>{sample.narrator}</dd>
                    </div>
                  )}
                </dl>

                {sample.description && (
                  <p className="mt-3 line-clamp-2 max-w-2xl text-xs leading-6 text-white/55">
                    {sample.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Audio */}
          <div className="border-b border-[#EEF0F4] bg-[#F8F9FC] p-5 md:p-7">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl ${
                    playing
                      ? "bg-[#3949AB] text-white shadow-lg shadow-indigo-500/20"
                      : "bg-[#EEF0FF] text-[#3949AB]"
                  }`}
                >
                  <AudioLines
                    size={18}
                    className={playing ? "animate-pulse" : ""}
                  />
                </span>
                <div>
                  <p className="text-sm font-black text-[#1F2937]">
                    نمونه صوتی
                  </p>
                  <p className="mt-1 text-xs text-[#9CA3AF]">
                    {playing ? "در حال پخش..." : "برای شروع، دکمه پخش را بزنید"}
                  </p>
                </div>
              </div>
              {playing && (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
                  در حال شنیدن
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-[#E4E7ED] bg-white p-3 shadow-sm">
              <audio
                controls
                className="h-11 w-full"
                src={sample.audioUrl}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
              />
            </div>
          </div>

          {/* Rating */}
          <div className="p-5 md:p-8">
            <div className="mb-5 flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-500">
                <Star size={19} />
              </span>
              <div>
                <p className="text-base font-black sm:text-lg">
                  تجربه شنیداری این نمونه چطور بود؟
                </p>
                <p className="mt-1 text-sm text-[#9CA3AF]">
                  نزدیک‌ترین گزینه به احساس واقعی‌تان را انتخاب کنید.
                </p>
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
                    aria-label={`${n} ستاره`}
                    className={`
                      group flex min-h-20 flex-col
                      items-center justify-center rounded-2xl
                      border transition-all duration-200
                      ${
                        active
                          ? "border-[#3949AB] bg-[#EEF0FF] shadow-[0_7px_22px_rgba(57,73,171,0.14)]"
                          : "border-[#E7E9EF] bg-white hover:border-[#C7CBE0] hover:bg-[#FAFAFC]"
                      }
                    `}
                  >
                    <Star
                      size={22}
                      fill={active ? "currentColor" : "none"}
                      className={`transition-transform ${active ? "scale-110 text-[#F5B942]" : "text-[#C9CDD6] group-hover:text-[#F5B942]"}`}
                    />

                    <span
                      className={`
                        mt-1.5 hidden text-[10px] font-bold sm:block
                        ${active ? "text-[#3949AB]" : "text-[#9CA3AF]"}
                      `}
                    >
                      {ratingLabels[n]}
                    </span>
                    <span
                      className={`mt-1 text-[10px] font-bold sm:hidden ${active ? "text-[#3949AB]" : "text-[#9CA3AF]"}`}
                    >
                      {n}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex h-7 items-center justify-center">
              {rating > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5B942]/10 px-3 py-1.5 text-xs font-bold text-[#A16D00]">
                  <Check size={13} />
                  امتیاز شما: {ratingLabels[rating]}
                </span>
              )}
            </div>
          </div>

          {/* Comment */}
          <div className="px-5 pb-5 md:px-8 md:pb-8">
            <div className="rounded-3xl border border-[#ECEEF3] bg-[#F8F9FC] p-4 sm:p-5 md:p-6">
              <label
                htmlFor="comment"
                className="block text-base font-black sm:text-lg"
              >
                درباره تجربه‌تان بنویسید یا بگویید
              </label>

              <p className="mt-1 text-sm leading-6 text-[#8B919D]">
                 درباره لحن، سرعت، مکث‌ها، موسیقی متن یا حس کلی صدا
                صحبت کنید.
              </p>
              <span className="text-sm text-red-800">
              از جملات کلی مثل خوب بود یا بد بود استفاده نکنید
              </span>

              <div
                className="mt-3 grid gap-2 sm:grid-cols-2"
                role="tablist"
                aria-label="روش ثبت نظر"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={commentMode === "text"}
                  onClick={() => setCommentMode("text")}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-right transition ${
                    commentMode === "text"
                      ? "border-[#3949AB] bg-[#EEF0FF] shadow-[0_0_0_3px_rgba(57,73,171,0.12)]"
                      : "border-[#E4E7ED] bg-white hover:border-[#C7CBE0]"
                  }`}
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                      commentMode === "text"
                        ? "bg-[#3949AB] text-white"
                        : "bg-[#F3F4F8] text-[#6B7280]"
                    }`}
                  >
                    <MessageSquareText size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#1F2937]">
                        نوشتن نظر
                      </span>
                      {hasTextComment && (
                        <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-bold text-[#067647]">
                          نوشته شد
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[#6B7280]">
                      تجربه‌تان را تایپ کنید
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={commentMode === "voice"}
                  onClick={() => setCommentMode("voice")}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-right transition ${
                    commentMode === "voice"
                      ? "border-[#3949AB] bg-[#EEF0FF] shadow-[0_0_0_3px_rgba(57,73,171,0.12)]"
                      : "border-[#E4E7ED] bg-white hover:border-[#C7CBE0]"
                  }`}
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                      commentMode === "voice"
                        ? "bg-[#3949AB] text-white"
                        : "bg-[#F3F4F8] text-[#6B7280]"
                    }`}
                  >
                    <Mic2 size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#1F2937]">
                        ضبط صدا
                      </span>
                      {hasVoiceComment && (
                        <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-bold text-[#067647]">
                          ضبط شد
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[#6B7280]">
                      با میکروفون نظرتان را بگویید
                    </span>
                  </span>
                </button>
              </div>

              {commentMode === "text" ? (
                <>
                  <textarea
                    id="comment"
                    value={comment}
                    maxLength={3000}
                    onChange={(e) => setComment(e.target.value)}
                    rows={6}
                    autoFocus={true}
                    placeholder="مثلاً: لحن راوی آرامش‌بخش بود، اما سرعت خواندن در بعضی بخش‌ها کمی زیاد به نظر می‌رسید..."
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
                    <span
                      className={
                        hasTextComment ? "font-bold text-emerald-600" : ""
                      }
                    >
                      {hasTextComment
                        ? "نظر متنی آماده ثبت است"
                        : "حداقل ۵ کاراکتر، یا به‌جای آن صدا ضبط کنید"}
                    </span>
                    <span dir="ltr">{comment.length}/3000</span>
                  </div>
                </>
              ) : null}
              <div className={commentMode === "voice" ? "block" : "hidden"}>
                <VoiceComment
                  src={playableVoiceUrl}
                  disabled={submitting}
                  onRecordingChange={setRecordingVoice}
                  onRecorded={(file) => {
                    setVoiceFile(file);
                    if (!file) {
                      setVoiceUrl("");
                      setPlayableVoiceUrl("");
                    }
                  }}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold ${
                  rating > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-[#F7F8FA] text-[#98A2B3]"
                }`}
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full ${rating > 0 ? "bg-emerald-500 text-white" : "border border-[#CDD2DA]"}`}
                >
                  {rating > 0 && <Check size={12} strokeWidth={3} />}
                </span>
                انتخاب امتیاز
              </div>
              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold ${
                  hasTextComment || hasVoiceComment
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-[#F7F8FA] text-[#98A2B3]"
                }`}
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full ${hasTextComment || hasVoiceComment ? "bg-emerald-500 text-white" : "border border-[#CDD2DA]"}`}
                >
                  {(hasTextComment || hasVoiceComment) && (
                    <Check size={12} strokeWidth={3} />
                  )}
                </span>
                ثبت نظر متنی یا صوتی
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="border-t border-[#EEF0F4] bg-[#FCFCFD] p-5 md:p-8">
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                disabled={!canSubmit}
                onClick={submit}
                className="
                  flex flex-1 items-center justify-center
                  gap-2 rounded-2xl
                  bg-[#3949AB] px-6 py-4
                  text-sm font-extrabold text-white
                  shadow-[0_10px_28px_rgba(57,73,171,0.2)]
                  transition-all duration-200
                  hover:-translate-y-0.5
                  hover:bg-[#303F9F]
                  hover:shadow-[0_14px_32px_rgba(57,73,171,0.26)]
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
                ) : alreadySaved ? (
                  i === samples.length - 1 && canFinish ? (
                    <>
                      <CheckCircle2 size={17} />
                      ذخیره و پایان
                    </>
                  ) : (
                    <>
                      <RotateCcw size={17} />
                      به‌روزرسانی و ادامه
                    </>
                  )
                ) : i === samples.length - 1 && canFinish ? (
                  <>
                    <Send size={17} />
                    ثبت نظر و پایان
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    ثبت نظر و ادامه
                  </>
                )}
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <div className="grid w-full grid-cols-2 gap-2 sm:flex">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => goTo(i - 1)}
                  className="inline-flex w-full min-w-fit items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-xs font-bold text-[#475467] transition hover:border-[#C9CCDC] hover:bg-[#F8F9FC] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowRight size={15} />
                  نمونه قبلی
                </button>
                {i < samples.length - 1 && (
                  <button
                    type="button"
                    onClick={() => goTo(i + 1)}
                    className="inline-flex w-full min-w-fit items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-xs font-bold text-[#475467] transition hover:border-[#C9CCDC] hover:bg-[#F8F9FC]"
                  >
                    نمونه بعدی
                    <ArrowLeft size={15} />
                  </button>
                )}
                {!alreadySaved && (
                  <button
                    type="button"
                    onClick={skipSample}
                    className="hidden w-full min-w-fit items-center justify-center gap-2 rounded-xl border border-transparent px-5 py-3 text-xs font-bold text-[#667085] transition hover:bg-[#F0F1F5] md:inline-flex"
                  >
                    رد کردن این نمونه
                    <ChevronLeft size={14} />
                  </button>
                )}
              </div>
              {!alreadySaved && (
                <button
                  type="button"
                  onClick={skipSample}
                  className="inline-flex w-full min-w-fit items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-xs font-bold text-[#667085] transition hover:bg-[#F8F9FC] md:hidden"
                >
                  رد کردن این نمونه
                  <ChevronLeft size={14} />
                </button>
              )}
            </div>
            {canFinish && (
              <button
                type="button"
                onClick={finishEvaluation}
                className="mt-4 inline-flex w-full flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/15 transition hover:bg-emerald-700"
              >
                <CheckCircle2 size={17} />
                پایان ارزیابی
              </button>
            )}
          </div>
        </section>

        {/* Footer context */}
        <div className="mt-6 flex items-center justify-center gap-2 text-[11px] font-medium text-[#A0A5AE]">
          <Headphones size={13} />
          <span>
            اطلاعات شما محرمانه و فقط برای تحلیل پژوهش استفاده می‌شود.
          </span>
        </div>
      </div>
    </main>
  );
}
