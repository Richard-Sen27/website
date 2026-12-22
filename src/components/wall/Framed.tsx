/* eslint-disable @next/next/no-img-element -- pre-sized webp, drawn at transform scales next/image cannot know */
"use client";

import { useEffect, useRef } from "react";

import { ART_VERSION, CARVING, type Hung } from "@/lib/wall";

const percent = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`;

/** Pictures that are there within this time of the page take turns, see `wait`. */
const TOGETHER = 1500;

/** Resolves once an image can be painted without a gap, or never will be. */
const painted = (img: HTMLImageElement) =>
  new Promise<void>((resolve) => {
    const decode = () => void img.decode().then(resolve, () => resolve());
    if (img.complete) return decode();
    img.addEventListener("load", decode, { once: true });
    img.addEventListener("error", () => resolve(), { once: true });
  });

/**
 * A painting with its carved frame laid over it. Fills the width it is given.
 * It stays out of sight until both are loaded and then fades in as one.
 */
export default function Framed({
  piece,
  alt,
  eager = false,
  wait = 0,
}: {
  piece: Hung;
  alt: string;
  eager?: boolean;
  /** Milliseconds to hold back on arrival, so that a group appears one by one. */
  wait?: number;
}) {
  const root = useRef<HTMLSpanElement>(null);
  const { art, e, ow, oh } = piece;
  const loading = eager ? "eager" : "lazy";

  useEffect(() => {
    const frame = root.current;
    if (!frame) return;
    let gone = false;
    const since = performance.now();
    void Promise.all(Array.from(frame.querySelectorAll("img"), painted)).then(() => {
      if (gone) return;
      if (performance.now() - since < TOGETHER) frame.style.transitionDelay = `${wait}ms`;
      frame.dataset.ready = "";
    });
    return () => {
      gone = true;
    };
  }, [wait]);

  return (
    <span ref={root} className="fr" style={{ aspectRatio: `${ow} / ${oh}` }}>
      <span className="pic" style={{ inset: `${percent(e - 3, oh)} ${percent(e - 3, ow)}` }}>
        {art === "next" ? <b /> : <img src={`/art/${art}.webp?v=${ART_VERSION}`} alt={alt} loading={loading} draggable={false} />}
      </span>
      <img
        className="carved"
        src={`/art/frame-${art}.webp?v=${ART_VERSION}`}
        alt=""
        loading={loading}
        draggable={false}
        style={{
          left: percent(-CARVING, ow),
          top: percent(-CARVING, oh),
          width: percent(ow + 2 * CARVING, ow),
          height: percent(oh + 2 * CARVING, oh),
        }}
      />
    </span>
  );
}
