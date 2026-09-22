"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import ConfirmModal from "@/components/ConfirmModal";
import { toastError, toastSuccess } from "@/components/ToastHost";
import { Edit3, Search, Trash, XIcon } from "lucide-react";

type Genre = {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
  _count?: { samples: number };
};

type GenreModal = { mode: "create" } | { mode: "edit"; genre: Genre };

export default function GenreListClient() {
  const router = useRouter();
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<GenreModal | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Genre | null>(null);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/genres");
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (!res.ok) throw new Error("خطا در دریافت ژانرها.");
        const data = await res.json();
        setGenres(data.genres || []);
      } catch (e) {
        toastError(e instanceof Error ? e.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, submitting]);

  function openCreate() {
    setModal({ mode: "create" });
    setName("");
  }

  function openEdit(genre: Genre) {
    setModal({ mode: "edit", genre });
    setName(genre.name);
  }

  function closeModal() {
    if (submitting) return;
    setModal(null);
    setName("");
  }

  async function submitGenre(event: FormEvent) {
    event.preventDefault();
    if (!modal) return;
    setSubmitting(true);
    try {
      const trimmed = name.trim();
      const res = await fetch(
        modal.mode === "create"
          ? "/api/admin/genres"
          : `/api/admin/genres/${modal.genre.id}`,
        {
          method: modal.mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmed }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (modal.mode === "create"
              ? "افزودن ژانر انجام نشد."
              : "ویرایش ژانر انجام نشد."),
        );
      }

      if (modal.mode === "create") {
        setGenres((prev) =>
          [...prev, data.genre].sort((a, b) =>
            a.name.localeCompare(b.name, "fa"),
          ),
        );
        toastSuccess("ژانر با موفقیت افزوده شد.");
      } else {
        setGenres((prev) =>
          prev
            .map((item) =>
              item.id === modal.genre.id ? { ...item, ...data.genre } : item,
            )
            .sort((a, b) => a.name.localeCompare(b.name, "fa")),
        );
        toastSuccess("تغییرات ژانر ذخیره شد.");
      }
      setModal(null);
      setName("");
    } catch (e) {
      toastError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setSubmitting(false);
    }
  }

  async function requestDeleteGenre(genre: Genre) {
    const sampleCount = genre._count?.samples ?? 0;
    if (sampleCount > 0) {
      toastError("ابتدا نمونه‌های این ژانر را حذف کنید.");
      return;
    }
    setPendingDelete(genre);
  }

  async function confirmDeleteGenre() {
    if (!pendingDelete) return;
    const genre = pendingDelete;
    setBusyId(genre.id);
    try {
      const res = await fetch(`/api/admin/genres/${genre.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حذف ژانر انجام نشد.");
      setGenres((prev) => prev.filter((item) => item.id !== genre.id));
      setPendingDelete(null);
      toastSuccess("ژانر حذف شد.");
    } catch (e) {
      toastError(e instanceof Error ? e.message : "حذف ژانر انجام نشد.");
    } finally {
      setBusyId("");
    }
  }

  const filteredGenres = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fa");
    if (!query) return genres;
    return genres.filter((genre) =>
      genre.name.toLocaleLowerCase("fa").includes(query),
    );
  }, [genres, search]);

  const totalSamples = genres.reduce(
    (total, genre) => total + (genre._count?.samples ?? 0),
    0,
  );

  return (
    <AdminShell active="genres" title="مدیریت ژانرها">
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-linear-to-l from-[#20275F] via-[#3949AB] to-[#6574D8] p-6 text-white shadow-[0_20px_50px_rgba(57,73,171,.18)] md:p-8">
        <span className="absolute -top-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-[.2em] text-white/50">
              CONTENT TAXONOMY
            </p>
            <h2 className="mt-2 text-2xl font-black">کتابخانه ژانرها</h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-white/65">
              دسته‌بندی نمونه‌های صوتی را مرتب نگه دارید و عملکرد هر ژانر را
              سریع ببینید.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-[#303A8C] shadow-lg transition hover:scale-[1.02]"
          >
            <span className="text-lg">＋</span>
            افزودن ژانر
          </button>
        </div>
      </section>

      {loading ? (
        <div className="grid min-h-72 place-items-center rounded-3xl border border-[#E7E9EF] bg-white">
          <p className="text-sm text-[#6B7280]">در حال بارگذاری ژانرها...</p>
        </div>
      ) : genres.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#DDE1E8] bg-white px-5 py-20 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#EEF0FF] text-2xl text-[#3949AB]">
            ◈
          </span>
          <p className="mt-5 text-base font-extrabold text-[#344054]">
            هنوز ژانری تعریف نشده است.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex text-sm font-bold text-[#3949AB]"
          >
            اولین ژانر را بسازید
          </button>
        </div>
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto_auto] items-center">
            <label className="relative">
              <Search
                className="absolute top-1/2 right-4 -translate-y-1/2 text-[#98A2B3]"
                size={17}
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="جست‌وجوی ژانر..."
                className="w-full rounded-2xl border border-[#E2E5EB] bg-white py-4.5 pr-11 pl-4 text-sm outline-none shadow-[0_6px_22px_rgba(31,41,55,.035)] transition focus:border-[#3949AB] focus:ring-4 focus:ring-[#3949AB]/10"
              />
            </label>
            <div className="rounded-2xl border border-[#E7E9EF] bg-white px-5 py-3 text-center">
              <p className="text-[10px] text-[#98A2B3]">ژانرها</p>
              <p className="font-black text-[#344054]">{genres.length}</p>
            </div>
            <div className="rounded-2xl border border-[#E7E9EF] bg-white px-5 py-3 text-center">
              <p className="text-[10px] text-[#98A2B3]">کل نمونه‌ها</p>
              <p className="font-black text-[#344054]">{totalSamples}</p>
            </div>
          </div>

          {filteredGenres.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#DDE1E8] bg-white px-5 py-14 text-center text-sm font-bold text-[#667085]">
              ژانری با این نام پیدا نشد.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredGenres.map((genre, index) => {
                const sampleCount = genre._count?.samples ?? 0;
                const tones = [
                  "from-violet-100 to-indigo-50 text-violet-700",
                  "from-amber-100 to-orange-50 text-amber-700",
                  "from-emerald-100 to-teal-50 text-emerald-700",
                  "from-rose-100 to-pink-50 text-rose-700",
                  "from-sky-100 to-cyan-50 text-sky-700",
                  "from-fuchsia-100 to-purple-50 text-fuchsia-700",
                ];
                return (
                  <article
                    key={genre.id}
                    className="group relative overflow-hidden rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_28px_rgba(31,41,55,.035)] transition hover:-translate-y-1 hover:border-[#C9CCDC] hover:shadow-[0_18px_42px_rgba(31,41,55,.08)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`grid h-12 w-12 place-items-center rounded-2xl bg-linear-to-br text-lg font-black ${tones[index % tones.length]}`}
                      >
                        {genre.name.charAt(0)}
                      </span>
                      <span className="rounded-full bg-[#F5F6F8] px-3 py-1 text-[10px] font-bold text-[#667085]">
                        {sampleCount} نمونه
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-extrabold text-[#111827]">
                      {genre.name}
                    </h3>
                    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-[#EEF0F4]">
                      <div
                        className="h-full rounded-full bg-[#3949AB]"
                        style={{
                          width: `${totalSamples ? Math.max(8, (sampleCount / totalSamples) * 100) : 0}%`,
                        }}
                      />
                    </div>
                    <div className="mt-5 flex items-center gap-2 border-t border-[#F0F1F5] pt-4">
                      <Link
                        href={`/admin/genres/${genre.id}`}
                        className="flex-1 rounded-xl bg-[#3949AB] px-3 py-2.5 text-center text-xs font-bold text-white hover:bg-[#303F9F]"
                      >
                        مشاهده
                      </Link>
                      <button
                        type="button"
                        aria-label={`ویرایش ${genre.name}`}
                        onClick={() => openEdit(genre)}
                        className="grid h-9 w-9 place-items-center rounded-xl border border-[#E2E5EB] text-xs font-bold text-[#344054] hover:bg-[#F8F9FC]"
                      >
                        <Edit3 size={17} />
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف ${genre.name}`}
                        disabled={busyId === genre.id}
                        onClick={() => void requestDeleteGenre(genre)}
                        className="grid h-9 w-9 place-items-center rounded-xl border border-red-100 bg-red-50 text-sm font-bold text-red-600 hover:bg-red-100 disabled:opacity-40"
                      >
                        {busyId === genre.id ? "…" : <Trash size={17} />}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {modal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#101322]/55 p-4 backdrop-blur-sm"
          onClick={closeModal}
        >
          <form
            onSubmit={submitGenre}
            onClick={(event) => event.stopPropagation()}
            className="my-6 w-full max-w-md rounded-3xl border border-white/60 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold tracking-[.18em] text-[#98A2B3]">
                  GENRE
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-[#111827]">
                  {modal.mode === "create" ? "افزودن ژانر" : "ویرایش ژانر"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="grid h-9 w-9 place-items-center rounded-full bg-[#F3F4F7] text-[#667085] disabled:opacity-40"
              >
                <XIcon size={16} />
              </button>
            </div>

            <p className="mt-3 text-xs leading-6 text-[#98A2B3]">
              نام ژانر را وارد کنید. این نام در ارزیابی و نمونه‌های صوتی نمایش
              داده می‌شود.
            </p>

            <label
              htmlFor="genre-modal-name"
              className="mt-5 block text-xs font-bold text-[#344054]"
            >
              نام ژانر
              <input
                id="genre-modal-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                autoFocus
                minLength={2}
                maxLength={80}
                placeholder="مثلاً داستانی"
                className="mt-2 w-full rounded-xl border border-[#E2E5EB] bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition focus:border-[#3949AB] focus:bg-white focus:ring-4 focus:ring-[#3949AB]/10"
              />
            </label>

            <div className="mt-6 flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#303F9F] disabled:opacity-40"
              >
                {submitting
                  ? "در حال ذخیره..."
                  : modal.mode === "create"
                    ? "افزودن ژانر"
                    : "ذخیره تغییرات"}
              </button>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="rounded-xl border border-[#DDE1E8] px-5 py-3 text-sm font-bold text-[#667085] disabled:opacity-40"
              >
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="حذف ژانر"
        description={
          pendingDelete
            ? `ژانر «${pendingDelete.name}» حذف شود؟ این عمل قابل بازگشت نیست.`
            : ""
        }
        confirmLabel="حذف ژانر"
        loading={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onConfirm={() => void confirmDeleteGenre()}
        onCancel={() => {
          if (!busyId) setPendingDelete(null);
        }}
      />
    </AdminShell>
  );
}
