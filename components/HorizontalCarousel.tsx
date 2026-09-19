"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type HorizontalCarouselItem = {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  badge?: string;
  audioUrl?: string;
};

type HorizontalCarouselProps = {
  items: HorizontalCarouselItem[];
  activeIndex: number;
  onActiveChange: (index: number) => void;
  /** Card width in px */
  cardWidth?: number;
  /** Card height in px */
  cardHeight?: number;
  /** Horizontal gap / spread between capsules */
  gap?: number;
  /** Z-axis depth step for inactive cards */
  zStep?: number;
  /** Perspective for the 3D stage */
  perspective?: number;
  /** Y-axis rotation per step (deg) */
  rotateY?: number;
  /** Capsule border radius — default fully pill-shaped */
  borderRadius?: number;
  /** Scale drop per distance from center */
  scaleStep?: number;
  /** Show arrow + dot controls */
  showControls?: boolean;
  /** Enable arrow-key navigation */
  keyboard?: boolean;
  /** Show play / edit / delete controls on the active capsule */
  showMediaActions?: boolean;
  onEdit?: (item: HorizontalCarouselItem) => void;
  onDelete?: (item: HorizontalCarouselItem) => void;
  className?: string;
};

function wrapIndex(value: number, count: number) {
  return ((Math.round(value) % count) + count) % count;
}

function wrapDelta(index: number, position: number, count: number) {
  let delta = index - position;
  const half = count / 2;
  while (delta > half) delta -= count;
  while (delta < -half) delta += count;
  return delta;
}

