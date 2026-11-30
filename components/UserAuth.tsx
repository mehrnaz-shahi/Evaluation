"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ByeLottie from "./ByeLottie";
import SelectInput from "@/components/SelectInput";
import { toastError, toastSuccess } from "@/components/ToastHost";
import {
  SIGNUP_OPEN,
  STAGE1_OPEN,
  participantEntryCta,
  participantHomePath,
  participantLoginHint,
  signupClosedNotice,
} from "@/lib/evaluation-flow";

export default function UserAuth({
  currentSession = null,
  continuePath = participantHomePath(),
}: {
  currentSession?: { username: string; name: string } | null;
  continuePath?: string;
}) {
  const router = useRouter();

  const [mode, setMode] = useState<"register" | "login" | "forgot">(
    SIGNUP_OPEN ? "register" : "login",
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [contactType, setContactType] = useState("telegram");
  const [contactValue, setContactValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [session, setSession] = useState(currentSession);

  async function logoutCurrent() {
    setSubmitting(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setSession(null);
      toastSuccess("از حساب فعلی خارج شدید. حالا می‌توانید با حساب دیگری وارد شوید.");
      router.refresh();
    } catch {
      toastError("خروج انجام نشد.");
    } finally {
      setSubmitting(false);
    }
  }

  async function readJson(res: Response) {
    const text = await res.text();

    if (!text) {
      throw new Error(
        res.status >= 500
          ? "سرور پاسخ خالی داد. احتمالاً پایگاه داده روی پروداکشن به‌روز نشده است."
          : "پاسخ خالی از سرور دریافت شد.",
      );
    }

    try {
      return JSON.parse(text) as {
        error?: string;
        hint?: string | null;
        message?: string;
        nextPath?: string;
        // resetUrl?: string;
        // sent?: boolean;
      };
    } catch {
      throw new Error(`پاسخ نامعتبر از سرور (${res.status}).`);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();

    setSubmitting(true);

    try {
      if (mode === "forgot") {
        if (password !== confirmPassword) {
          throw new Error("رمز عبور جدید و تکرار آن یکسان نیست.");
        }
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: username.trim(),
            contactValue: contactValue.trim(),
            password,
          }),
        });
        const data = await readJson(res);
        if (!res.ok) throw new Error(data.error || "تغییر رمز عبور انجام نشد.");
        toastSuccess(
          data.message || "رمز عبور با موفقیت تغییر کرد. حالا وارد شوید.",
        );
        setPassword("");
        setConfirmPassword("");
        setMode("login");
        return;
      }

      const res = await fetch(
        mode === "register" ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            mode === "register"
              ? {
                  username: username.trim(),
                  password,
                  contactType,
                  contactValue: contactValue.trim(),
                }
              : {
                  username: username.trim(),
                  password,
                },
          ),
        },
      );

      const data = await readJson(res);

      if (!res.ok) {
        throw new Error(data.error || "ورود انجام نشد.");
      }

      toastSuccess(mode === "register" ? "حساب شما ساخته شد." : "ورود موفق بود.");
      const nextPath =
        typeof data.nextPath === "string" && data.nextPath.startsWith("/")
          ? data.nextPath
          : continuePath;
      router.replace(nextPath);
      router.refresh();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode: "register" | "login" | "forgot") {
    if (nextMode === "register" && !SIGNUP_OPEN) return;
    setMode(nextMode);
    setConfirmPassword("");
    setShowPassword(false);
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#F7F8FA] p-3 sm:p-5 lg:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-6xl overflow-hidden rounded-4xl bg-white shadow-[0_20px_70px_rgba(31,41,55,0.08)] sm:min-h-[calc(100vh-2.5rem)] sm:rounded-[2.5rem] lg:min-h-[calc(100vh-4rem)]">
        {/* =========================
            BRAND / HERO
        ========================== */}
        <section className="relative hidden overflow-hidden bg-[#101A4C] lg:flex lg:w-[45%]">
          {/* Decorative glow */}
          <div className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-[#3949AB]/40 blur-3xl" />
          <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#6366F1]/20 blur-3xl" />

          {/* Audio wave */}
          <div className="absolute bottom-24 left-0 right-0 opacity-70">
            <div className="flex h-40 items-center justify-center gap-0.75">
              {Array.from({ length: 70 }).map((_, index) => {
                const height = 18 + Math.abs(Math.sin(index * 0.45)) * 65;

                return (
                  <span
                    key={index}
                    className="w-0.5 rounded-full bg-indigo-300/40"
                    style={{
                      height: `${height.toFixed(0)}px`,
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Content */}
          <div className="relative z-10 flex w-full flex-col justify-between p-10 xl:p-14">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur">
                  <AudioIcon />
                </div>

                <span className="text-sm font-bold text-white">
                  ارزیابی کتاب صوتی
                </span>
              </div>

              <div className="mt-20 max-w-md">
                <p className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-indigo-300">
                  PERSONALIZED LISTENING
                </p>

                <h2 className="text-4xl font-black leading-[1.45] text-white xl:text-5xl">
                  تجربه شنیدن،
                  <br />
                  <span className="text-indigo-300">شخصی‌تر</span> می‌شود.
                </h2>

                <p className="mt-7 max-w-sm text-base leading-8 text-slate-300">
                  نظر شما درباره‌ی تجربه شنیدن کتاب‌های صوتی، به ما کمک می‌کند
                  پیشنهادهای صوتی بهتری برای هر شنونده بسازیم.
                </p>
              </div>
            </div>

            {/* Floating book cards */}
            <div className="relative h-36">
              <div className="absolute right-0 top-3 h-40 w-36 rotate-[9deg] rounded-xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-sm" />

              <div className="absolute z-10 right-16 -top-6 h-40 w-36 rotate-[5deg] rounded-xl border border-indigo-300/20 bg-linear-to-br from-indigo-400/30 to-indigo-900/40 p-3 shadow-2xl">
                <div className="mt-4 h-1 w-1/2 rounded-full bg-indigo-300/70" />
                <div className="mt-2 h-1 w-full rounded-full bg-white/20" />
                <div className="mt-8 text-[7px] tracking-[0.2em] text-indigo-200">
                  VOICES
                </div>
              </div>

              <div className="absolute z-20 right-44 top-7 h-40 w-36 rotate-[-10deg] rounded-xl border border-orange-300/20 bg-linear-to-br from-orange-300/30 to-orange-900/30 p-3 shadow-2xl">
                <div className="mt-5 h-1 w-full rounded-full bg-orange-200/80" />
                <div className="mt-2 h-1 w-1/2 rounded-full bg-white/20" />
                <div className="mt-7 text-[7px] tracking-[0.2em] text-orange-100">
                  STORIES
                </div>
              </div>
            </div>

            <div className="mt-8 flex gap-8 text-xs text-slate-400">
              <span>تجربه شنیدن</span>
              <span>صدای بهتر</span>
              <span>پیشنهاد شخصی</span>
            </div>
          </div>
        </section>

        {/* =========================
            FORM
        ========================== */}
        <section className="flex w-full flex-col justify-center px-5 py-8 sm:px-10 sm:py-12 lg:w-[55%] lg:px-14 xl:px-20">
          {/* Mobile branding */}
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3949AB]/10">
                <AudioIcon className="h-5 w-5 text-[#3949AB]" />
              </div>

              <span className="text-sm font-bold text-[#3949AB]">
                ارزیابی کتاب صوتی
              </span>
            </div>

            <div className="text-xs font-medium text-[#9CA3AF]">
              PERSONALIZED AUDIO
            </div>
          </div>

          <div className="mx-auto w-full max-w-lg">
            {session && (
              <div className="mb-6 rounded-2xl border border-[#C9CCDC] bg-[#F4F6FF] px-4 py-4">
                <p className="text-[11px] font-bold tracking-[0.12em] text-[#667085]">
                  حساب فعال
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#172033]">
                  شما با «{session.username}» وارد هستید
                  {session.name && session.name !== session.username
                    ? ` · ${session.name}`
                    : ""}
                </p>
                <p className="mt-2 text-xs leading-6 text-[#667085]">
                  برای ورود با حساب دیگر، ابتدا خارج شوید یا مستقیم با حساب تازه وارد شوید.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={continuePath}
                    className="inline-flex items-center justify-center rounded-xl bg-[#3949AB] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#303F9F]"
                  >
                    ادامه با همین حساب
                  </Link>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void logoutCurrent()}
                    className="inline-flex rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-bold text-[#667085] transition hover:bg-[#F8F9FC] disabled:opacity-50"
                  >
                    خروج از این حساب
                  </button>
                </div>
              </div>
            )}

            {/* Heading */}
            <div>
              <p className="mb-3 text-sm font-semibold text-[#3949AB]">
                {session ? "ورود با حساب دیگر" : "شروع کنید"}
              </p>

              <h1 className="text-3xl font-black tracking-tight text-[#172033] sm:text-4xl">
                {mode === "register"
                  ? "حساب کاربری بسازید"
                  : mode === "forgot"
                    ? "تغییر رمز عبور"
                    : session
                      ? "تعویض حساب"
                      : "خوش برگشتید"}
              </h1>

              <p className="mt-3 text-sm leading-7 text-[#6B7280]">
                {mode === "register"
                  ? "با نام کاربری حساب بسازید و ارزیابی نمونه‌های صوتی را شروع کنید."
                  : mode === "forgot"
                    ? "نام کاربری و اطلاعات تماس ثبت‌شده را وارد کنید و رمز عبور تازه‌ای بگذارید."
                    : session
                      ? "نام کاربری و رمز حساب دیگری را وارد کنید تا جایگزین حساب فعلی شود."
                      : participantLoginHint()}
              </p>
              {mode === "login" && signupClosedNotice() && (
                <p className="mt-3 rounded-2xl border border-[#FFE3DE] bg-[#FFF7F6] px-4 py-3 text-xs leading-6 text-[#C2410C]">
                  {signupClosedNotice()}
                </p>
              )}
              <Link
                href="/"
                className="mt-3 inline-flex text-sm font-semibold text-[#3949AB] hover:text-[#2E3A8C]"
              >
                بازگشت به معرفی پژوهش
              </Link>
            </div>

            {mode !== "forgot" && SIGNUP_OPEN && (
              <div className="mt-8 rounded-2xl bg-[#F4F5F8] p-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => changeMode("register")}
                    className={`rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                      mode === "register"
                        ? "text-white bg-[#3949AB] shadow-[0_3px_12px_rgba(31,41,55,0.08)]"
                        : "text-[#8A92A3] hover:text-[#3949AB]"
                    }`}
                  >
                    ثبت‌نام
                  </button>

                  <button
                    type="button"
                    onClick={() => changeMode("login")}
                    className={`rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                      mode === "login"
                        ? "text-white bg-[#3949AB] shadow-[0_3px_12px_rgba(31,41,55,0.08)]"
                        : "text-[#8A92A3] hover:text-[#3949AB]"
                    }`}
                  >
                    ورود
                  </button>
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={onSubmit} className="mt-7 space-y-5">
              {mode === "forgot" ? (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    id="username"
                    label="نام کاربری"
                    value={username}
                    onChange={setUsername}
                    placeholder="مثلاً نازنین"
                    autoComplete="username"
                    minLength={2}
                    maxLength={80}
                  />
                  <Field
                    id="contactValue"
                    label="راه ارتباطی نوشته شده در مرحله اول"
                    value={contactValue}
                    onChange={setContactValue}
                    placeholder="تلفن، ایمیل یا شناسه ثبت‌شده"
                    minLength={3}
                    maxLength={120}
                  />
                </div>
              ) : (
                <Field
                  id="username"
                  label="نام کاربری"
                  value={username}
                  onChange={setUsername}
                  placeholder="مثلاً نازنین"
                  autoComplete="username"
                  minLength={2}
                  maxLength={80}
                />
              )}
              {mode === "register" && (
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="contactType"
                      className="mb-2 block text-sm font-bold text-[#263044]"
                    >
                      راه ارتباطی
                      <span className="mr-1 text-red-500">*</span>
                      <span className="text-xs text-neutral-400 ms-1">
                        (برای ارسال نتایج شخصی سازی‌شده برای شما. می‌توانید راه
                        ارتباطی را تغییر دهید)
                      </span>
                    </label>
                    <div>
                      <SelectInput
                        id="contactType"
                        value={contactType}
                        onChange={(e) => setContactType(e.target.value)}
                      >
                        <option value="telegram">تلگرام</option>
                        <option value="email">ایمیل</option>
                        <option value="phone">تلفن</option>
                        <option value="other">سایر</option>
                      </SelectInput>
                    </div>
                  </div>
                  <Field
                    id="contactValue"
                    label={contactType === "email" ? "ایمیل" : contactType === "telegram" ? "آیدی تلگرام  " : contactType === "phone" ? "تلفن" : "شناسه ارتباطی"}
                    value={contactValue}
                    onChange={setContactValue}
                    placeholder={
                      contactType === "phone"
                        ? "مثلاً ۰۹۱۲۱۲۳۴۵۶۷"
                        : contactType === "email"
                          ? "name@example.com"
                          : contactType === "telegram"
                            ? "مثلاً @username"
                            : contactType === "whatsapp"
                              ? "مثلاً ۰۹۱۲۱۲۳۴۵۶۷"
                              : "شماره، ایمیل یا شناسه ارتباطی"
                    }
                    minLength={3}
                    maxLength={120}
                    dir={contactType === "email" ? "ltr" : "rtl"}
                    textAlign={contactType === "email" ? "left" : "right"}
                  />
                </div>
              )}

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-bold text-[#263044]"
                >
                  {mode === "forgot" ? "رمز عبور جدید" : "رمز عبور"}
                  <span className="mr-1 text-red-500">*</span>
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={mode === "login" ? 1 : 6}
                    maxLength={100}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    className="h-13 w-full rounded-xl border border-[#E3E6EC] bg-white px-4 pl-12 text-[#1F2937] outline-none transition placeholder:text-[#B5BAC5] focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/8"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"
                    }
                    className={`cursor-pointer absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#9CA3AF] transition ${showPassword ? "text-[#3949AB] bg-[#F4F5F8]" : "text-[#9CA3AF]"}`}
                  >
                    <EyeIcon />
                  </button>
                </div>
              </div>

              {mode === "forgot" && (
                <Field
                  id="confirmPassword"
                  label="تکرار رمز عبور جدید"
                  type="password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={100}
                />
              )}

              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => changeMode("forgot")}
                  className="text-sm font-semibold text-[#3949AB] transition hover:text-[#29378C]"
                >
                  رمز عبور را یادتان نیست؟
                </button>
              )}

              {mode === "forgot" && (
                <button
                  type="button"
                  onClick={() => changeMode("login")}
                  className="text-sm font-semibold text-[#3949AB] transition hover:text-[#29378C]"
                >
                  بازگشت به ورود
                </button>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="group relative mt-2 flex h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#FF6B5E] px-6 text-base font-bold text-white shadow-[0_8px_24px_rgba(255,107,94,0.20)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(255,107,94,0.28)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                <span>
                  {submitting
                    ? "لطفاً صبر کنید..."
                    : mode === "register"
                      ? "ساخت حساب و شروع"
                      : mode === "forgot"
                        ? "تغییر رمز عبور"
                        : STAGE1_OPEN
                          ? "ورود به مرحله اول"
                          : participantEntryCta()}
                </span>

                {!submitting && <ArrowIcon />}
              </button>
            </form>

            {/* Bottom note */}
            <p className="mt-7 text-center text-xs leading-6 text-[#9CA3AF]">
              {mode === "register"
                ? "با ثبت‌نام، آماده‌اید تجربه شنیدن خود را با ما به اشتراک بگذارید."
                : mode === "forgot"
                  ? "برای تغییر رمز عبور، نام کاربری و اطلاعات تماسی که هنگام ثبت‌نام وارد کرده‌اید لازم است."
                  : "اطلاعات حساب شما فقط برای ادامه فرایند ارزیابی استفاده می‌شود."}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

/* =========================
   Reusable field
========================= */

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  optional?: boolean;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  type?: string;
  dir?: "ltr" | "rtl";
  textAlign?: "left" | "right";
};

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  optional,
  autoComplete,
  minLength,
  maxLength,
  type = "text",
  dir = "rtl",
  textAlign = "right",
}: FieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-bold text-[#263044]"
      >
        {label}
        {optional ? (
          <span className="mr-1.5 font-normal text-[#9CA3AF]">(اختیاری)</span>
        ) : (
          <span className="mr-1 text-red-500">*</span>
        )}
      </label>

      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={!optional}
        minLength={minLength}
        maxLength={maxLength}
        autoComplete={autoComplete}
        dir={dir}
        style={{
          textAlign,
        }}
        className="h-13 w-full rounded-xl border border-[#E3E6EC] bg-white px-4 text-[#1F2937] outline-none transition placeholder:text-[#B5BAC5] focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/8"
      />
    </div>
  );
}

/* =========================
   Icons
========================= */

function AudioIcon({
  className = "h-5 w-5 text-white",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M4 10v4" />
      <path d="M8 7v10" />
      <path d="M12 4v16" />
      <path d="M16 7v10" />
      <path d="M20 10v4" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5 transition-transform group-hover:-translate-x-1"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}
