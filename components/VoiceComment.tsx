'use client';

import { useEffect, useRef, useState } from 'react';

const MAX_SECONDS = 90;

function recorderMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  return (
    ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((type) =>
      MediaRecorder.isTypeSupported(type),
    ) || ''
  );
}

function formatClock(total: number) {
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function VoiceComment({
  src,
  onRecorded,
  onRecordingChange,
  disabled,
}: {
  src: string;
  onRecorded: (file: File | null) => void;
  onRecordingChange?: (recording: boolean) => void;
  disabled?: boolean;
}) {
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const previewRef = useRef<string>('');

  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(src);

  useEffect(() => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = '';
    }
    setPreview(src);
    setSeconds(0);
    setError('');
  }, [src]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      mediaRef.current?.stream.getTracks().forEach((track) => track.stop());
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function stopTimer() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function startRecording() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('مرورگر شما ضبط صدا را پشتیبانی نمی‌کند. نظر را بنویسید.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = recorderMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const type = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type });
        const extension = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const file = new File([blob], `voice.${extension}`, { type: type.split(';')[0] });
        if (previewRef.current) URL.revokeObjectURL(previewRef.current);
        const url = URL.createObjectURL(file);
        previewRef.current = url;
        setPreview(url);
        onRecorded(file);
      };
      mediaRef.current = recorder;
      recorder.start();
      setRecording(true);
      onRecordingChange?.(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => {
        setSeconds((value) => {
          const next = value + 1;
          if (next >= MAX_SECONDS) {
            stopTimer();
            if (mediaRef.current && mediaRef.current.state !== 'inactive') {
              mediaRef.current.stop();
              mediaRef.current = null;
            }
            setRecording(false);
            onRecordingChange?.(false);
            return MAX_SECONDS;
          }
          return next;
        });
      }, 1000);
    } catch {
      setError('دسترسی به میکروفون داده نشد.');
    }
  }

  async function stopRecording() {
    stopTimer();
    const recorder = mediaRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    mediaRef.current = null;
    setRecording(false);
    onRecordingChange?.(false);
  }

  function clearRecording() {
    stopTimer();
    if (mediaRef.current && mediaRef.current.state !== 'inactive') {
      mediaRef.current.stream.getTracks().forEach((track) => track.stop());
      mediaRef.current.stop();
    }
    mediaRef.current = null;
    setRecording(false);
    onRecordingChange?.(false);
    setSeconds(0);
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = '';
    setPreview('');
    onRecorded(null);
  }

  return (
    <div className="mt-4 rounded-2xl border border-[#E4E7ED] bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button
            type="button"
            disabled={disabled}
            onClick={startRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3949AB] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#303F9F] disabled:opacity-40"
          >
            <span className="grid h-2 w-2 rounded-full bg-white" />
            {preview ? 'ضبط دوباره' : 'شروع ضبط'}
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B5E] px-4 py-2.5 text-sm font-bold text-white"
          >
            <span className="h-2.5 w-2.5 animate-pulse rounded-sm bg-white" />
            توقف
          </button>
        )}

        <span className="text-sm font-semibold tabular-nums text-[#3949AB]" dir="ltr">
          {formatClock(seconds)} / {formatClock(MAX_SECONDS)}
        </span>

        {preview && !recording && (
          <button
            type="button"
            disabled={disabled}
            onClick={clearRecording}
            className="text-xs font-semibold text-[#9CA3AF] hover:text-red-500"
          >
            حذف ضبط
          </button>
        )}
      </div>

      {recording && (
        <p className="mt-3 text-xs text-[#6B7280]">در حال ضبط هستید. بعد از توقف می‌توانید آن را بشنوید.</p>
      )}

      {preview && !recording && (
        <audio controls src={preview} className="mt-4 h-10 w-full" />
      )}

      {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
    </div>
  );
}