function ArrowIcon({ flipped = false }: { flipped?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`h-4 w-4 ${flipped ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M5 12h14M14 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-8 w-8" fill="currentColor">
      <path d="M8.5 6.8v10.4c0 .7.8 1.1 1.4.7l8-5.2c.5-.4.5-1.1 0-1.4l-8-5.2c-.6-.4-1.4 0-1.4.7Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-8 w-8" fill="currentColor">
      <rect x="7" y="6" width="3.5" height="12" rx="1" />
      <rect x="13.5" y="6" width="3.5" height="12" rx="1" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" strokeLinejoin="round" />
      <path d="M13 6.5 17.5 11" strokeLinecap="round" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 7h14M10 7V5h4v2M8 7l.8 12h6.4L16 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Capsule-style 3D horizontal carousel inspired by
 * https://www.framer.com/marketplace/components/capsule-slider/
 */
export default function HorizontalCarousel({
  items,
  activeIndex,
  onActiveChange,
  cardWidth = 250,
  cardHeight = 420,
  gap = 138,
  zStep = 145,
  perspective = 1300,
  rotateY = 9,
  borderRadius = 999,
  scaleStep = 0.08,
  showControls = true,
  keyboard = true,
  showMediaActions = false,
  onEdit,
  onDelete,
  className,
}: HorizontalCarouselProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const dragRef = useRef(0);
  const pointer = useRef({
    id: -1,
    startX: 0,
    lastX: 0,
    lastT: 0,
    velocity: 0,
    moved: false,
  });

  const count = items.length;
  const position = activeIndex + dragOffset;
  const activeItem = items[activeIndex] ?? null;

  const goTo = useCallback(
    (index: number) => {
      if (!count) return;
      onActiveChange(wrapIndex(index, count));
    },
    [count, onActiveChange],
  );

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setPlayingId(null);
  }, []);

  useEffect(() => {
    stopAudio();
  }, [activeIndex, stopAudio]);

  useEffect(() => {
    if (!keyboard || count < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(activeIndex + 1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(activeIndex - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, count, goTo, keyboard]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  async function togglePlay(item: HorizontalCarouselItem) {
    if (!item.audioUrl) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (playingId === item.id && !audio.paused) {
      audio.pause();
      setPlayingId(null);
      return;
    }

    if (audio.src !== item.audioUrl) {
      audio.src = item.audioUrl;
    }
    try {
      await audio.play();
      setPlayingId(item.id);
    } catch {
      setPlayingId(null);
    }
  }

  function settle(next: number, velocity: number) {
    const flung = Math.abs(velocity) > 0.55 ? Math.sign(velocity) * 0.4 : 0;
    goTo(next - flung);
    dragRef.current = 0;
    setDragOffset(0);
    setDragging(false);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || count < 2) return;
    if ((event.target as HTMLElement | null)?.closest("[data-capsule-action]")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = {
      id: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastT: event.timeStamp,
      velocity: 0,
      moved: false,
    };
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (pointer.current.id !== event.pointerId) return;
    const dx = event.clientX - pointer.current.startX;
    const dt = Math.max(8, event.timeStamp - pointer.current.lastT);
    pointer.current.velocity = (event.clientX - pointer.current.lastX) / dt;
    pointer.current.lastX = event.clientX;
    pointer.current.lastT = event.timeStamp;
    if (Math.abs(dx) <= 8) return;
    pointer.current.moved = true;
    const next = -dx / Math.max(gap, 1);
    dragRef.current = next;
    setDragging(true);
    setDragOffset(next);
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (pointer.current.id !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointer.current.id = -1;
    if (pointer.current.moved) {
      settle(activeIndex + dragRef.current, pointer.current.velocity);
      return;
    }
    dragRef.current = 0;
    setDragOffset(0);
    setDragging(false);
  }

  if (count === 0) return null;

  const stageHeight = Math.max(cardHeight + 80, 430);

  return (
    <div className={className} dir="ltr">
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => setPlayingId(null)}
        onPause={() => {
          if (audioRef.current?.ended) return;
          if (audioRef.current?.paused) setPlayingId(null);
        }}
      />

      <div
        role="listbox"
        aria-label="Capsule slider"
        aria-activedescendant={activeItem ? `capsule-${activeItem.id}` : undefined}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative touch-none select-none outline-none"
        style={{
          height: stageHeight,
          perspective: `${perspective}px`,
          cursor: dragging ? "grabbing" : "grab",
        }}
      >
        <div className="absolute inset-0 transform-3d">
          {items.map((item, index) => {
            const delta = wrapDelta(index, position, count);
            const distance = Math.abs(delta);
            const visible = distance <= 3;
            const isActive = distance < 0.5;
            const scale = Math.max(0.68, 1 - distance * scaleStep);
            const isPlaying = playingId === item.id;

            return (
              <div
                key={item.id}
                id={`capsule-${item.id}`}
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  if (pointer.current.moved) return;
                  goTo(index);
                }}
                className="absolute top-1/2 left-1/2 origin-center cursor-pointer overflow-hidden border border-white/20 bg-[#252A42] text-right shadow-[0_28px_70px_rgba(0,0,0,.42)]"
                style={{
                  width: cardWidth,
                  height: cardHeight,
                  borderRadius,
                  opacity: visible ? Math.max(0.28, 1 - distance * 0.2) : 0,
                  filter: `saturate(${Math.max(0.35, 1 - distance * 0.2)})`,
                  pointerEvents: visible ? "auto" : "none",
                  zIndex: 40 - Math.round(distance * 8),
                  transform: `translate(-50%, -50%) translateX(${delta * gap}px) translateZ(${-distance * zStep}px) rotateY(${delta * -rotateY}deg) scale(${scale})`,
                  transition: dragging
                    ? "none"
                    : "transform 700ms cubic-bezier(.16,1,.3,1), opacity 500ms ease, filter 500ms ease",
                  willChange: "transform, opacity",
                }}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
                />
                <span className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-white/5" />
                {item.badge && (
                  <span className="pointer-events-none absolute top-5 right-1/2 translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[10px] font-bold text-white backdrop-blur">
                    {item.badge}
                  </span>
                )}

                <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 px-4 pb-6 pt-10">
                  {showMediaActions && isActive && (
                    <div
                      className="flex items-center justify-center gap-2"
                      onClick={(event) => event.stopPropagation()}
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      {onEdit && (
                        <button
                          type="button"
                          data-capsule-action="edit"
                          aria-label={`ویرایش ${item.title}`}
                          onClick={() => onEdit(item)}
                          className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur transition hover:scale-105 hover:bg-white hover:text-[#101322]"
                        >
                          <EditIcon />
                        </button>
                      )}

                      {item.audioUrl && (
                        <button
                          type="button"
                          data-capsule-action="play"
                          aria-label={isPlaying ? `توقف صدای ${item.title}` : `پخش صدای ${item.title}`}
                          onClick={() => togglePlay(item)}
                          className="grid h-12 w-12 place-items-center rounded-full border border-white/30 bg-white text-[#101322] shadow-[0_10px_30px_rgba(0,0,0,.35)] transition hover:scale-105"
                        >
                          {isPlaying ? <PauseIcon /> : <PlayIcon />}
                        </button>
                      )}

                      {onDelete && (
                        <button
                          type="button"
                          data-capsule-action="delete"
                          aria-label={`حذف ${item.title}`}
                          onClick={() => onDelete(item)}
                          className="grid h-9 w-9 place-items-center rounded-full border border-red-200/40 bg-red-500/80 text-white backdrop-blur transition hover:scale-105 hover:bg-red-500"
                        >
                          <DeleteIcon />
                        </button>
                      )}
                    </div>
                  )}

                  <div className="pointer-events-none text-center text-white">
                    <span className="block text-lg font-black">{item.title}</span>
                    {item.subtitle && (
                      <span className="mt-1 block text-[10px] tracking-[.15em] text-white/55">
                        {item.subtitle}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showControls && count > 1 && (
        <div className="mx-auto flex max-w-xl items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Previous"
            onClick={() => goTo(activeIndex - 1)}
            className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/75 transition hover:bg-white hover:text-[#101322]"
          >
            <ArrowIcon flipped />
          </button>
          <div className="flex items-center gap-1.5">
            {items.map((item, index) => {
              const selected = index === wrapIndex(position, count);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.title}
                  onClick={() => goTo(index)}
                  className={`h-1.5 rounded-full transition-all ${
                    selected ? "w-7 bg-white" : "w-1.5 bg-white/30 hover:bg-white/50"
                  }`}
                />
              );
            })}
          </div>
          <button
            type="button"
            aria-label="Next"
            onClick={() => goTo(activeIndex + 1)}
            className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/75 transition hover:bg-white hover:text-[#101322]"
          >
            <ArrowIcon />
          </button>
        </div>
      )}
    </div>
  );
}
