'use client';

import { useEffect, type ReactNode } from 'react';

type ModalShellProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  closeDisabled?: boolean;
  panelClassName?: string;
  zClassName?: string;
};

export default function ModalShell({
  open,
  onClose,
  children,
  closeDisabled = false,
  panelClassName = 'max-w-lg',
  zClassName = 'z-50',
}: ModalShellProps) {
  useEffect(() => {
    if (!open) return;

    const body = document.body;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const previousTouchAction = body.style.touchAction;

    body.style.overflow = 'hidden';
    body.style.touchAction = 'none';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !closeDisabled) onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
      body.style.touchAction = previousTouchAction;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [closeDisabled, onClose, open]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 ${zClassName} flex items-center justify-center overflow-y-auto overscroll-contain bg-[#101322]/60 p-3 backdrop-blur-sm sm:p-6`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`my-auto flex w-full max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-3xl border border-white/60 bg-white shadow-[0_30px_90px_rgba(16,19,34,.28)] sm:max-h-[calc(100dvh-3rem)] ${panelClassName}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
