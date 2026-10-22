'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Crown, Headphones, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import AdminShell from '@/components/AdminShell';
import ConfirmModal from '@/components/ConfirmModal';
import ModalShell from '@/components/ModalShell';
import SelectInput from '@/components/SelectInput';
import { toastError, toastSuccess } from '@/components/ToastHost';

type Genre = { id: string; name: string };

type Stage2SampleOption = {
  id: string;
  title: string;
  author: string | null;
  narrator: string | null;
  audioUrl: string;
  genreId: string;
  genre: Genre;
};

type Stage2Group = {
  id: string;
  title: string;
  author: string | null;
  isActive: boolean;
  freeSample: { id: string; title: string; audioUrl: string; author: string | null; narrator: string | null };
  premiumSample: { id: string; title: string; audioUrl: string; author: string | null; narrator: string | null };
  _count: { assignments: number; evaluations: number };
};

export default function Stage2GroupListClient() {
  const router = useRouter();
  const [groups, setGroups] = useState<Stage2Group[]>([]);
  const [samples, setSamples] = useState<Stage2SampleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Stage2Group | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Stage2Group | null>(null);
  const [busyId, setBusyId] = useState('');

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [freeSampleId, setFreeSampleId] = useState('');
  const [premiumSampleId, setPremiumSampleId] = useState('');

  const usedByOtherGroups = useMemo(() => {
    const ids = new Set<string>();
    for (const group of groups) {
      if (editing && group.id === editing.id) continue;
      ids.add(group.freeSample.id);
      ids.add(group.premiumSample.id);
    }
    return ids;
  }, [groups, editing]);

  const availableSamples = useMemo(
    () =>
      samples.filter(
        (sample) =>
          !usedByOtherGroups.has(sample.id) ||
          sample.id === freeSampleId ||
          sample.id === premiumSampleId,
      ),
    [samples, usedByOtherGroups, freeSampleId, premiumSampleId],
  );

  const freeOptions = availableSamples.filter((sample) => sample.id !== premiumSampleId);
  const premiumOptions = availableSamples.filter((sample) => sample.id !== freeSampleId);
  const freePreview = samples.find((sample) => sample.id === freeSampleId);
  const premiumPreview = samples.find((sample) => sample.id === premiumSampleId);

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch('/api/admin/stage2-groups');
        if (response.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!response.ok) throw new Error('خطا در دریافت گروه‌های مرحله دوم.');
        const data = await response.json();
        setGroups(data.groups || []);
        setSamples(data.samples || []);
      } catch (error) {
        toastError(error instanceof Error ? error.message : 'خطای ناشناخته');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  function openCreate() {
    setEditing(null);
    setTitle('');
    setAuthor('');
    setFreeSampleId('');
    setPremiumSampleId('');
    setModalOpen(true);
  }

  function openEdit(group: Stage2Group) {
    setEditing(group);
    setTitle(group.title);
    setAuthor(group.author || '');
    setFreeSampleId(group.freeSample.id);
    setPremiumSampleId(group.premiumSample.id);
    setModalOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!freeSampleId || !premiumSampleId) {
      toastError('هر دو نسخه را انتخاب کنید.');
      return;
    }
    if (freeSampleId === premiumSampleId) {
      toastError('نسخه شخصی‌سازی‌نشده و شخصی‌سازی‌شده باید متفاوت باشند.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        author: author.trim(),
        freeSampleId,
        premiumSampleId,
      };

      if (editing) {
        const response = await fetch(`/api/admin/stage2-groups/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await response.json().catch(() => ({ error: '' }));
        if (!response.ok) throw new Error(data.error || 'ویرایش گروه انجام نشد.');
        setGroups((current) => current.map((item) => (item.id === editing.id ? data.group : item)));
        toastSuccess('گروه به‌روزرسانی شد.');
      } else {
        const response = await fetch('/api/admin/stage2-groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await response.json().catch(() => ({ error: '' }));
        if (!response.ok) throw new Error(data.error || 'ایجاد گروه انجام نشد.');
        setGroups((current) => [data.group, ...current]);
        toastSuccess('گروه مقایسه مرحله دوم ساخته شد.');
      }

      setModalOpen(false);
      setEditing(null);
    } catch (error) {
      toastError(error instanceof Error ? error.message : 'ذخیره گروه انجام نشد.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    try {
      const response = await fetch(`/api/admin/stage2-groups/${pendingDelete.id}`, { method: 'DELETE' });
      const data = await response.json().catch(() => ({ error: '' }));
      if (!response.ok) throw new Error(data.error || 'حذف گروه انجام نشد.');
      setGroups((current) => current.filter((item) => item.id !== pendingDelete.id));
      setPendingDelete(null);
      toastSuccess('گروه حذف شد. نمونه‌های صوتی در کتابخانه باقی ماندند.');
    } catch (error) {
      toastError(error instanceof Error ? error.message : 'حذف گروه انجام نشد.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <AdminShell active="stage2-groups" title="گروه‌های مرحله دوم">
      <div className="space-y-5 sm:space-y-6">
        <section className="relative isolate overflow-hidden rounded-4xl bg-[#171D48] p-6 text-white shadow-[0_24px_70px_rgba(23,29,72,.22)] sm:p-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(118,132,255,.35),transparent_28%),radial-gradient(circle_at_80%_100%,rgba(93,76,210,.3),transparent_35%)]" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="text-[10px] font-bold tracking-[.24em] text-indigo-200/55">STAGE 2 COMPARE</p>
              <h2 className="mt-3 text-3xl font-black leading-tight">گروه مقایسه کتاب</h2>
              <p className="mt-3 text-sm leading-7 text-indigo-100/55">
                برای هر کتاب، نسخه شخصی‌سازی‌نشده و شخصی‌سازی‌شده را کنار هم قرار دهید.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-black text-[#273273] shadow-xl transition hover:-translate-y-0.5"
            >
              <Plus size={18} />
              گروه جدید
            </button>
          </div>
        </section>

        {loading ? (
          <div className="grid min-h-72 place-items-center rounded-3xl border border-[#E8EAF0] bg-white">
            <Loader2 className="animate-spin text-[#3949AB]" size={28} />
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D9DDE7] bg-white px-5 py-16 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#EEF0FF] text-[#3949AB]">
              <Headphones size={28} />
            </span>
            <h3 className="mt-5 font-black text-[#101828]">هنوز گروهی ساخته نشده</h3>
            <p className="mt-2 text-sm text-[#98A2B3]">
              {samples.length === 0
                ? 'ابتدا در نمونه‌های صوتی، فایل‌هایی با مرحله دوم بسازید.'
                : 'دو نمونه مرحله دوم را برای مقایسه انتخاب کنید.'}
            </p>
            <button type="button" onClick={openCreate} className="mt-5 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white">
              ساخت گروه
            </button>
          </div>
        ) : (
          <section className="grid gap-4 lg:grid-cols-2">
            {groups.map((group) => (
              <article key={group.id} className="rounded-3xl border border-[#E7E9EF] bg-white p-5 shadow-[0_8px_28px_rgba(31,41,55,.04)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-black text-[#101828]">{group.title}</h3>
                    {group.author && (
                      <p className="mt-1 truncate text-xs font-bold text-[#667085]">{group.author}</p>
                    )}
                    <p className="mt-1 text-[11px] text-[#98A2B3]">
                      {group._count.assignments} تخصیص · {group._count.evaluations} ارزیابی
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`ویرایش ${group.title}`}
                      disabled={busyId === group.id}
                      onClick={() => openEdit(group)}
                      className="grid h-9 w-9 place-items-center rounded-xl text-[#3949AB] transition hover:bg-[#EEF0FF] disabled:opacity-40"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label={`حذف ${group.title}`}
                      disabled={busyId === group.id}
                      onClick={() => setPendingDelete(group)}
                      className="grid h-9 w-9 place-items-center rounded-xl text-red-500 transition hover:bg-red-50 disabled:opacity-40"
                    >
                      {busyId === group.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#E7E9EF] bg-[#F8F9FC] p-3">
                    <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-[#667085]">
                      <Headphones size={12} />
                      نسخه شخصی‌سازی‌نشده
                    </p>
                    <p className="mb-2 truncate text-xs font-bold text-[#344054]">{group.freeSample.title}</p>
                    <audio controls preload="none" src={group.freeSample.audioUrl} className="h-9 w-full" />
                  </div>
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
                    <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-amber-700">
                      <Crown size={12} />
                      نسخه شخصی‌سازی‌شده
                    </p>
                    <p className="mb-2 truncate text-xs font-bold text-[#344054]">{group.premiumSample.title}</p>
                    <audio controls preload="none" src={group.premiumSample.audioUrl} className="h-9 w-full" />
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
            <p className="text-[10px] font-bold tracking-[.18em] text-[#98A2B3]">COMPARE PAIR</p>
            <h2 className="mt-1 text-lg font-black text-[#1D2939]">
              {editing ? 'ویرایش گروه مقایسه' : 'گروه مقایسه جدید'}
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#667085]">
              نام و نویسنده کتاب را وارد کنید و دو نسخه صوتی را انتخاب کنید.
            </p>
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
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                minLength={2}
                className="mt-2 w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-base outline-none focus:border-[#3949AB] focus:bg-white"
                placeholder="مثلاً شازده کوچولو"
              />
            </label>

            <label className="block text-xs font-extrabold text-[#344054]">
              نویسنده
              <input
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-[#E2E5EB] bg-[#F8F9FC] px-4 py-3 text-base outline-none focus:border-[#3949AB] focus:bg-white"
                placeholder="مثلاً آنتوان دو سنت‌اگزوپری"
              />
            </label>

            {samples.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DDE1E8] bg-[#F8F9FC] px-4 py-8 text-center">
                <p className="text-sm font-bold text-[#667085]">نمونه مرحله دومی در کتابخانه نیست.</p>
                <p className="mt-2 text-xs text-[#98A2B3]">از بخش نمونه‌های صوتی، فایل‌هایی با «مرحله دوم» بسازید.</p>
              </div>
            ) : (
              <>
                <SelectInput
                  label="نسخه شخصی‌سازی‌نشده"
                  value={freeSampleId}
                  onChange={(event) => setFreeSampleId(event.target.value)}
                  required
                >
                  <option value="">انتخاب کنید...</option>
                  {freeOptions.map((sample) => (
                    <option key={sample.id} value={sample.id}>
                      {sample.title}
                    </option>
                  ))}
                </SelectInput>
                {freePreview && (
                  <audio controls preload="none" src={freePreview.audioUrl} className="h-9 w-full" />
                )}

                <SelectInput
                  label="نسخه شخصی‌سازی‌شده"
                  value={premiumSampleId}
                  onChange={(event) => setPremiumSampleId(event.target.value)}
                  required
                >
                  <option value="">انتخاب کنید...</option>
                  {premiumOptions.map((sample) => (
                    <option key={sample.id} value={sample.id}>
                      {sample.title}
                    </option>
                  ))}
                </SelectInput>
                {premiumPreview && (
                  <audio controls preload="none" src={premiumPreview.audioUrl} className="h-9 w-full" />
                )}
              </>
            )}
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
              disabled={submitting || samples.length < 2}
              className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-[#3949AB] px-5 py-3 text-sm font-bold text-white disabled:opacity-40"
            >
              {submitting && <Loader2 size={15} className="animate-spin" />}
              {submitting ? 'در حال ذخیره...' : editing ? 'ذخیره تغییرات' : 'ساخت گروه'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="حذف گروه مقایسه"
        description={
          pendingDelete
            ? `گروه «${pendingDelete.title}» حذف شود؟ نمونه‌های صوتی در کتابخانه باقی می‌مانند.`
            : ''
        }
        confirmLabel="حذف گروه"
        loading={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!busyId) setPendingDelete(null);
        }}
      />
    </AdminShell>
  );
}
