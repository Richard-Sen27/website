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

function show(el: HTMLElement) {
  cancelAnimationFrame(frames.get(el) ?? 0);
  frames.delete(el);
  el.style.mask = el.style.webkitMask = "";
  el.style.opacity = "1";
}

/** Starts writing a block and returns how many milliseconds it takes. */
function write(el: HTMLElement): number {
  if (el.matches(THINGS)) {
    el.style.transition = "opacity 0.8s";
    show(el);
    return 500;
  }
  const height = el.offsetHeight || 1;
  const line = parseFloat(getComputedStyle(el).lineHeight) || height;
  const lines = Math.max(1, Math.round(height / line));
  const total = lines + EDGE;
  const ms = Math.min(LONGEST, (total / PACE) * 1000);
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.max(0, (now - start) / ms);
    if (t >= 1) return show(el);
    const mask = Array.from({ length: lines }, (_, i) => {
      const to = (t * total - i) * 100;
      const y = lines === 1 ? 0 : (i / (lines - 1)) * 100;
      // A hair taller than a line, or the seams between lines would show.
      return `linear-gradient(90deg,var(--mask-keep) ${to - EDGE * 100}%,var(--mask-drop) ${to}%) 0 ${y}%/100% calc(${100 / lines}% + 1px) no-repeat`;
    }).join(",");
    el.style.mask = el.style.webkitMask = mask;
    el.style.opacity = "1";
    frames.set(el, requestAnimationFrame(step));
  };
  frames.set(el, requestAnimationFrame(step));
  return ms;
}

function next() {
  timer = 0;
  const el = queue[0];
  if (!el) return;
  const wait = (earliest.get(el) ?? 0) - performance.now();
  if (wait > 0) {
    timer = window.setTimeout(next, wait);
    return;
  }
  queue.shift();
  // Already scrolled past: nobody should wait for text they cannot see.
  if (el.getBoundingClientRect().bottom < 0) {
    show(el);
    return next();
  }
  const ms = write(el);
  // Paragraphs may overlap a little, a heading waits for what came before it.
  const heading = queue[0]?.matches("h1,h2,h3,h4");
  timer = window.setTimeout(next, ms * (heading ? 0.85 : 0.5));
}

function watch(): IntersectionObserver {
  return (observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer?.unobserve(entry.target);
        queue.push(entry.target as HTMLElement);
      }
      queue.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      if (!timer) next();
    },
    { rootMargin: "0px 0px -8% 0px" },
  ));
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
        const at = queue.indexOf(el);
        if (at >= 0) queue.splice(at, 1);
        show(el);
      }
    };
  }, [delay]);

  return (
    <Tag ref={ref} className={className} data-reveal="">
      {children}
    </Tag>
  );
}
