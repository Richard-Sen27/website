/**
 * How the wall is hung. Positions are in wall units from the centre, `w` is the
 * width of the picture itself and `ar` its width over height. The carved frames
 * are images baked for exactly these sizes, see `public/art/frame-*.webp`.
 */
/** `gilt`, the carved vine, is kept for the portrait. The other wide gold frames each
 * take something from their picture. */
type Moulding = "gilt" | "rope" | "garland" | "fluted" | "parcel" | "ebony" | "walnut" | "slim";

const EDGE: Record<Moulding, number> = { gilt: 40, rope: 40, garland: 40, fluted: 40, parcel: 40, ebony: 34, walnut: 35, slim: 22 };
/** How far the carving may reach beyond the frame. */
export const CARVING = 20;
/** Browsers keep the art for a week. Raise this whenever a painting or a frame
 * is replaced under its old name, or old frames end up around new sizes. */
export const ART_VERSION = 3;

interface Hook {
  art: string;
  x: number;
  y: number;
  w: number;
  ar: number;
  f: Moulding;
}

/** Paintings for entries of the projects collection, by slug. */
export const PROJECT_HOOKS: Record<string, Hook> = {
  "navigai-tor": { art: "navigaitor", x: -588, y: -140, w: 520, ar: 1300 / 820, f: "rope" },
  "copy-ink": { art: "copyink", x: 435, y: -98, w: 250, ar: 0.78, f: "ebony" },
  "poerner-schematic-verification": { art: "poerner", x: 501, y: 362, w: 380, ar: 1000 / 760, f: "walnut" },
  "police-ocr": { art: "records", x: -425, y: 320, w: 230, ar: 800 / 940, f: "ebony" },
  "erp-scipio": { art: "erp", x: 33, y: -547, w: 400, ar: 1100 / 740, f: "walnut" },
  "gdpr-compliance-platform": { art: "gdpr", x: -432, y: -599, w: 210, ar: 700 / 860, f: "parcel" },
  "volkstanzverband-burgenland": { art: "volkstanz", x: 514, y: -569, w: 240, ar: 760 / 960, f: "garland" },
  "pirates-n-ships": { art: "pirates", x: 470, y: 770, w: 340, ar: 1000 / 740, f: "walnut" },
  amber: { art: "amber", x: -400, y: 710, w: 200, ar: 760 / 940, f: "parcel" },
  "kate-ushakova": { art: "camera", x: 894, y: -478, w: 200, ar: 1, f: "ebony" },
};

/** Paintings for the places listed in content/projects/_index.yml, by id. */
export const PLACE_HOOKS: Record<string, Hook> = {
  theatre: { art: "theatre", x: 0, y: 497, w: 300, ar: 900 / 640, f: "fluted" },
  prague: { art: "prague", x: 786, y: -100, w: 170, ar: 620 / 760, f: "slim" },
  vienna: { art: "vienna", x: -766, y: 256, w: 170, ar: 1, f: "slim" },
  brussels: { art: "brussels", x: -765, y: -553, w: 160, ar: 600 / 760, f: "slim" },
  london: { art: "london", x: -779, y: 602, w: 170, ar: 560 / 780, f: "walnut" },
};

export const PORTRAIT_HOOK: Hook = { art: "portrait", x: 0, y: 0, w: 300, ar: 2 / 3, f: "gilt" };

/** A project added without a painting gets a blank canvas in one of these. */
export const SPARE_HOOKS: Hook[] = (
  [[1230, -290], [1230, 90], [-1120, -330], [-1120, 80], [-1120, 480], [1230, 470]] as const
).map(([x, y]) => ({ art: "next", x, y, w: 170, ar: 1, f: "slim" }));

export interface Hung extends Hook {
  /** Moulding width, and the outer size of the framed picture. */
  e: number;
  ow: number;
  oh: number;
}

export interface Piece extends Hung {
  id: string;
  kind: "project" | "place" | "door";
  title: string;
  meta: string;
  href: string;
  /** Places are short enough to be told on the wall itself. */
  text?: string;
}

export function hung(hook: Hook): Hung {
  const e = EDGE[hook.f];
  return { ...hook, e, ow: hook.w + e * 2, oh: hook.w / hook.ar + e * 2 };
}
