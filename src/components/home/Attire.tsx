"use client";

import { change, layOut, OUTFITS, useWorn } from "@/components/stage/wardrobe";

/** Not on the page at the moment. What the host has on, and the offer to see him in something else. */
export default function Attire({ label }: { label: string }) {
  const worn = useWorn();
  return (
    <p className="attire">
      <span aria-live="polite">{OUTFITS[worn].label}</span>{" "}
      <button type="button" className="pen" onClick={() => void change()} onPointerEnter={layOut} onFocus={layOut}>
        {label}
      </button>
    </p>
  );
}
