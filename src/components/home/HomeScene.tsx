"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import CallingCard, { saveContact, type CardDetails } from "@/components/card/CallingCard";
import { mix, smooth, stage } from "@/components/stage/engine";
import { useScrollScene, type Beat } from "@/components/stage/useScrollScene";

const BEATS: Beat[] = [
  { at: "#hello", align: "top", light: [0.5, 0.42, 0.74, 1], spot: [0.5, 0.955, 1], small: { light: [0.5, 0.5, 0.55, 1], spot: [0.5, 0.795, 0.56], under: "#hello h1" } },
  { at: "#about", align: "center", light: [0.27, 0.4, 0.8, 1], spot: [0.24, 1.17, 1.3], small: { align: "top", rides: true, cut: "waist", light: [0.5, 0.35, 0.6, 1], spot: [0.5, 0.97, 1.02] } },
  { at: "#glimpse", align: "center", light: [0.42, 0.55, 1, 0.85], spot: [0.87, 0.955, 0.92], small: { cut: "foot", light: [0.45, 0.55, 0.75, 0.7], spot: [1.7, 0.97, 1.02] } },
  { at: "#card", align: "top", light: [0.4, 0.45, 0.9, 0.95], spot: [0.27, 0.985, 1.06], small: { cut: "foot", light: [0.5, 0.35, 0.6, 1], spot: [0.5, 1.12, 1.12] } },
  { at: "#card", align: "end", light: [0.44, 0.45, 0.92, 0.95], spot: [0.27, 0.985, 1.06], small: { cut: "foot", light: [0.5, 0.4, 0.6, 0.95], spot: [0.5, 1.12, 1.12] } },
];

/** Moves the light and the host along with the scroll on the home page. */
export default function CardScene({
  details,
  copy,
}: {
  details: CardDetails;
  copy: { heading: ReactNode; body: ReactNode; turn: ReactNode; save: ReactNode };
}) {
  const flight = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const eased = useRef(0);
  const lead = useRef<HTMLElement>(null);
  const name = useRef<HTMLElement>(null);
  const [turned, setTurned] = useState(false);

  useScrollScene(BEATS, (y, marks, { W, H, small, k, over }) => {
    // On phones the opening line would be carried across his coat.
    lead.current ??= document.querySelector<HTMLElement>("#hello .lead");
    if (lead.current) lead.current.style.opacity = small ? String(1 - smooth(0.06, 0.26, y / H)) : "";
    // The lettering is gilt where the lamp does not reach and pale where it does.
    name.current ??= document.querySelector<HTMLElement>("#hello h1");
    if (name.current && y < H) {
      const box = name.current.getBoundingClientRect();
      name.current.style.setProperty("--lamp-x", `${(stage.lamp[0] - box.left).toFixed(1)}px`);
      name.current.style.setProperty("--lamp-y", `${(stage.lamp[1] - box.top).toFixed(1)}px`);
    }
    const card = flight.current;
    if (!card || !note.current || !actions.current) return;
    const progress = Math.min(1, Math.max(0, (y - marks[3]) / Math.max(1, marks[4] - marks[3])));
    const t = (eased.current = mix(eased.current, progress, k(0.1)));

    // The card comes out of his coat, into the light and the visitor's hand.
    const fly = smooth(0.12, 0.72, t);
    card.inert = fly <= 0.002;
    if (card.inert) card.style.opacity = "0";
    if (fly > 0.002) {
      const [eye, foot, height] = (small && BEATS[3].small?.spot) || BEATS[3].spot;
      const x0 = eye * W + height * H * 0.035;
      const y0 = foot * H - height * H * 0.66;
      const full = small
        ? Math.min((W * 0.86) / 420, (H * 0.5) / 240)
        : Math.min((W * 0.33) / 420, (H * 0.36) / 240, 1.35);
      // The buttons stay close under the card, whatever size it is.
      actions.current.style.top = small ? "" : `${H * 0.585 + 120 * full + H * 0.045}px`;
      const x = mix(x0, small ? W / 2 : W * 0.68, fly) - 210;
      const top = mix(y0, H * (small ? 0.46 : 0.585), fly) - 120 - Math.max(0, over);
      card.style.transform = `translate(${x}px,${top}px) scale(${mix(0.1, full, fly)}) rotate(${mix(-9, 0, fly)}deg)`;
      card.style.opacity = String(smooth(0, 0.22, fly));
    }
    if (t < 0.5) setTurned(false);
    const words = smooth(0.78, 0.97, t);
    note.current.style.opacity = actions.current.style.opacity = String(words);
    actions.current.style.visibility = words < 0.1 ? "hidden" : "visible";
  });

  return (
    <section id="card" className="cardscene">
      <div>
        <div ref={note} className="cardnote">
          <h2>{copy.heading}</h2>
          <p className="mt-3">{copy.body}</p>
        </div>
        <div ref={actions} className="cardactions">
          <button type="button" className="pen" onClick={() => setTurned(!turned)}>
            {copy.turn}
          </button>
          <button type="button" className="pen" onClick={() => saveContact(details)}>
            {copy.save}
          </button>
        </div>
      </div>
      <div ref={flight} className="cardflight" inert>
        <CallingCard details={details} turned={turned} onTurn={() => setTurned(!turned)} />
      </div>
    </section>
  );
}

const never = () => () => {};

/** Greets by the visitor's clock. The server does not know it, so it says "day". */
export function Greeting() {
  const time = useSyncExternalStore(
    never,
    () => {
      const hour = new Date().getHours();
      return hour < 5 || hour >= 18 ? "evening" : hour < 12 ? "morning" : "afternoon";
    },
    () => "day",
  );
  return <p className="greeting">Good {time}. I’m</p>;
}
