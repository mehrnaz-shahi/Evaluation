'use client';

import { useEffect } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';

type ConfirmModalProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  loadingLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'حذف',
  cancelLabel = 'انصراف',
  loading = false,
  loadingLabel = 'در حال حذف...',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loading, onCancel, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-70 grid place-items-center overflow-y-auto bg-[#101322]/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-description"
        className="w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white shadow-[0_30px_90px_rgba(16,19,34,.28)]"
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#FEF3F2] text-[#D92D20] ring-1 ring-[#FECDCA]">
              <AlertTriangle size={20} />
            </span>
            <div>
              <p className="text-[10px] font-bold tracking-[.18em] text-[#98A2B3]">CONFIRM DELETE</p>
              <h2 id="confirm-modal-title" className="mt-1 text-lg font-black text-[#1D2939]">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="بستن"
            disabled={loading}
            onClick={onCancel}
            className="grid h-9 w-9 place-items-center rounded-xl bg-[#F3F4F7] text-[#667085] transition hover:bg-[#EBECEF] disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        <p
          id="confirm-modal-description"
          className="mt-4 px-5 text-sm leading-7 text-[#475467] sm:px-6"
        >
          {description}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#EEF0F4] bg-[#FAFBFC] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-[#DDE1E8] bg-white px-5 py-3 text-sm font-bold text-[#667085] transition hover:bg-[#F8F9FC] disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex min-w-32 items-center justify-center gap-2 rounded-xl bg-[#D92D20] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#B42318] disabled:opacity-50"
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            {loading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
