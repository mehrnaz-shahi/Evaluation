"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import ConfirmModal from "@/components/ConfirmModal";
import ModalShell from "@/components/ModalShell";
import { toastError, toastSuccess } from "@/components/ToastHost";

type SuggestedBook = {
  id: string;
  name: string;
  narrator: string | null;
  translator: string | null;
  url: string | null;
  description: string | null;
  order: number;
  isActive: boolean;
};

const emptyForm = {
  name: "",
  narrator: "",
  translator: "",
  url: "",
  description: "",
  order: "0",
  isActive: true,
};

export default function SuggestedBookListClient() {
  const router = useRouter();
  const [books, setBooks] = useState<SuggestedBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SuggestedBook | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<SuggestedBook | null>(
    null,
  );
  const [busyId, setBusyId] = useState("");
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch("/api/admin/suggested-books");
        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (!response.ok) throw new Error("خطا در دریافت کتاب‌های پیشنهادی.");
        const data = await response.json();
        setBooks(data.books || []);
      } catch (error) {
        toastError(error instanceof Error ? error.message : "خطای ناشناخته");
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, order: String(books.length) });
    setModalOpen(true);
  }

  function openEdit(book: SuggestedBook) {
    setEditing(book);
    setForm({
      name: book.name,
      narrator: book.narrator || "",
      translator: book.translator || "",
      url: book.url || "",
      description: book.description || "",
      order: String(book.order),
      isActive: book.isActive,
    });
    setModalOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (form.name.trim().length < 2) {
      toastError("نام کتاب را وارد کنید.");
      return;
    }

    setSubmitting(true);
    const payload = {
      name: form.name.trim(),
      narrator: form.narrator.trim(),
      translator: form.translator.trim(),
      url: form.url.trim(),
      description: form.description.trim(),
      characterName: null,
      order: Number(form.order) || 0,
      isActive: form.isActive,
    };

    try {
      if (editing) {
        const response = await fetch(
          `/api/admin/suggested-books/${editing.id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        const data = await response.json().catch(() => ({ error: "" }));
        if (!response.ok)
          throw new Error(data.error || "ویرایش کتاب انجام نشد.");
        setBooks((current) =>
          current.map((item) => (item.id === editing.id ? data.book : item)),
        );
        toastSuccess("کتاب به‌روزرسانی شد.");
      } else {
        const response = await fetch("/api/admin/suggested-books", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json().catch(() => ({ error: "" }));
        if (!response.ok)
          throw new Error(data.error || "ایجاد کتاب انجام نشد.");
        setBooks((current) =>
          [...current, data.book].sort((a, b) => a.order - b.order),
        );
        toastSuccess("کتاب پیشنهادی اضافه شد.");
      }
      setModalOpen(false);
      setEditing(null);
    } catch (error) {
      toastError(
        error instanceof Error ? error.message : "ذخیره کتاب انجام نشد.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    try {
      const response = await fetch(
        `/api/admin/suggested-books/${pendingDelete.id}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => ({ error: "" }));
      if (!response.ok) throw new Error(data.error || "حذف کتاب انجام نشد.");
      setBooks((current) =>
        current.filter((item) => item.id !== pendingDelete.id),
      );
      setPendingDelete(null);
      toastSuccess("کتاب حذف شد.");
    } catch (error) {
      toastError(
        error instanceof Error ? error.message : "حذف کتاب انجام نشد.",
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminShell active="suggested-books" title="کتاب‌های پیشنهادی">
      <div className="space-y-5 sm:space-y-6">
        <section className="relative isolate overflow-hidden rounded-4xl bg-[#171D48] p-6 text-white shadow-[0_24px_70px_rgba(23,29,72,.22)] sm:p-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(118,132,255,.35),transparent_28%),radial-gradient(circle_at_80%_100%,rgba(93,76,210,.3),transparent_35%)]" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="text-[10px] font-bold tracking-[.24em] text-indigo-200/55">
                SUGGESTED BOOKS
              </p>
              <h2 className="mt-3 text-3xl font-black leading-tight">
                کتاب‌های پیشنهادی
              </h2>
              <p className="mt-3 text-sm leading-7 text-indigo-100/55">
                کتاب‌های عمومی پیشنهادی را با نام، نویسنده، مترجم، لینک و توضیح
                مدیریت کنید. پیشنهادهای شخصی هر کاربر در پروفایل همان کاربر دیده
                می‌شود.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-black text-[#273273] shadow-xl transition hover:-translate-y-0.5"
            >
              <Plus size={18} />
              کتاب جدید
            </button>
          </div>
        </section>

        {loading ? (
          <div className="grid min-h-72 place-items-center rounded-3xl border border-[#E8EAF0] bg-white">
            <Loader2 className="animate-spin text-[#3949AB]" size={28} />
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D9DDE7] bg-white px-5 py-16 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#EEF0FF] text-[#3949AB]">
              <BookOpen size={28} />
            </span>
            <h3 className="mt-5 font-black text-[#101828]">
              هنوز کتابی اضافه نشده
            </h3>
            <p className="mt-2 text-sm text-[#98A2B3]">
              اولین کتاب پیشنهادی را بسازید.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white"
            >
              افزودن کتاب
            </button>
          </div>
        ) : (
          <section className="grid gap-4 lg:grid-cols-2">
            {books.map((book) => (
              <article
                key={book.id}
                className="group rounded-2xl border border-slate-200/70 bg-white p-5 transition-colors duration-200 hover:border-indigo-200"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    {/* Title + status */}
                    <div className="flex items-center gap-2">
                      <h3
                        title={book.name}
                        className="truncate text-sm font-bold tracking-tight text-slate-900"
                      >
                        {book.name}
                      </h3>

                      {!book.isActive && (
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          غیرفعال
                        </span>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {book.narrator && (
                        <span className="rounded-md bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
                          <span className="text-slate-400">نویسنده</span>
                          <span className="mx-1">·</span>
                          {book.narrator}
                        </span>
                      )}

                      {book.translator && (
                        <span className="rounded-md bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
                          <span className="text-slate-400">مترجم</span>
                          <span className="mx-1">·</span>
                          {book.translator}
                        </span>
                      )}

                      {!book.narrator && !book.translator && (
                        <span className="text-xs text-slate-400">
                          بدون نویسنده یا مترجم
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    {book.description && (
                      <p className="mt-3 line-clamp-2 text-[13px] leading-6 text-slate-500">
                        {book.description}
                      </p>
                    )}

                    {/* Book link */}
                    {book.url && (
                      <a
                        href={book.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-800"
                      >
                        <ExternalLink size={13} />
                        مشاهده کتاب
                      </a>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`ویرایش ${book.name}`}
                      onClick={() => openEdit(book)}
                      className="grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      <Pencil size={15} strokeWidth={1.8} />
                    </button>

                    <button
                      type="button"
                      aria-label={`حذف ${book.name}`}
                      disabled={busyId === book.id}
                      onClick={() => setPendingDelete(book)}
                      className="grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyId === book.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} strokeWidth={1.8} />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>

      <ModalShell
        open={modalOpen}
        onClose={() => {
          if (!submitting) {
            setModalOpen(false);
            setEditing(null);
          }
        }}
        closeDisabled={submitting}
        panelClassName="max-w-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#EEF0F4] px-5 py-5 sm:px-6">
          <div>
            <p className="text-[10px] font-bold tracking-[.18em] text-[#98A2B3]">
              BOOK
            </p>
            <h2 className="mt-1 text-lg font-black text-[#1D2939]">
              {editing ? "ویرایش کتاب پیشنهادی" : "کتاب پیشنهادی جدید"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="بستن"
            disabled={submitting}
            onClick={() => {
              setModalOpen(false);
              setEditing(null);
            }}
            className="grid h-9 w-9 place-items-center rounded-xl bg-[#F3F4F7] text-[#667085] disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
            <label className="block text-xs font-extrabold text-[#344054]">
              نام کتاب
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                required
                minLength={2}
                className="mt-2 w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-base outline-none focus:border-[#3949AB] focus:bg-white"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-extrabold text-[#344054]">
                نویسنده
                <input
                  value={form.narrator}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      narrator: event.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-base outline-none focus:border-[#3949AB] focus:bg-white"
                />
              </label>
              <label className="block text-xs font-extrabold text-[#344054]">
                مترجم
                <input
                  value={form.translator}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      translator: event.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-base outline-none focus:border-[#3949AB] focus:bg-white"
                />
              </label>
            </div>
            <label className="block text-xs font-extrabold text-[#344054]">
              لینک
              <input
                value={form.url}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    url: event.target.value,
                  }))
                }
                type="url"
                dir="ltr"
                placeholder="https://..."
                className="mt-2 w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-base outline-none focus:border-[#3949AB] focus:bg-white"
              />
            </label>
            <label className="block text-xs font-extrabold text-[#344054]">
              توضیحات
              <textarea
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                rows={4}
                className="mt-2 w-full resize-none rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-base outline-none focus:border-[#3949AB]"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-extrabold text-[#344054]">
                ترتیب
                <input
                  value={form.order}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      order: event.target.value,
                    }))
                  }
                  type="number"
                  className="mt-2 w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-base outline-none focus:border-[#3949AB]"
                />
              </label>
              <label className="flex items-end gap-3 pb-3 text-xs font-extrabold text-[#344054]">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      isActive: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#3949AB]"
                />
                فعال برای نمایش
              </label>
            </div>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EEF0F4] bg-[#FAFBFC] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setModalOpen(false);
                setEditing(null);
              }}
              className="rounded-xl border border-[#DDE1E8] bg-white px-5 py-3 text-sm font-bold text-[#667085] disabled:opacity-40"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white disabled:opacity-40"
            >
              {submitting && <Loader2 size={15} className="animate-spin" />}
              {submitting
                ? "در حال ذخیره..."
                : editing
                  ? "ذخیره تغییرات"
                  : "افزودن کتاب"}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="حذف کتاب پیشنهادی"
        description={
          pendingDelete ? `کتاب «${pendingDelete.name}» حذف شود؟` : ""
        }
        confirmLabel="حذف کتاب"
        loading={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!busyId) setPendingDelete(null);
        }}
      />
    </AdminShell>
  );
}
