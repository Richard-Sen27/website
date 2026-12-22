const METAL: Record<string, string> = { "1st": "gold", "2nd": "silver", "3rd": "bronze" };
const ROMAN: Record<string, string> = { "1st": "I", "2nd": "II", "3rd": "III" };
const LEAVES = [0, 1, 2, 3, 4, 5, 6];

/** A struck medal: laurel around the place, or around a lozenge where there is none. */
export default function Medal({ place }: { place: string }) {
  return (
    <svg className="medal" data-metal={METAL[place] ?? "gold"} viewBox="0 0 80 80" aria-hidden>
      <circle className="medal-body" cx="40" cy="40" r="37" />
      <circle className="medal-line" cx="40" cy="40" r="33.5" strokeDasharray=".1 3.4" strokeWidth="1.9" strokeLinecap="round" />
      <circle className="medal-line" cx="40" cy="40" r="30" strokeWidth=".7" />
      {[1, -1].map((side) => (
        <g key={side} transform={`translate(40 40) scale(${side} 1)`}>
          <path className="medal-line" d="M2 24C17 23 25 11 23.500-8" strokeWidth="1" />
          {LEAVES.map((i) => {
            const turn = 20 + i * 14.5;
            return (
              <g key={i} transform={`rotate(${-turn}) translate(0 24)`}>
                <path className="medal-leaf" d="M0 0C2.500-4.500 7-5.500 10.500-3.500C7.500 0 3.500 1.500 0 0Z" />
                <path className="medal-leaf" d="M0 0C2.500 3 6 4 9 2.500C6.500-.5 3-1.200 0 0Z" transform="translate(-1 -3) scale(.8)" />
              </g>
            );
          })}
        </g>
      ))}
      {METAL[place] ? (
        <text x="40" y="51" textAnchor="middle" fontSize="31">
          {ROMAN[place]}
        </text>
      ) : (
        <path className="medal-leaf" d="M40 28L48 40L40 52L32 40Z" />
      )}
    </svg>
  );
}
