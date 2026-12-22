/**
 * The silk on the walls: one repeat of a damask, drawn once into a small canvas
 * and handed to the ground shader as a texture. White is the figure, black the
 * ground of the cloth. Everything is mirrored around the middle and set in a
 * half drop, the way such cloth has always been woven.
 */
export const REPEAT = { w: 512, h: 768 };

export function damask(): HTMLCanvasElement {
  const { w, h } = REPEAT;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  // Only the red channel is read, so this is a height rather than a colour.
  c.fillStyle = "black";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = c.fillStyle = "white";
  c.lineCap = "round";

  const leaf = (x: number, y: number, turn: number, long: number, wide: number, vein = true) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(wide * 1.1, -long * 0.3, wide * 0.8, -long * 0.75, 0, -long);
    c.bezierCurveTo(-wide * 0.8, -long * 0.75, -wide * 1.1, -long * 0.3, 0, 0);
    c.fill();
    if (vein) {
      c.globalCompositeOperation = "destination-out";
      c.lineWidth = Math.max(2, wide * 0.13);
      c.beginPath();
      c.moveTo(0, -long * 0.12);
      c.lineTo(0, -long * 0.8);
      c.stroke();
    }
    c.restore();
  };
  const both = (draw: () => void) => {
    draw();
    c.save();
    c.scale(-1, 1);
    draw();
    c.restore();
  };

  /** A pointed fruit, as a path around the middle. */
  const fruit = (k: number, down = 0) => {
    const x = 92 * k;
    const y = 128 * k;
    c.beginPath();
    c.moveTo(0, down - y);
    c.bezierCurveTo(x * 0.3, down - y * 0.62, x, down - y * 0.5, x, down + y * 0.1);
    c.bezierCurveTo(x, down + y * 0.6, x * 0.45, down + y * 0.74, 0, down + y * 0.86);
    c.bezierCurveTo(-x * 0.45, down + y * 0.74, -x, down + y * 0.6, -x, down + y * 0.1);
    c.bezierCurveTo(-x, down - y * 0.5, -x * 0.3, down - y * 0.62, 0, down - y);
  };
  const cut = (draw: () => void) => {
    c.globalCompositeOperation = "destination-out";
    draw();
    c.globalCompositeOperation = "source-over";
  };

  /** The pomegranate: a scalloped husk around a fruit full of seeds. */
  const motif = (x: number, y: number) => {
    c.save();
    c.translate(x, y);
    both(() => {
      // Two broad leaves that hold it, and the scrolls they grow from.
      leaf(22, 128, 1.02, 124, 25);
      leaf(14, 142, 2.2, 74, 17);
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(0, 158);
      c.bezierCurveTo(34, 150, 66, 176, 84, 150);
      c.bezierCurveTo(94, 132, 68, 124, 66, 142);
      c.stroke();
      // Scallops along the husk.
      for (const [px, py] of [[17, -98], [42, -76], [66, -50], [84, -20], [91, 12], [84, 45], [64, 74], [36, 94]]) {
        c.beginPath();
        c.arc(px, py, 15, 0, 7);
        c.fill();
      }
      leaf(5, -118, 0.62, 66, 16, false);
    });
    leaf(0, -112, 0, 88, 17, false);
    leaf(0, 140, Math.PI, 88, 16);
    fruit(1);
    c.fill();
    cut(() => {
      fruit(0.84, 2);
      c.fill();
    });
    fruit(0.7, 3);
    c.fill();
    cut(() => {
      fruit(0.7, 3);
      c.save();
      c.clip();
      c.lineWidth = 4;
      for (let i = -8; i <= 8; i++) {
        for (const lean of [-1, 1]) {
          c.beginPath();
          c.moveTo(i * 30 - 130 * lean, -180);
          c.lineTo(i * 30 + 130 * lean, 180);
          c.stroke();
        }
      }
      c.restore();
    });
    c.restore();
  };

  // The ogee trellis between the motifs, with leaves along it.
  const trellis = (side: number) => {
    const at = (t: number) => [w / 2 + side * (w / 4 - Math.cos(t * Math.PI * 2) * w * 0.235) , t * h];
    c.lineWidth = 7;
    c.beginPath();
    for (let i = -2; i <= 66; i++) {
      const [x, y] = at(i / 64);
      if (i === -2) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    for (let i = 0; i < 16; i++) {
      const [x, y] = at((i + 0.5) / 16);
      const [nx, ny] = at((i + 0.6) / 16);
      const along = Math.atan2(nx - x, y - ny);
      leaf(x, y, along + (i % 2 ? 0.75 : -0.75), 34, 9, false);
    }
  };
  trellis(1);
  trellis(-1);

  motif(w / 2, h / 2);
  for (const x of [0, w]) for (const y of [0, h]) motif(x, y);
  return canvas;
}
