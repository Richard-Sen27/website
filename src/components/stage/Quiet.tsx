"use client";

import { useEffect } from "react";

import { stage, type Light, type Spot } from "./engine";

/** A page that is for reading: the light goes low and the host steps out. */
export default function Quiet({
  light = [0.5, 0.2, 1.05, 0.42],
  spot = [1.35, 0.955, 1],
  small,
}: {
  light?: Light;
  spot?: Spot;
  small?: Spot;
}) {
  const key = JSON.stringify([light, spot, small]);
  useEffect(() => {
    const [where, stand, phone] = JSON.parse(key) as [Light, Spot, Spot | null];
    return stage.set((frame) => ({
      light: where,
      spot: frame.small ? (phone ?? [1.8, 0.97, 1.02]) : stand,
      // On phones the text follows below him, so he ends at the waist.
      cut: frame.small && phone ? "waist" : undefined,
    }));
  }, [key]);
  return null;
}
