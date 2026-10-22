"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

export type FanCardItem = {
  id: string;
  title: string;
  subtitle: string;
  tag?: string;
  image: string;
  tintClass: string;
  glowClass: string;
  /** When set, dim cards that are not the user's matched character. */
  ownership?: "owned" | "other";
};

type FanMetrics = {
  width: number;
  height: number;
  spread: number;
  rotate: number;
  scaleStep: number;
};

function wrapDelta(index: number, position: number, count: number) {
  let delta = index - position;
  const half = count / 2;
  while (delta > half) delta -= count;
  while (delta < -half) delta += count;
  return delta;
}

function wrapIndex(value: number, count: number) {
  return ((Math.round(value) % count) + count) % count;
}

function cardIndexFromEvent(event: { target: EventTarget | null }) {
  const node = event.target instanceof Element ? event.target.closest("[data-card-index]") : null;
  if (!node) return -1;
  const index = Number(node.getAttribute("data-card-index"));
  return Number.isInteger(index) ? index : -1;
}

function useFanMetrics(node: HTMLElement | null): FanMetrics {
  const [metrics, setMetrics] = useState<FanMetrics>({
    width: 260,
    height: 400,
    spread: 82,
    rotate: 10,
    scaleStep: 0.08,
  });

  useEffect(() => {
    if (!node) return;

    const update = () => {
      const compact = node.clientWidth < 720;
      const width = compact
        ? Math.min(210, Math.max(168, node.clientWidth * 0.48))
        : Math.min(280, Math.max(230, node.clientWidth * 0.26));
      setMetrics({
        width,
        height: width * 1.8,
        spread: compact ? 48 : 94,
        rotate: compact ? 8 : 13.5,
        scaleStep: compact ? 0.07 : 0.085,
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return metrics;
}

export default function FanCardCarousel({
  items,
  activeIndex,
  onActiveChange,
  focusId,
  focusDelayMs = 200,
}: {
  items: FanCardItem[];
  activeIndex: number;
  onActiveChange: (index: number) => void;
  /** After mount, wait `focusDelayMs` then animate to this card id. */
  focusId?: string;
  focusDelayMs?: number;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageNode, setStageNode] = useState<HTMLElement | null>(null);
  const metrics = useFanMetrics(stageNode);
  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;

  const [drag, setDrag] = useState(0);
  const dragRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const activeRef = useRef(activeIndex);
  activeRef.current = activeIndex;

  const pointer = useRef({
    id: -1,
    startX: 0,
    lastX: 0,
    lastT: 0,
    velocity: 0,
    moved: false,
    cardIndex: -1,
  });

  const position = activeIndex + drag;
  const count = items.length;

  const setStage = useCallback((node: HTMLDivElement | null) => {
    stageRef.current = node;
    setStageNode(node);
  }, []);

  const goTo = useCallback(
    (index: number) => {
      if (!count) return;
      onActiveChange(wrapIndex(index, count));
    },
    [count, onActiveChange],
  );
  const goToRef = useRef(goTo);
  goToRef.current = goTo;
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const skipFocusRef = useRef(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        skipFocusRef.current = true;
        goToRef.current(activeRef.current - 1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        skipFocusRef.current = true;
        goToRef.current(activeRef.current + 1);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!focusId) return;
    skipFocusRef.current = false;
    const timer = window.setTimeout(() => {
      if (skipFocusRef.current) return;
      const target = itemsRef.current.findIndex((item) => item.id === focusId);
      if (target >= 0) goToRef.current(target);
    }, focusDelayMs);
    return () => window.clearTimeout(timer);
  }, [focusId, focusDelayMs]);

  function resetPointer() {
    pointer.current.id = -1;
    pointer.current.moved = false;
    pointer.current.cardIndex = -1;
    pointer.current.velocity = 0;
    dragRef.current = 0;
    setDrag(0);
    setDragging(false);
  }

  function settle(nextPosition: number, velocity: number) {
    const flung = Math.abs(velocity) > 0.65 ? Math.sign(velocity) * 0.45 : 0;
    goTo(nextPosition - flung);
    resetPointer();
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    skipFocusRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = {
      id: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastT: event.timeStamp,
      velocity: 0,
      moved: false,
      cardIndex: cardIndexFromEvent(event),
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
    const nextDrag = -dx / Math.max(metricsRef.current.spread, 1);
    dragRef.current = nextDrag;
    setDragging(true);
    setDrag(nextDrag);
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (pointer.current.id !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (pointer.current.moved) {
      settle(activeRef.current + dragRef.current, pointer.current.velocity);
      return;
    }

    const clicked = pointer.current.cardIndex >= 0
      ? pointer.current.cardIndex
      : cardIndexFromEvent(event);
    resetPointer();
    if (clicked >= 0) goTo(clicked);
  }

  if (count === 0) return null;

  const active = items[wrapIndex(position, count)];

  return (
    <div className="w-full" dir="ltr">
      <div
        ref={setStage}
        role="listbox"
        aria-label="Fan card carousel"
        aria-activedescendant={active ? `fan-card-${active.id}` : undefined}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative isolate flex h-[min(100vw,460px)] w-full cursor-grab touch-none items-end justify-center overflow-visible outline-none select-none active:cursor-grabbing"
      >
        {items.map((item, index) => {
          const delta = wrapDelta(index, position, count);
          const abs = Math.abs(delta);
          const isActive = abs < 0.5;
          const x = delta * metrics.spread;
          const y = abs * 16;
          const rotate = delta * metrics.rotate;
          const scale = Math.max(0.72, 1 - abs * metrics.scaleStep);
          const z = Math.round(40 - abs * 8);

          return (
            <div
              key={item.id}
              id={`fan-card-${item.id}`}
              data-card-index={index}
              role="option"
              aria-selected={isActive}
              className="absolute bottom-8 origin-bottom cursor-pointer touch-none"
              style={{
                width: metrics.width,
                height: metrics.height,
                zIndex: z,
                transform: `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale})`,
                transition: dragging || reduceMotion
                  ? "none"
                  : "transform 620ms cubic-bezier(0.22, 1, 0.36, 1)",
                willChange: "transform",
              }}
            >
              <article
                className={`flex h-full flex-col overflow-hidden rounded-[28px] border bg-white text-right shadow-[0_18px_40px_rgba(31,41,55,0.12)] transition-all duration-300 ${
                  item.ownership === "other"
                    ? "border-[#E5E7EB] opacity-45 grayscale"
                    : "border-white/70"
                } ${
                  isActive
                    ? item.ownership === "owned"
                      ? `opacity-100 grayscale-0 shadow-[0_28px_55px_rgba(31,41,55,0.28)] ring-2 ring-[#3949AB]/40 ${item.glowClass}`
                      : `shadow-[0_28px_55px_rgba(31,41,55,0.2)] ${item.glowClass}`
                    : ""
                }`}
                dir="rtl"
              >
                <div className={`flex min-h-0 flex-1 flex-col overflow-hidden bg-linear-to-b pt-6 ${item.tintClass}`}>
                  <div className="relative min-h-0 flex-1">
                    <Image
                      key={item.image}
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="(max-width: 720px) 52vw, 280px"
                      draggable={false}
                      unoptimized={item.image.includes("UNKNOWN")}
                      className="pointer-events-none object-contain object-bottom select-none"
                      priority={abs < 1.5}
                    />
                  </div>
                </div>
                <div className="bg-white px-4 pt-3 pb-4">
                  {item.tag && (
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        item.ownership === "owned"
                          ? "bg-[#3949AB] text-white"
                          : "bg-[#F3F4F6] text-[#667085]"
                      }`}
                    >
                      {item.tag}
                    </span>
                  )}
                  <h3 className="mt-1.5 text-lg font-black tracking-tight text-[#111827]">{item.title}</h3>
                  <p className="mt-0.5 text-xs leading-6 text-[#667085]">{item.subtitle}</p>
                </div>
              </article>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          aria-label="کارت سمت چپ"
          onClick={() => {
            skipFocusRef.current = true;
            goTo(activeIndex - 1);
          }}
          className="grid h-10 w-10 place-items-center rounded-full border border-[#E8EAF0] bg-white text-sm font-bold text-[#344054] shadow-sm hover:bg-[#FAFBFC]"
        >
          ‹
        </button>
        <div className="flex items-center gap-1.5">
          {items.map((item, index) => {
            const selected = index === wrapIndex(position, count);
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.title}
                onClick={() => {
                  skipFocusRef.current = true;
                  goTo(index);
                }}
                className={`h-2 rounded-full transition-all duration-300 ${
                  selected ? "w-6 bg-[#3949AB]" : "w-2 bg-[#D0D5DD] hover:bg-[#98A2B3]"
                }`}
              />
            );
          })}
        </div>
        <button
          type="button"
          aria-label="کارت سمت راست"
          onClick={() => {
            skipFocusRef.current = true;
            goTo(activeIndex + 1);
          }}
          className="grid h-10 w-10 place-items-center rounded-full border border-[#E8EAF0] bg-white text-sm font-bold text-[#344054] shadow-sm hover:bg-[#FAFBFC]"
        >
          ›
        </button>
      </div>
    </div>
  );
}
