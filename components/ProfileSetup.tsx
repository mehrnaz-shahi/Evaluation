"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import ProfileFields, {
  type ProfileFormValues,
} from "@/components/ProfileFields";

export default function ProfileSetup({ name }: { name: string }) {
  const router = useRouter();
  const [values, setValues] = useState<ProfileFormValues>({
    age: "",
    audiobooksListened: "",
    favoriteGenre: "",
    gender: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age: values.age.trim() ? Number(values.age) : null,
          audiobooksListened: values.audiobooksListened.trim()
            ? Number(values.audiobooksListened)
            : null,
          favoriteGenre: values.favoriteGenre || null,
          gender: values.gender || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ثبت اطلاعات انجام نشد.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="grid min-h-screen place-items-center bg-[#F7F8FA] p-5"
    >
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-5 rounded-[28px] bg-white p-6 shadow-[0_12px_40px_rgba(31,41,55,0.06)] sm:p-8"
      >
        <p className="text-sm font-semibold text-[#3949AB]">سلام {name}</p>
        <h1 className="text-xl font-black">قبل از نمونه اول، چند سؤال کوتاه</h1>
        <p className="text-xs leading-6 text-[#8B919D]">
          این اطلاعات برای تحلیل پژوهش استفاده می‌شود و پر کردن آن اختیاری است.
        </p>
        <ProfileFields values={values} onChange={setValues} required={false} />
        {error && (
          <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full rounded-xl bg-[#FF6B5E] text-sm font-bold text-white disabled:opacity-50"
        >
          {submitting ? "در حال ذخیره..." : "ادامه ارزیابی"}
        </button>
      </form>
    </main>
  );
}
