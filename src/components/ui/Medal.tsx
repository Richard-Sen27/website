/* eslint-disable @next/next/no-img-element -- pre-sized webp, like the paintings */
import { ART_VERSION } from "@/lib/wall";

const STRUCK: Record<string, string> = { "1st": "first", "2nd": "second", "3rd": "third" };

/** A struck medal on its folded ribbon. The place is written out beside it. */
export default function Medal({ place }: { place: string }) {
  return (
    <img
      className="medal"
      src={`/art/medal-${STRUCK[place] ?? "award"}.webp?v=${ART_VERSION}`}
      width={384}
      height={602}
      alt=""
      loading="lazy"
      draggable={false}
    />
  );
}
