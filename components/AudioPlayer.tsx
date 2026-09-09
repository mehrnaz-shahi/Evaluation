import { useEffect, useRef, useState } from 'react';

export default function AudioPlayer({
  src,
  onPlay,
  onPause,
  onEnded,
}: {
  src: string;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const togglePlay = async () => {
    if (!audioRef.current) return;

    if (playing) {
      audioRef.current.pause();
    } else {
      await audioRef.current.play();
    }
  };

  const restart = () => {
    if (!audioRef.current) return;

    audioRef.current.currentTime = 0;
    audioRef.current.play();
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !duration) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;

    audioRef.current.currentTime = Math.max(
      0,
      Math.min(1, percent) * duration
    );
  };

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return '0:00';

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handlePlay = () => {
      setPlaying(true);
      onPlay?.();
    };

    const handlePause = () => {
      setPlaying(false);
      onPause?.();
    };

    const handleEnded = () => {
      setPlaying(false);
      setCurrentTime(0);
      onEnded?.();
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [onPlay, onPause, onEnded]);

  const progress = duration ? (currentTime / duration) * 100 : 0;

  const waveform = [
    34, 39, 48, 30, 18, 27, 42, 51, 36, 45, 57, 29,
    21, 33, 49, 38, 54, 43, 61, 30, 22, 35, 46, 52,
    37, 48, 59, 43, 55, 64, 31, 23, 39, 47, 57, 44,
    62, 35, 51, 58, 28, 41, 53, 36, 47, 60, 32, 24,
    40, 50, 56, 38, 45, 63, 33, 26, 42, 49, 55, 37,
  ];

  return (
    <div className="relative w-full">
      <audio ref={audioRef} src={src} preload="metadata" />

      <div
        onClick={handleSeek}
        className="group relative h-2 cursor-pointer"
      >
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#E3E6EF]" />

        <div
          className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#3949AB] transition-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-sm font-normal tracking-tight text-[#687080]">
          {formatTime(duration)}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={restart}
            aria-label="پخش مجدد"
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#E3E6EF] text-[#687080] transition hover:bg-white hover:text-[#3949AB]"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                d="M3 12a9 9 0 1 0 3-6.7"
                strokeLinecap="round"
              />
              <path
                d="M3 4v5h5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'توقف' : 'پخش'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3949AB] text-white shadow-md transition"
          >
            {playing ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M8 5.5v13a1 1 0 0 0 1.52.86l9.5-6.5a1 1 0 0 0 0-1.72l-9.5-6.5A1 1 0 0 0 8 5.5Z" />
              </svg>
            )}
          </button>
        </div>

        <span className="text-sm font-normal tracking-tight text-[#687080]">
          {formatTime(currentTime)}
        </span>
      </div>

      <div className="mt-4 flex h-14 w-full items-center gap-px" dir="ltr">
        {waveform.map((height, index) => {
          const barProgress = (index / (waveform.length - 1)) * 100;
          const active = barProgress <= progress;

          return (
            <span
              key={index}
              className={`min-w-0 flex-1 rounded-full transition-colors ${
                active ? 'bg-[#3949AB]' : 'bg-[#BEC5E5]'
              }`}
              style={{ height: `${height}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}