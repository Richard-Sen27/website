"use client";

import { useState, type ReactNode } from "react";

import CallingCard, { saveContact, type CardDetails } from "./CallingCard";

/** The calling card as part of a page, rather than handed over by scrolling. */
export default function CardOnTable({
  details,
  copy,
}: {
  details: CardDetails;
  copy: { turn: ReactNode; save: ReactNode };
}) {
  const [turned, setTurned] = useState(false);
  return (
    <div>
      <div className="cardfit" data-fade>
        <CallingCard details={details} turned={turned} onTurn={() => setTurned(!turned)} />
      </div>
      <p className="mt-7 flex flex-wrap gap-x-8 gap-y-3">
        <button type="button" className="pen" onClick={() => setTurned(!turned)}>
          {copy.turn}
        </button>
        <button type="button" className="pen" onClick={() => saveContact(details)}>
          {copy.save}
        </button>
      </p>
    </div>
  );
}
