"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export interface Track {
  side: string;
  title: string;
  note: string;
  src: string;
}

const LEVEL = 0.5;

/**
 * A small record in the corner. It never starts by itself, nothing is
 * downloaded until it is clicked, and because it lives in the root layout it
 * keeps playing while the visitor moves between pages.
 */
export default function RecordPlayer({ tracks }: { tracks: Track[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const player = useRef<HTMLDivElement>(null);
  const fade = useRef(0);
  const [side, setSide] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [turning, setTurning] = useState(false);
  const [show, setShow] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [beside, setBeside] = useState(false);
  const track = tracks[side];
  const pathname = usePathname();

  useEffect(() => {
    // On phones it would lie on the text, so it steps aside in between.
    const check = () => {
      const y = window.scrollY;
      const atEnd = y + window.innerHeight > document.documentElement.scrollHeight - 60;
      setTucked(!atEnd && !(pathname === "/" && y < 80));
    };
    const observer = new ResizeObserver(check);
    observer.observe(document.body);
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", check);
    };
  }, [pathname]);

  // The sleeve shows itself for a moment whenever something changes.
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => setShow(false), 5000);
    return () => clearTimeout(timer);
  }, [show, side, playing]);

  useEffect(() => () => cancelAnimationFrame(fade.current), []);

  if (!track) return null;

  /** The sleeve lies to the left of the record, or above it where that would
   * cover the footer or the window is narrow. */
  const place = () => {
    const [sleeve, record] = Array.from(player.current?.children ?? []) as HTMLElement[];
    if (!sleeve || !record) return;
    const disc = record.getBoundingClientRect();
    const right = disc.left - 16;
    const left = right - sleeve.offsetWidth;
    const top = disc.top + (disc.height - sleeve.offsetHeight) / 2;
    const covers = Array.from(document.querySelectorAll(".sitefoot p, .sitefoot a")).some((el) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.right > left && box.left < right && box.bottom > top && box.top < top + sleeve.offsetHeight;
    });
    setBeside(window.innerWidth >= 1000 && !covers);
  };

  const fadeTo = (target: number, ms: number, done?: () => void) => {
    const el = audio.current;
    if (!el) return;
    cancelAnimationFrame(fade.current);
    const from = el.volume;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      el.volume = from + (target - from) * t;
      if (t < 1) fade.current = requestAnimationFrame(step);
      else done?.();
    };
    fade.current = requestAnimationFrame(step);
  };

  const start = async (src: string) => {
    const el = audio.current;
    if (!el) return;
    if (el.getAttribute("src") !== src) el.src = src;
    if (el.paused) el.volume = 0;
    setShow(true);
    setFailed(false);
    setPlaying(true);
    try {
      await el.play();
      fadeTo(LEVEL, 1800);
    } catch (error) {
      // Stopped again before it had started, which is not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setPlaying(false);
      setFailed(true);
    }
  };

  const stop = () => {
    setPlaying(false);
    setShow(true);
    fadeTo(0, 700, () => audio.current?.pause());
  };

  const turnOver = () => {
    const next = (side + 1) % tracks.length;
    const wasPlaying = playing;
    setTurning(true);
    setShow(true);
    const swap = () => {
      setSide(next);
      if (wasPlaying) {
        audio.current?.pause();
        void start(tracks[next].src);
      }
    };
    if (wasPlaying) fadeTo(0, 440, swap);
    else setTimeout(swap, 440);
  };

  return (
    <div
      ref={player}
      className="player"
      onPointerEnter={place}
      onFocus={place}
      data-beside={beside}
      data-playing={playing} data-show={show} data-tucked={tucked} role="group" aria-label="Music">
      <div className="sleeve">
        <p className="sleevetitle" aria-live="polite">
          {failed ? "The record would not play." : track.title}
        </p>
        <p>{track.note}</p>
        {tracks.length > 1 ? (
          <button type="button" onClick={turnOver} disabled={turning}>
            Turn it over
          </button>
        ) : null}
      </div>
      <button
        type="button"
        className="record"
        aria-pressed={playing}
        aria-label={`Play music: ${track.title}`}
        onClick={() => (playing ? stop() : void start(track.src))}
      >
        <span
          className={turning ? "turnover absolute inset-0" : "absolute inset-0"}
          onAnimationEnd={(event) => {
            if (event.animationName === "turnover") setTurning(false);
          }}
        >
          <span
            className="disc"
            data-side={track.side}
            style={{ "--label": `var(--label-${track.side.toLowerCase()})` } as React.CSSProperties}
          >
            <span>{track.side}</span>
          </span>
        </span>
        <svg className="arm" viewBox="0 0 34 74" fill="none" aria-hidden>
          <defs>
            <linearGradient id="brass" x1="0" x2="1">
              <stop stopColor="var(--accent)" />
              <stop offset=".4" stopColor="var(--ink)" />
              <stop offset="1" stopColor="var(--paper-line)" />
            </linearGradient>
          </defs>
          {/* weight, pivot, tube with a gentle bend, and the head with its lift */}
          <path d="M26.3 -7.5L25.5 5" stroke="var(--paper-line)" strokeWidth="1.8" />
          <rect x="22.9" y="-10" width="7" height="7.5" rx="1.6" fill="url(#brass)" stroke="var(--vinyl)" strokeWidth=".5" />
          <circle cx="25" cy="9" r="6.2" fill="var(--vinyl-groove)" stroke="url(#brass)" strokeWidth="1.3" />
          <path d="M25 9C25.5 26 26 38 21.5 48S17 57 15.8 59.5" stroke="var(--vinyl)" strokeWidth="3" strokeLinecap="round" opacity=".5" />
          <path d="M25 9C25.5 26 26 38 21.5 48S17 57 15.8 59.5" stroke="url(#brass)" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="25" cy="9" r="2.6" fill="url(#brass)" />
          <path d="M14.3 57.8L18.3 59.8L14.6 68.3L10.8 66.4Z" fill="var(--vinyl-groove)" stroke="url(#brass)" strokeWidth=".9" strokeLinejoin="round" />
          <path d="M17 62.5Q20.5 64 21.3 67" stroke="url(#brass)" strokeWidth=".9" strokeLinecap="round" />
        </svg>
      </button>
      <audio ref={audio} preload="none" loop />
    </div>
  );
}
