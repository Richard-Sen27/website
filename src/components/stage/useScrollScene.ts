"use client";

import { useEffect, useRef } from "react";

import { clamp, isSmall, mix, rise, smooth, stage, wing, type Cut, type Frame, type Light, type Look, type Spot } from "./engine";

export interface Beat {
  /** Selector of the section this beat belongs to. */
  at: string;
  /** Which part of the section has to line up with the viewport. */
  align: "top" | "center" | "end";
  light: Light;
  spot: Spot;
  /** Overrides for phones. */
  small?: { light?: Light; spot?: Spot; align?: Beat["align"]; /** Scrolls away with the page. */ rides?: boolean; cut?: Cut };
}

/**
 * A page told as a series of beats. He rests at each one and walks to the next
 * as the visitor scrolls. `onTick` receives the scroll position and the beats'
 * offsets, for anything else on the page that moves with them. `drift` is the
 * way the wall passes while he is away, best the way he left and will return.
 */
export function useScrollScene(
  beats: Beat[],
  onTick?: (y: number, marks: number[], frame: Frame) => void,
  drift?: Look["drift"],
) {
  const tickRef = useRef(onTick);
  useEffect(() => {
    tickRef.current = onTick;
  });

  useEffect(() => {
    let marks: number[] = beats.map((_, i) => i);
    const measure = () => {
      const small = isSmall();
      const H = window.innerHeight;
      let previous = -1;
      marks = beats.map((beat) => {
        const el = document.querySelector(beat.at);
        if (!el) return (previous += 1);
        const box = el.getBoundingClientRect();
        const align = (small && beat.small?.align) || beat.align;
        const top = box.top + window.scrollY;
        const mark = align === "top" ? top : align === "center" ? top + (box.height - H) / 2 : top + box.height - H;
        return (previous = Math.max(previous + 1, mark));
      });
      marks[0] = 0;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);

    const last = beats.length - 1;
    let before = window.scrollY;
    let heading = 1;
    let down = 1;
    const release = stage.set((frame) => {
      const y = window.scrollY;
      const { small, H } = frame;
      if (Math.abs(y - before) > 0.5) heading = y > before ? 1 : 0;
      before = y;
      down = mix(down, heading, frame.k(0.08));
      const lightOf = (i: number) => (small && beats[i].small?.light) || beats[i].light;
      const spotOf = (i: number) => (small && beats[i].small?.spot) || beats[i].spot;

      tickRef.current?.(y, marks, frame);

      let i = 0;
      while (i < last - 1 && y > marks[i + 1]) i++;
      const j = Math.min(i + 1, last);
      const progress = (y - marks[i]) / Math.max(1, marks[j] - marks[i]);
      const t = smooth(0, 1, progress);
      const a = lightOf(i);
      const b = lightOf(j);
      const light = a.map((v, n) => mix(v, b[n], t)) as Light;

      let spot: Spot;
      if (small && beats[i].small?.rides) {
        spot = [...spotOf(i)];
        spot[1] -= clamp(y - marks[i], 0, H * 3) / H;
      } else {
        // A rest at each beat, one smooth move in between.
        const from = spotOf(i);
        const to = spotOf(j);
        // From one wing to the other he does not cross the stage.
        // On phones he waits until what stood there has scrolled away.
        const hop = wing(from[0]) && wing(to[0]);
        const u = hop ? Math.round(clamp(progress)) : small && wing(from[0]) ? smooth(0.55, 1, progress) : smooth(0.12, 0.88, progress);
        spot = from.map((v, n) => mix(v, to[n], u)) as Spot;
        spot[1] += rise(from, to, u, down);
      }
      // He fades at the waist before the text gets there, not when it has.
      const ahead = beats[j].small?.cut;
      const cut = !small ? undefined : ahead === "waist" && progress > 0.35 ? ahead : beats[i].small?.cut;
      return { light, spot, lift: Math.max(0, y - marks[last]), cut, drift };
    });

    return () => {
      release();
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [beats, drift]);
}
