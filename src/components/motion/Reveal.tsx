"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

/** Written line by line. */
const TEXT = "[data-block],p,h1,h2,h3,h4,li,pre,blockquote";
/** Not text, so these fade in as a whole when their turn comes. */
const THINGS = "[data-fade],.divider";
const WHOLE = `[data-block],li,blockquote,${THINGS}`;

/** Lines per second, and how many lines the soft edge is long. */
const PACE = 9;
const EDGE = 1.5;
const LONGEST = 1300;

/* One queue for the whole page. Blocks are written in the order they are read,
 * whichever Reveal they belong to, so a heading never stands there before the
 * text above it, nor above a paragraph that is still missing. */
const queue: HTMLElement[] = [];
const earliest = new WeakMap<HTMLElement, number>();
const frames = new Map<HTMLElement, number>();
let observer: IntersectionObserver | null = null;
let timer = 0;

/* How much faster than reading pace to write. Someone who races down the page is
 * looking for something and should not have to wait for it, so the pace rises
 * with the scroll. Reading along stays below SWIFT, a flick lies in between. Speeds
 * are in screens per second, taken over a moment, as single events mislead. */
const SWIFT = 1.2;
const RACING = 5;
const FASTEST = 4.5;
const MOMENT = 350;
const CATCH_UP = 2.2;
let hurry = 1;
let scrolledAt = 0;
let trail: [time: number, y: number][] = [];
/** Arriving on a page moves the scroll too, which is nobody being in a hurry. */
let deafUntil = 0;

function onScroll() {
  const now = performance.now();
  if (now < deafUntil) {
    trail = [[now, window.scrollY]];
    return;
  }
  trail = trail.filter(([time], i) => now - time < MOMENT || i === trail.length - 1);
  // After a rest the way starts from where the page rested.
  if (trail.length && now - trail[0][0] > MOMENT) trail[0][0] = now - MOMENT;
  trail.push([now, window.scrollY]);
  const screens = Math.abs(window.scrollY - trail[0][1]) / window.innerHeight / (MOMENT / 1000);
  const wanted = 1 + (FASTEST - 1) * Math.min(1, Math.max(0, (screens - SWIFT) / (RACING - SWIFT)));
  // On a long steady scroll the writing can fall behind and has to catch up.
  const place = queue[0] ? queue[0].getBoundingClientRect().top / window.innerHeight : 1;
  const late = 1 + (CATCH_UP - 1) * Math.min(1, Math.max(0, (0.6 - place) / 0.3));
  hurry = Math.max(wanted, late, pace());
  scrolledAt = now;
}

/** The pace right now: held for half a second after scrolling, then easing off. */
function pace(): number {
  const rest = performance.now() - scrolledAt - 500;
  return rest <= 0 ? hurry : 1 + (hurry - 1) * Math.max(0, 1 - rest / 900);
}

function show(el: HTMLElement) {
  cancelAnimationFrame(frames.get(el) ?? 0);
  frames.delete(el);
  el.style.mask = el.style.webkitMask = "";
  el.style.opacity = "1";
}

/** Writes a block, and calls `onShare` once `share` of it is there. */
function write(el: HTMLElement, share: number, onShare: () => void) {
  const thing = el.matches(THINGS);
  const height = el.offsetHeight || 1;
  const line = parseFloat(getComputedStyle(el).lineHeight) || height;
  const lines = Math.max(1, Math.round(height / line));
  const total = lines + EDGE;
  const ms = thing ? 500 : Math.min(LONGEST, (total / PACE) * 1000);
  let last = performance.now();
  let t = 0;
  let called = false;
  if (thing) {
    el.style.transition = `opacity ${0.8 / pace()}s`;
    el.style.opacity = "1";
  }
  const step = (now: number) => {
    t += (Math.max(0, now - last) / ms) * pace();
    last = now;
    if (t < 1) frames.set(el, requestAnimationFrame(step));
    else show(el);
    if (t < 1 && !thing) {
      const mask = Array.from({ length: lines }, (_, i) => {
        const to = (t * total - i) * 100;
        const y = lines === 1 ? 0 : (i / (lines - 1)) * 100;
        // A hair taller than a line, or the seams between lines would show.
        return `linear-gradient(90deg,var(--mask-keep) ${to - EDGE * 100}%,var(--mask-drop) ${to}%) 0 ${y}%/100% calc(${100 / lines}% + 1px) no-repeat`;
      }).join(",");
      el.style.mask = el.style.webkitMask = mask;
      el.style.opacity = "1";
    }
    if (!called && t >= share) {
      called = true;
      onShare();
    }
  };
  frames.set(el, requestAnimationFrame(step));
}

