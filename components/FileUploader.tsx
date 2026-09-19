'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import {
  Check,
  FileAudio2,
  FileImage,
  Loader2,
  RefreshCw,
  UploadCloud,
  X,
} from 'lucide-react';

type FileUploaderVariant = 'audio' | 'image' | 'file';
type UploaderState = 'empty' | 'existing' | 'selected' | 'uploading';

type FileUploaderProps = {
  label?: string;
  accept: string;
  value: File | null;
  onChange: (file: File | null) => void;
  existingUrl?: string | null;
  existingName?: string;
  required?: boolean;
  disabled?: boolean;
  uploading?: boolean;
  uploadingLabel?: string;
  hint?: string;
  formatsHint?: string;
  emptyLabel?: string;
  replaceLabel?: string;
  variant?: FileUploaderVariant;
  id?: string;
  className?: string;
};

function fileNameFromUrl(url: string) {
  try {
    const path = url.split('?')[0] ?? url;
    const name = decodeURIComponent(path.split('/').pop() || '');
    return name || 'فایل موجود';
  } catch {
    return 'فایل موجود';
  }
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} بایت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`;
}

function extensionOf(name: string) {
  const parts = name.split('.');
  if (parts.length < 2) return '';
  return parts.at(-1)?.toUpperCase() ?? '';
}

function VariantGlyph({
  variant,
  size = 22,
  className,
}: {
  variant: FileUploaderVariant;
  size?: number;
  className?: string;
}) {
  if (variant === 'image') return <FileImage className={className} size={size} strokeWidth={1.75} />;
  if (variant === 'audio') return <FileAudio2 className={className} size={size} strokeWidth={1.75} />;
  return <UploadCloud className={className} size={size} strokeWidth={1.75} />;
}

export default function FileUploader({
  label,
  accept,
  value,
  onChange,
  existingUrl,
  existingName,
  required = false,
  disabled = false,
  uploading = false,
  uploadingLabel = 'در حال بارگذاری فایل...',
  hint,
  formatsHint,
  emptyLabel = 'فایل را اینجا رها کنید',
  replaceLabel = 'جایگزینی',
  variant = 'file',
  id,
  className = '',
}: FileUploaderProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const hasExisting = Boolean(existingUrl);
  const hasSelection = Boolean(value);

  const state: UploaderState = uploading
    ? 'uploading'
    : hasSelection
      ? 'selected'
      : hasExisting
        ? 'existing'
        : 'empty';

  useEffect(() => {
    if (!value || variant !== 'image') {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value, variant]);

  const displayName =
    value?.name ?? existingName ?? (existingUrl ? fileNameFromUrl(existingUrl) : '');
  const extension = extensionOf(displayName);
  const displayMeta = value
    ? formatBytes(value.size)
    : hasExisting
      ? 'ذخیره‌شده روی سرور'
      : '';
  const imageSrc =
    previewUrl || (variant === 'image' && existingUrl && !value ? existingUrl : null);

  function pickFile(file: File | null) {
    onChange(file);
    if (!file && inputRef.current) inputRef.current.value = '';
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    pickFile(event.target.files?.[0] ?? null);
  }

  function openPicker() {
    if (disabled || uploading) return;
    inputRef.current?.click();
  }

  function clearSelection(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled || uploading) return;
    pickFile(null);
  }

  const shellByState: Record<UploaderState, string> = {
    empty:
      'border-dashed border-[#C9CED8] bg-[linear-gradient(180deg,#FCFCFD_0%,#F5F7FB_100%)] hover:border-[#3949AB]/55 hover:bg-[linear-gradient(180deg,#FFFFFF_0%,#F4F6FF_100%)]',
    existing:
      'border-solid border-[#D7DCE8] bg-white hover:border-[#A8B0C8]',
    selected:
      'border-solid border-[#86E8AB]/70 bg-[linear-gradient(135deg,#F3FDF7_0%,#FFFFFF_55%,#F7FBFF_100%)] hover:border-[#32D583]',
    uploading:
      'border-solid border-[#3949AB]/35 bg-[linear-gradient(135deg,#EEF1FF_0%,#F8F9FF_55%,#FFFFFF_100%)]',
  };

  return (
    <div className={`file-uploader min-w-0 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="mb-0 block text-xs font-extrabold text-[#344054]">
          {label}
          {required && <span className="mr-1 text-[#D92D20]">*</span>}
        </label>
      )}

      <div
        role="button"
        tabIndex={disabled || uploading ? -1 : 0}
        aria-disabled={disabled || uploading}
        onClick={openPicker}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openPicker();
          }
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          if (!disabled && !uploading) setDragOver(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled && !uploading) setDragOver(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (disabled || uploading) return;
          const file = event.dataTransfer.files?.[0] ?? null;
          if (file) pickFile(file);
        }}
        className={[
          'relative mt-2 min-h-34 overflow-hidden rounded-[1.35rem] border outline-none transition-all duration-200',
          disabled || uploading ? 'cursor-default' : 'cursor-pointer',
          shellByState[state],
          dragOver && state !== 'uploading'
            ? 'scale-[1.01] border-[#3949AB] bg-[#F4F6FF] shadow-[0_0_0_4px_rgba(57,73,171,0.12)]'
            : '',
          !disabled && !uploading && state === 'empty'
            ? 'hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(57,73,171,0.08)]'
            : '',
          !disabled && !uploading && (state === 'existing' || state === 'selected')
            ? 'hover:shadow-[0_10px_24px_rgba(16,24,40,0.06)]'
            : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          required={required && !hasExisting && !hasSelection}
          disabled={disabled || uploading}
          onChange={onInputChange}
          className="sr-only"
        />

        {state === 'uploading' && (
          <div className="relative flex min-h-34 flex-col justify-center gap-4 px-5 py-5">
            <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-[#3949AB]/10">
              <div className="h-full w-1/2 animate-[fileUploaderSlide_1.1s_ease-in-out_infinite] rounded-full bg-[#3949AB]" />
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-[#3949AB] shadow-sm ring-1 ring-[#3949AB]/15">
                <Loader2 size={22} className="animate-spin" />
              </span>
              <div className="min-w-0 flex-1 text-right">
                <p className="text-sm font-black text-[#1D2939]">{uploadingLabel}</p>
                {displayName && (
                  <p className="mt-1 truncate text-[11px] font-medium text-[#667085]">{displayName}</p>
                )}
              </div>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#E8EBFF]">
              <div className="h-full w-2/3 animate-[fileUploaderPulse_1.4s_ease-in-out_infinite] rounded-full bg-[linear-gradient(90deg,#6674D7,#3949AB,#20275F)]" />
            </div>
          </div>
        )}

        {state === 'selected' && (
          <div className="file-uploader-row flex min-h-34 items-center gap-3 px-4 py-4">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {imageSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageSrc}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-sm ring-2 ring-white"
                />
              ) : (
                <span className="relative grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#12B76A] text-white">
                  <VariantGlyph variant={variant} size={24} />
                  <span className="absolute -bottom-1 -left-1 grid h-6 w-6 place-items-center rounded-lg bg-white text-[#12B76A] shadow-sm ring-1 ring-[#D1FADF]">
                    <Check size={13} strokeWidth={3} />
                  </span>
                </span>
              )}

              <div className="min-w-0 flex-1 text-right">
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#D1FADF] px-2.5 py-1 text-[10px] font-extrabold text-[#027A48]">
                  <Check size={11} strokeWidth={3} />
                  آماده ارسال
                </div>
                <p className="mt-2 truncate text-sm font-black text-[#1D2939]">{displayName}</p>
                <p className="mt-1 text-[11px] font-medium text-[#667085]">
                  {extension ? `${extension} · ` : ''}
                  {displayMeta}
                </p>
              </div>
            </div>

            <div className="file-uploader-actions flex shrink-0 flex-col gap-2">
              <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[11px] font-bold text-[#3949AB] ring-1 ring-[#E2E5EB]">
                <RefreshCw size={12} />
                تعویض
              </span>
              <button
                type="button"
                onClick={clearSelection}
                disabled={disabled}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[11px] font-bold text-[#B42318] ring-1 ring-[#FECDCA] transition hover:bg-[#FEF3F2] disabled:opacity-40"
                aria-label="حذف فایل انتخاب‌شده"
              >
                <X size={13} />
                حذف
              </button>
            </div>
          </div>
        )}

        {state === 'existing' && (
          <div className="file-uploader-row flex min-h-34 items-center gap-3 px-4 py-4">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {imageSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageSrc}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-[#E4E7EC]"
                />
              ) : (
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#EEF0F6] text-[#475467]">
                  <VariantGlyph variant={variant} size={24} />
                </span>
              )}

              <div className="min-w-0 flex-1 text-right">
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2F4F7] px-2.5 py-1 text-[10px] font-extrabold text-[#475467]">
                  فایل فعلی
                </div>
                <p className="mt-2 truncate text-sm font-black text-[#1D2939]">{displayName}</p>
                <p className="mt-1 text-[11px] font-medium text-[#98A2B3]">{displayMeta}</p>
              </div>
            </div>

            <span className="file-uploader-replace inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#3949AB] px-3.5 text-center text-[11px] font-extrabold text-white">
              <RefreshCw size={13} />
              {replaceLabel}
            </span>
          </div>
        )}

        {state === 'empty' && (
          <div className="relative flex min-h-34 flex-col items-center justify-center px-5 py-6 text-center">
            <div className="pointer-events-none absolute inset-3 rounded-[1.05rem] border border-dashed border-[#D0D5DD]/80" />
            <span
              className={[
                'relative grid h-12 w-12 place-items-center rounded-2xl text-white transition duration-200',
                'bg-[linear-gradient(145deg,#6674D7_0%,#3949AB_55%,#20275F_100%)]',
                dragOver ? 'scale-110' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <UploadCloud size={22} strokeWidth={1.9} />
            </span>
            <p className="relative mt-3.5 text-sm font-black text-[#1D2939]">{emptyLabel}</p>
            <p className="relative mt-1 text-[11px] font-bold text-[#3949AB]">
              یا برای انتخاب فایل کلیک کنید
            </p>
            {formatsHint && (
              <span className="relative mt-3 inline-flex rounded-lg bg-white/90 px-3 py-1 text-[10px] font-bold tracking-wide text-[#667085] ring-1 ring-[#E4E7EC]">
                {formatsHint}
              </span>
            )}
          </div>
        )}
      </div>

      {hint && state !== 'uploading' && (
        <p className="mt-2 text-[11px] leading-5 text-[#98A2B3]">{hint}</p>
      )}
    </div>
  );
}
