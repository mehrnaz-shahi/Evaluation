"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { storeAudio } from "@/lib/admin-audio-client";
import { storeNarratorImage } from "@/lib/admin-image-client";

type Narrator = {
  id: string;
  name: string;
  imageUrl: string;
  voiceSampleUrl: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

function wrapIndex(index: number, count: number) {
  return ((index % count) + count) % count;
}

function wrapDelta(index: number, active: number, count: number) {
  let delta = index - active;
  const half = count / 2;
  while (delta > half) delta -= count;
  while (delta < -half) delta += count;
  return delta;
}

function Arrow({ left = false }: { left?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`h-4 w-4 ${left ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M5 12h14M14 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function NarratorListClient() {
  const router = useRouter();
  const [narrators, setNarrators] = useState<Narrator[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [order, setOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);

  const activeNarrator = narrators[activeIndex] ?? null;
  const editing = useMemo(
    () => narrators.find((item) => item.id === editingId) ?? null,
    [editingId, narrators],
  );

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch("/api/admin/narrators");
        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "دریافت فهرست راوی‌ها انجام نشد.");
        setNarrators(data.narrators || []);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (formOpen || narrators.length < 2) return;
      if (event.key === "ArrowLeft") {
        setActiveIndex((current) => wrapIndex(current + 1, narrators.length));
      }
      if (event.key === "ArrowRight") {
        setActiveIndex((current) => wrapIndex(current - 1, narrators.length));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formOpen, narrators.length]);

  function clearForm() {
    setEditingId(null);
    setName("");
    setOrder(String(narrators.length));
    setIsActive(true);
    setImageFile(null);
    setAudioFile(null);
  }

  function openCreate() {
    clearForm();
    setFormOpen(true);
    setError("");
  }

  function openEdit(narrator: Narrator) {
    setEditingId(narrator.id);
    setName(narrator.name);
    setOrder(String(narrator.order));
    setIsActive(narrator.isActive);
    setImageFile(null);
    setAudioFile(null);
    setFormOpen(true);
    setError("");
  }

  function closeForm() {
    setFormOpen(false);
    clearForm();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!editing && (!imageFile || !audioFile)) {
      setError("برای راوی جدید، تصویر و نمونه صدا را انتخاب کنید.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const [imageUrl, voiceSampleUrl] = await Promise.all([
        imageFile ? storeNarratorImage(imageFile) : Promise.resolve(""),
        audioFile ? storeAudio(audioFile) : Promise.resolve(""),
      ]);
      const response = await fetch(
        editing ? `/api/admin/narrators/${editing.id}` : "/api/admin/narrators",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            order: Math.max(0, Number.parseInt(order, 10) || 0),
            isActive,
            ...(imageUrl ? { imageUrl } : {}),
            ...(voiceSampleUrl ? { voiceSampleUrl } : {}),
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ذخیره راوی انجام نشد.");

      if (editing) {
        setNarrators((current) =>
          current
            .map((item) => (item.id === editing.id ? data.narrator : item))
            .sort((a, b) => a.order - b.order),
        );
      } else {
        setNarrators((current) =>
          [...current, data.narrator].sort((a, b) => a.order - b.order),
        );
      }
      closeForm();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ذخیره راوی انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNarrator(narrator: Narrator) {
    if (!window.confirm(`راوی «${narrator.name}» و فایل‌های او حذف شوند؟`)) return;
    setBusyId(narrator.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/narrators/${narrator.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "حذف راوی انجام نشد.");
      setNarrators((current) => current.filter((item) => item.id !== narrator.id));
      setActiveIndex((current) => Math.max(0, Math.min(current, narrators.length - 2)));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "حذف راوی انجام نشد.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminShell active="narrators" title="مدیریت راوی‌ها">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-[#344054]">{narrators.length} راوی</p>
          <p className="mt-1 text-xs text-[#98A2B3]">
            تصویر راوی و نمونه صدای کوتاه او را مدیریت کنید.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center rounded-xl bg-[#3949AB] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#303F9F]"
        >
          افزودن راوی
        </button>
      </div>

      {error && (
        <p className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid min-h-96 place-items-center rounded-3xl border border-[#E7E9EF] bg-white">
          <p className="text-sm text-[#667085]">در حال بارگذاری راوی‌ها...</p>
        </div>
      ) : narrators.length === 0 ? (
        <div className="grid min-h-96 place-items-center rounded-3xl border border-dashed border-[#DDE1E8] bg-white p-8 text-center">
          <div>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#EEF0FF] text-2xl text-[#3949AB]">
              ♪
            </span>
            <h2 className="mt-5 text-lg font-extrabold">هنوز راوی‌ای اضافه نشده است</h2>
            <p className="mt-2 text-sm text-[#667085]">اولین راوی، تصویر و نمونه صدایش را ثبت کنید.</p>
            <button type="button" onClick={openCreate} className="mt-5 text-sm font-bold text-[#3949AB]">
              افزودن اولین راوی
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-3xl border border-[#E7E9EF] bg-[#101322] px-4 py-8 text-white shadow-[0_18px_50px_rgba(16,19,34,.12)]">
            <div className="mx-auto max-w-5xl">
              <div className="flex items-center justify-between gap-4 px-2">
                <div>
                  <p className="text-[10px] font-bold tracking-[.2em] text-white/45">NARRATOR CAPSULES</p>
                  <h2 className="mt-2 text-xl font-black">صدای هر راوی را پیدا کنید</h2>
                </div>
                <p className="text-xs tabular-nums text-white/45">
                  {String(activeIndex + 1).padStart(2, "0")} / {String(narrators.length).padStart(2, "0")}
                </p>
              </div>

              <div className="relative mt-5 h-107.5 perspective-[1300px] sm:h-125">
                <div className="absolute inset-0 transform-3d">
                  {narrators.map((narrator, index) => {
                    const delta = wrapDelta(index, activeIndex, narrators.length);
                    const distance = Math.abs(delta);
                    const visible = distance <= 3;
                    return (
                      <button
                        key={narrator.id}
                        type="button"
                        aria-label={`انتخاب ${narrator.name}`}
                        aria-pressed={index === activeIndex}
                        onClick={() => setActiveIndex(index)}
                        className="absolute top-1/2 left-1/2 h-87.5 w-37.5 origin-center -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[999px] border border-white/20 bg-[#252A42] text-right shadow-[0_28px_70px_rgba(0,0,0,.42)] transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(.16,1,.3,1)] sm:h-105 sm:w-46"
                        style={{
                          opacity: visible ? Math.max(0.28, 1 - distance * 0.2) : 0,
                          filter: `saturate(${Math.max(0.35, 1 - distance * 0.2)})`,
                          pointerEvents: visible ? "auto" : "none",
                          zIndex: 20 - Math.round(distance),
                          transform: `translate(-50%, -50%) translateX(${delta * 138}px) translateZ(${-distance * 145}px) rotateY(${delta * -9}deg) scale(${Math.max(0.7, 1 - distance * 0.08)})`,
                        }}
                      >
                        <img
                          src={narrator.imageUrl}
                          alt={narrator.name}
                          draggable={false}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <span className="absolute inset-0 bg-linear-to-t from-black/85 via-black/5 to-white/5" />
                        {!narrator.isActive && (
                          <span className="absolute top-5 right-1/2 translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[10px] font-bold backdrop-blur">
                            غیرفعال
                          </span>
                        )}
                        <span className="absolute inset-x-0 bottom-0 p-6 text-center">
                          <span className="block text-lg font-black">{narrator.name}</span>
                          <span className="mt-1 block text-[10px] tracking-[.15em] text-white/55">VOICE ARTIST</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mx-auto flex max-w-xl items-center justify-center gap-3">
                <button
                  type="button"
                  aria-label="راوی قبلی"
                  onClick={() =>
                    setActiveIndex((current) => wrapIndex(current - 1, narrators.length))
                  }
                  className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/75 transition hover:bg-white hover:text-[#101322]"
                >
                  <Arrow />
                </button>
                <div className="flex items-center gap-1.5">
                  {narrators.map((narrator, index) => (
                    <button
                      key={narrator.id}
                      type="button"
                      aria-label={narrator.name}
                      onClick={() => setActiveIndex(index)}
                      className={`h-1.5 rounded-full transition-all ${
                        index === activeIndex ? "w-7 bg-white" : "w-1.5 bg-white/30"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="راوی بعدی"
                  onClick={() =>
                    setActiveIndex((current) => wrapIndex(current + 1, narrators.length))
                  }
                  className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/75 transition hover:bg-white hover:text-[#101322]"
                >
                  <Arrow left />
                </button>
              </div>
            </div>
          </section>

          {activeNarrator && (
            <section className="mt-5 grid gap-4 rounded-2xl border border-[#E7E9EF] bg-white p-5 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold">{activeNarrator.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      activeNarrator.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {activeNarrator.isActive ? "فعال" : "غیرفعال"}
                  </span>
                </div>
                <audio
                  key={activeNarrator.voiceSampleUrl}
                  controls
                  preload="metadata"
                  className="mt-4 h-11 w-full max-w-xl"
                  src={activeNarrator.voiceSampleUrl}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(activeNarrator)}
                  className="rounded-xl border border-[#DDE1E8] px-4 py-2.5 text-xs font-bold text-[#344054] hover:bg-[#F8F9FC]"
                >
                  ویرایش
                </button>
                <button
                  type="button"
                  disabled={busyId === activeNarrator.id}
                  onClick={() => deleteNarrator(activeNarrator)}
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-40"
                >
                  {busyId === activeNarrator.id ? "..." : "حذف"}
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#101322]/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={submit}
            className="my-6 w-full max-w-xl rounded-3xl border border-white/60 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold tracking-[.18em] text-[#98A2B3]">NARRATOR</p>
                <h2 className="mt-1 text-xl font-extrabold">
                  {editing ? "ویرایش راوی" : "افزودن راوی"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="grid h-9 w-9 place-items-center rounded-full bg-[#F3F4F7] text-[#667085]"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid gap-5">
              <label className="text-xs font-bold text-[#344054]">
                نام راوی
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                  className="mt-2 w-full rounded-xl border border-[#DDE1E8] bg-[#FAFBFC] px-4 py-3 text-sm outline-none focus:border-[#3949AB]"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-bold text-[#344054]">
                  تصویر راوی
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    required={!editing}
                    onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                    className="mt-2 block w-full rounded-xl border border-[#DDE1E8] bg-[#FAFBFC] p-3 text-xs file:ml-2 file:rounded-lg file:border-0 file:bg-[#3949AB] file:px-3 file:py-2 file:font-bold file:text-white"
                  />
                  {editing && (
                    <span className="mt-2 block font-normal text-[#98A2B3]">برای حفظ تصویر فعلی خالی بگذارید.</span>
                  )}
                </label>

                <label className="text-xs font-bold text-[#344054]">
                  نمونه صدا
                  <input
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/webm,audio/aac,.mp3,.wav,.ogg,.m4a,.webm,.aac"
                    required={!editing}
                    onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)}
                    className="mt-2 block w-full rounded-xl border border-[#DDE1E8] bg-[#FAFBFC] p-3 text-xs file:ml-2 file:rounded-lg file:border-0 file:bg-[#3949AB] file:px-3 file:py-2 file:font-bold file:text-white"
                  />
                  {editing && (
                    <span className="mt-2 block font-normal text-[#98A2B3]">برای حفظ صدا فعلی خالی بگذارید.</span>
                  )}
                </label>
              </div>

              <div className="grid items-end gap-4 sm:grid-cols-2">
                <label className="text-xs font-bold text-[#344054]">
                  ترتیب نمایش
                  <input
                    type="number"
                    min={0}
                    value={order}
                    onChange={(event) => setOrder(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-[#DDE1E8] bg-[#FAFBFC] px-4 py-3 text-sm outline-none focus:border-[#3949AB]"
                  />
                </label>
                <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[#DDE1E8] bg-[#FAFBFC] px-4 py-3 text-xs font-bold text-[#344054]">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(event) => setIsActive(event.target.checked)}
                    className="h-4 w-4 accent-[#3949AB]"
                  />
                  راوی فعال باشد
                </label>
              </div>
            </div>

            <div className="mt-7 flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {saving ? "در حال بارگذاری و ذخیره..." : "ذخیره راوی"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-[#DDE1E8] px-5 py-3 text-sm font-bold text-[#667085]"
              >
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
