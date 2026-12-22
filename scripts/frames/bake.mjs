#!/usr/bin/env node
/**
 * Carves the picture frames and writes them to public/art/frame-*.webp.
 *
 *   node scripts/frames/bake.mjs            all of them
 *   node scripts/frames/bake.mjs portrait   only the ones named
 *
 * Run by hand, not part of the build. Needs Chrome (or CHROME=path) and cwebp.
 * Sizes and mouldings repeat those in src/lib/wall.ts. Raise ART_VERSION there
 * afterwards, since browsers keep the art for a week.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, "../../public/art");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** Width of each moulding. */
const EDGE = { gilt: 40, rope: 40, garland: 40, fluted: 40, parcel: 40, ebony: 34, walnut: 35, slim: 22 };
/** Picture width, its aspect ratio, and the moulding around it. */
const FRAMES = {
  portrait: [300, 2 / 3, "gilt"],
  navigaitor: [520, 1300 / 820, "rope"],
  volkstanz: [240, 760 / 960, "garland"],
  theatre: [300, 900 / 640, "fluted"],
  gdpr: [210, 700 / 860, "parcel"],
  amber: [200, 760 / 940, "parcel"],
  copyink: [250, 0.78, "ebony"],
  poerner: [380, 1000 / 760, "walnut"],
  records: [230, 800 / 940, "ebony"],
  erp: [400, 1100 / 740, "walnut"],
  pirates: [340, 1000 / 740, "walnut"],
  camera: [200, 1, "ebony"],
  prague: [170, 620 / 760, "slim"],
  vienna: [170, 1, "slim"],
  brussels: [160, 600 / 760, "slim"],
  london: [170, 560 / 780, "walnut"],
  next: [170, 1, "slim"],
};
/** Pixels per unit, and the room left around the frame (CARVING in wall.ts). */
const SCALE = 2.4;
const PAD = 20;

const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(FRAMES);
const unknown = names.filter((name) => !FRAMES[name]);
if (unknown.length) {
  console.error(`No such frame: ${unknown.join(", ")}`);
  process.exit(1);
}

const jobs = names.map((name) => {
  const [w, ratio, kind] = FRAMES[name];
  return [name, w, w / ratio, EDGE[kind], kind, name === "portrait", SCALE, PAD];
});
const work = mkdtempSync(join(tmpdir(), "frames-"));
try {
  const page = join(work, "page.html");
  writeFileSync(
    page,
    `<body><script>${readFileSync(join(here, "carve.js"), "utf8")}
for (const [name, ...frame] of ${JSON.stringify(jobs)}) {
  const p = document.createElement("p");
  p.id = name;
  p.textContent = carve(...frame);
  document.body.append(p);
}</script>`,
  );
  const dom = execFileSync(CHROME, ["--headless=new", `--user-data-dir=${join(work, "profile")}`, "--dump-dom", `file://${page}`], {
    encoding: "utf8",
    maxBuffer: 2 ** 28,
    stdio: ["ignore", "pipe", "ignore"],
  });
  for (const name of names) {
    const data = dom.match(new RegExp(`<p id="${name}">data:image/png;base64,([^<]+)`))?.[1];
    if (!data) throw new Error(`${name} was not carved`);
    const png = join(work, `${name}.png`);
    writeFileSync(png, Buffer.from(data, "base64"));
    execFileSync("cwebp", ["-quiet", "-q", "88", "-alpha_q", "100", png, "-o", join(OUT, `frame-${name}.webp`)]);
    console.log(`frame-${name}.webp`);
  }
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