/** The block whose turn it is. The next one waits until enough of it is there. */
let writing: HTMLElement | null = null;

function next() {
  clearTimeout(timer);
  timer = 0;
  // Already scrolled past: nobody should wait for text they cannot see.
  while (queue[0] && queue[0].getBoundingClientRect().bottom < 0) show(queue.shift()!);
  if (writing && frames.has(writing)) return;
  const el = queue[0];
  if (!el) return;
  const wait = (earliest.get(el) ?? 0) - performance.now();
  if (wait > 0) {
    timer = window.setTimeout(next, wait);
    return;
  }
  queue.shift();
  writing = el;
  // Paragraphs may overlap a little, a heading waits for what came before it.
  const heading = queue[0]?.matches("h1,h2,h3,h4");
  write(el, heading ? 0.85 : 0.5, () => {
    if (writing === el) writing = null;
    next();
  });
}

/** Blocks in the window that have not come up far enough yet. */
const near = new Set<HTMLElement>();
/** Text starts this far above the lower edge, as a share of the window. */
const INSET = 0.22;

/**
 * Lines up the blocks that have come far enough into the window. The inset is
 * smaller at both ends of a page: what is there on arrival should not need a
 * scroll, and the last lines have no scroll left to bring them up.
 */
function admit() {
  if (!near.size) return;
  const H = window.innerHeight;
  const above = window.scrollY / H;
  const below = Math.max(0, document.documentElement.scrollHeight - H - window.scrollY) / H;
  const line = H * (1 - Math.min(INSET, 0.05 + above, 0.02 + below));
  let more = false;
  for (const el of near) {
    if (el.getBoundingClientRect().top > line) continue;
    near.delete(el);
    queue.push(el);
    more = true;
  }
  if (!more) return;
  queue.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  if (!timer) next();
}

function watch(): IntersectionObserver {
  if (observer) return observer;
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("scroll", admit, { passive: true });
  window.addEventListener("resize", admit);
  return (observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer?.unobserve(entry.target);
      near.add(entry.target as HTMLElement);
    }
    admit();
  }));
}

/**
 * Lets text appear in the order it is read, left to right and line by line,
 * behind a long soft edge. Everything on a page that is read should be inside
 * one of these, headings included.
 *
 * The edge is a mask with one gradient per line, so the text itself is never
 * cut up: links, selection, the inline editor, screen readers and search
 * engines all see ordinary paragraphs. The hidden state is CSS scoped to `.js`,
 * so nothing is lost without JavaScript.
 */
export default function Reveal({
  children,
  as: Tag = "div",
  className,
  delay = 0,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** Milliseconds before the first line. */
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let blocks = Array.from(root.querySelectorAll<HTMLElement>(`${TEXT},${THINGS}`)).filter((el) => {
      const around = el.parentElement?.closest(WHOLE);
      return !around || !root.contains(around);
    });
    if (!blocks.length) blocks = [root];

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    deafUntil = performance.now() + 250;
    hurry = 1;
    trail = [[performance.now(), window.scrollY]];
    // From here on the blocks are hidden one by one instead of all together.
    for (const el of blocks) {
      if (calm) {
        show(el);
        continue;
      }
      el.style.opacity = "0";
      earliest.set(el, performance.now() + delay);
      watch().observe(el);
    }
    root.dataset.reveal = "in";

    return () => {
      for (const el of blocks) {
        observer?.unobserve(el);
        near.delete(el);
        const at = queue.indexOf(el);
        if (at >= 0) queue.splice(at, 1);
        show(el);
        if (writing === el) writing = null;
      }
    };
  }, [delay]);

  return (
    <Tag ref={ref} className={className} data-reveal="">
      {children}
    </Tag>
  );
}
