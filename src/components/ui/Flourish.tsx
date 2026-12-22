import { cx } from "@/components/ui";

const HALF = [
  "M111 12C101 12 99 3 89 3c-8 0-10 11-2 11 6 0 6-7 1-7",
  "M104 13C92 24 74 20 62 13 50 6 38 8 38 14c0 5 7 5 7 1",
  "M56 10.500C40 3 22 12 3 12",
];

/** The site's one ornament, a mirrored pen stroke around a lozenge. */
export function Flourish({ className }: { className?: string }) {
  return (
    <svg className={cx("flourish", className)} viewBox="0 0 240 24" aria-hidden>
      {["", "translate(240 0) scale(-1 1)"].map((transform) => (
        <g key={transform} transform={transform || undefined} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
          {HALF.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      ))}
      <path d="M120 5l5 7-5 7-5-7z" fill="currentColor" />
    </svg>
  );
}

/** The same stroke, carried on to both edges of the column without lifting the pen. */
export function Divider({ className }: { className?: string }) {
  return (
    <div className={cx("divider", className)}>
      <svg className="flourish" viewBox="0 0 240 24" aria-hidden>
        {["", "translate(240 0) scale(-1 1)"].map((transform) => (
          <g key={transform} transform={transform || undefined} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
            <path d={HALF[0]} />
            <path d={HALF[1]} />
            <path d={`${HALF[2]}H-900`} />
          </g>
        ))}
        <path d="M120 5l5 7-5 7-5-7z" fill="currentColor" />
      </svg>
    </div>
  );
}
