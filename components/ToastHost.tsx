'use client';

import { XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

export type ToastKind = 'success' | 'error' | 'info';

type ToastItem = {
  id: number;
  message: string;
  kind: ToastKind;
};

type ToastListener = (item: ToastItem) => void;

const listeners = new Set<ToastListener>();
let nextId = 1;

export function toast(message: string, kind: ToastKind = 'info') {
  const trimmed = message.trim();
  if (!trimmed) return;
  const item: ToastItem = { id: nextId++, message: trimmed, kind };
  listeners.forEach((listener) => listener(item));
}

export function toastSuccess(message: string) {
  toast(message, 'success');
}

export function toastError(message: string) {
  toast(message, 'error');
}

const KIND_STYLES: Record<ToastKind, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-red-200 bg-red-50 text-red-800',
  info: 'border-[#DDE1E8] bg-white text-[#344054]',
};

const KIND_DOT: Record<ToastKind, string> = {
  success: 'bg-emerald-500',
  error: 'bg-red-500',
  info: 'bg-[#3949AB]',
};

export default function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast: ToastListener = (item) => {
      setItems((prev) => [...prev.slice(-4), item]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      }, 3600);
    };
    listeners.add(onToast);
    return () => {
      listeners.delete(onToast);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-4 left-4 z-100 flex max-w-[min(24rem,calc(100vw-2rem))] flex-col items-stretch gap-2"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-bold shadow-[0_12px_40px_rgba(16,19,34,.16)] transition duration-300 ${KIND_STYLES[item.kind]}`}
          role={item.kind === 'error' ? 'alert' : 'status'}
        >
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${KIND_DOT[item.kind]}`} />
          <p className="leading-6">{item.message}</p>
          <button
            type="button"
            aria-label="بستن"
            onClick={() => setItems((prev) => prev.filter((entry) => entry.id !== item.id))}
            className="mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-full opacity-50 transition hover:opacity-100"
          >
            <XIcon size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
