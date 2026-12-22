/* eslint-disable @next/next/no-img-element -- pre-sized webp, drawn at transform scales next/image cannot know */
import { ART_VERSION, CARVING, type Hung } from "@/lib/wall";

const percent = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`;

/** A painting with its carved frame laid over it. Fills the width it is given. */
export default function Framed({
  piece,
  alt,
  eager = false,
}: {
  piece: Hung;
  alt: string;
  eager?: boolean;
}) {
  const { art, e, ow, oh } = piece;
  const loading = eager ? "eager" : "lazy";
  return (
    <span className="fr" style={{ aspectRatio: `${ow} / ${oh}` }}>
      <span className="pic" style={{ inset: `${percent(e - 3, oh)} ${percent(e - 3, ow)}` }}>
        {art === "next" ? <b /> : <img src={`/art/${art}.webp?v=${ART_VERSION}`} alt={alt} loading={loading} draggable={false} />}
      </span>
      <img
        className="carved"
        src={`/art/frame-${art}.webp?v=${ART_VERSION}`}
        alt=""
        loading={loading}
        draggable={false}
        style={{
          left: percent(-CARVING, ow),
          top: percent(-CARVING, oh),
          width: percent(ow + 2 * CARVING, ow),
          height: percent(oh + 2 * CARVING, oh),
        }}
      />
    </span>
  );
}
