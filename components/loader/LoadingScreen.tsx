"use client";

import { useEffect, useRef } from "react";
import { VOICE_CHARACTERS } from "@/lib/characters";

export interface LoadingCharacter {
  name: string;
  /** Path relative to /public, e.g. "/images/characters/MILO.png" */
  src: string;
}

export interface LoadingScreenProps {
  /** Real progress, 0–100. Drive this from your actual asset/data loading logic. */
  progress: number;
  /** Optional label shown above the bar, e.g. "Loading your workspace…" */
  label?: string;
  /** Override the default 6-character roster if needed. */
  characters?: LoadingCharacter[];
  className?: string;
}

const DEFAULT_CHARACTERS: LoadingCharacter[] = VOICE_CHARACTERS.map((character) => ({
  name: character.name,
  src: character.src,
}));

const CHAR_WIDTH = 140;
const CHAR_HEIGHT = 220;
const CHAR_GAP = 12;

/**
 * Full-page loading screen: characters enter from the right as a chain and
 * walk left. The leader appears first; each follower stays just behind.
 */
export default function LoadingScreen({
  progress,
  label = "Loading",
  characters = DEFAULT_CHARACTERS,
  className,
}: LoadingScreenProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const chainRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const targetRef = useRef(0);
  const currentRef = useRef(0);

  targetRef.current = Math.min(100, Math.max(0, progress));

  useEffect(() => {
    characters.forEach((character) => {
      const image = new window.Image();
      image.src = character.src;
    });
  }, [characters]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = targetRef.current;
      const current = currentRef.current;
      const follow = 1 - Math.exp(-dt * 6);
      const next = Math.abs(target - current) < 0.08 ? target : current + (target - current) * follow;
      currentRef.current = next;

      const track = trackRef.current;
      const chain = chainRef.current;
      if (track && chain) {
        const travel = Math.max(0, track.clientWidth - CHAR_WIDTH);
        chain.style.transform = `translate3d(${travel * (1 - next / 100)}px, 0, 0)`;
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${next / 100})`;
      }
      if (percentRef.current) {
        percentRef.current.textContent = `${Math.round(next)}%`;
      }
      if (labelRef.current) {
        labelRef.current.textContent = next >= 100 ? "Ready!" : label;
      }

      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [label]);

  return (
    <div className={`fixed inset-0 z-9999 flex flex-col justify-center gap-3 bg-[#FAF7F2] ${className ?? ""}`}>
      <div className="mx-auto flex w-[calc(100%-8vw)] max-w-[1100px] items-baseline justify-between">
        <span ref={labelRef} className="text-base font-semibold tracking-wide text-[#3A3226]">
          {label}
        </span>
        <span ref={percentRef} className="text-sm text-[#8A7D68] tabular-nums">
          0%
        </span>
      </div>

      <div
        ref={trackRef}
        className="relative w-full overflow-hidden"
        style={{ height: CHAR_HEIGHT + 24 }}
      >
        <div
          ref={chainRef}
          className="absolute bottom-1 left-0 flex will-change-transform"
          style={{ transform: "translate3d(100%, 0, 0)" }}
        >
          {characters.map((character) => (
            <div
              key={character.src}
              className="flex shrink-0 flex-col items-center justify-end"
              style={{ width: CHAR_WIDTH, height: CHAR_HEIGHT, marginRight: CHAR_GAP }}
            >
              <img
                src={character.src}
                alt={character.name}
                draggable={false}
                decoding="async"
                className="pointer-events-none block h-full w-full object-contain object-bottom select-none"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto w-[calc(100%-8vw)] max-w-[1100px]">
        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-[#E9E2D4]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            ref={barRef}
            className="h-full w-full origin-right rounded-full bg-linear-to-r from-[#8F7A5E] to-[#C9A97E] will-change-transform"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>
    </div>
  );
}
