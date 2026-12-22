"use client";

import { useScrollScene, type Beat } from "./useScrollScene";

const AWAY: Beat["spot"] = [1.35, 0.985, 1.06];
/** The other wing, from where it is not far to his last place. */
const AWAY_LEFT: Beat["spot"] = [-0.35, 0.985, 1.06];
const PHONE_AWAY = { spot: [1.8, 0.97, 1.02] as Beat["spot"] };

const ABOUT: Beat[] = [
  { at: "#opening", align: "top", light: [0.27, 0.4, 0.8, 1], spot: [0.24, 1.17, 1.3], small: { rides: true, cut: "waist", light: [0.5, 0.3, 0.6, 1], spot: [0.5, 1.02, 1.02] } },
  { at: "#method", align: "center", light: [0.72, 0.42, 0.85, 0.95], spot: [0.79, 0.985, 1.06], small: { ...PHONE_AWAY, light: [0.5, 0.4, 0.9, 0.55] } },
  { at: "#record", align: "top", light: [0.5, 0.4, 1.1, 0.5], spot: AWAY, small: PHONE_AWAY },
  { at: "#record", align: "end", light: [0.5, 0.4, 1.1, 0.5], spot: AWAY_LEFT, small: PHONE_AWAY },
  { at: "#farewell", align: "end", light: [0.3, 0.42, 0.85, 1], spot: [0.25, 0.985, 1.06], small: { ...PHONE_AWAY, light: [0.5, 0.5, 0.8, 0.7] } },
];

export function AboutScene() {
  // He leaves to the right and comes back from the left, one long walk.
  useScrollScene(ABOUT, undefined, 1);
  return null;
}
