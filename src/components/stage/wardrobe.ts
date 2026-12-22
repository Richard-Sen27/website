import { useSyncExternalStore } from "react";

import { isCalm, stage } from "./engine";

/** What he can wear: public/art/me-*.webp and the shadow that goes with each. */
export const OUTFITS = [
  { id: "evening", label: "Dressed for a winter evening." },
  { id: "winter", label: "Dressed for a winter’s day." },
  { id: "autumn", label: "Dressed for a walk in autumn." },
  { id: "spring", label: "Dressed for spring." },
  { id: "summer", label: "Dressed for the seaside." },
  { id: "lake", label: "Dressed for the regatta." },
] as const;

let worn = 0;
let busy = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useWorn = () => useSyncExternalStore(subscribe, () => worn, () => 0);
export const useOutfit = () => OUTFITS[useWorn()].id;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const fetched = (src: string) => {
  const image = new Image();
  image.src = src;
  return image.decode().catch(() => {});
};
const ready = (index: number) => {
  const { id } = OUTFITS[index];
  return Promise.all([fetched(`/art/me-${id}.webp`), fetched(`/art/shadow-${id}.webp`)]);
};
const after = (index: number) => (index + 1) % OUTFITS.length;

/** Called when the pointer comes near, so that the change itself does not wait. */
export const layOut = () => void ready(after(worn));

/** The lamp goes out, he changes, the lamp comes back. */
export async function change() {
  if (busy) return;
  busy = true;
  const next = after(worn);
  const loaded = ready(next);
  const calm = isCalm();
  const root = document.documentElement;
  if (!calm) {
    root.classList.add("changing");
    stage.dim = 0;
    await wait(520);
  }
  await loaded;
  worn = next;
  listeners.forEach((listener) => listener());
  if (!calm) {
    await wait(120);
    root.classList.remove("changing");
    stage.dim = 1;
  }
  busy = false;
}
