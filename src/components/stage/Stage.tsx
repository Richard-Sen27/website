"use client";

import { useEffect, useRef } from "react";

import { damask } from "./damask";
import { usePassage } from "./usePassage";
import { useOutfit } from "./wardrobe";
import {
  clamp,
  FRAGMENT,
  isCalm,
  isSmall,
  mix,
  shortcut,
  smooth,
  stage,
  VERTEX,
  type Frame,
  type Light,
  type Spot,
  wing,
} from "./engine";

/** How far the lamp leans towards the pointer, as a share of the way there. */
const LEAN = 0.16;
/** Where the floor goes while nobody stands on it: below the canvas, for reading. */
const NO_FLOOR = 1.14;
/** Share of the wall's sideways way that it covers per frame. Fingers are not even. */
const GLIDE = 0.2;

export default function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const gauge = useRef<HTMLDivElement>(null);
  const outfit = useOutfit();

  usePassage();

  useEffect(() => {
    const cv = canvas.current;
    const fig = figure.current;
    const small = gauge.current;
    if (!cv || !fig || !small) return;

    const calm = isCalm();
    const root = document.documentElement;

    /* -- the ground ------------------------------------------------------- */
    const gl = cv.getContext("webgl2", { antialias: false, alpha: false });
    const at: Record<string, WebGLUniformLocation | null> = {};
    let program: WebGLProgram | null = null;
    if (gl) {
      program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX],
        [gl.FRAGMENT_SHADER, FRAGMENT],
      ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.useProgram(program);
        for (const name of ["res", "org", "dpr", "I", "unit", "plain", "time", "light"]) {
          at[name] = gl.getUniformLocation(program, name);
        }
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, damask());
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else program = null;
    }
    root.classList.toggle("no-gl", !program);

    let W = 0;
    let H = 0;
    /** Height of the canvas, which also reaches behind the browser's bars. */
    let V = 0;
    /** Height of the whole page. */
    let page = 0;
    /** Goes down when the graphics cannot keep up. */
    let quality = 1;
    let slow = 0;
    const size = () => {
      W = window.innerWidth;
      H = stage.height = small.clientHeight || window.innerHeight;
      V = Math.max(H, cv.clientHeight);
      // Fine enough for the mouldings, and no finer than a laptop can draw.
      const ratio = window.devicePixelRatio || 1;
      const d = Math.min(ratio, 1.4, Math.sqrt(3.2e6 / (W * V))) * quality;
      cv.width = W * d;
      cv.height = V * d;
      if (gl && program) {
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform1f(at.dpr, d);
        gl.uniform2f(at.res, W, V);
      }
    };
    size();
    // Bars that come and go also resize the window. Drawing everything anew for
    // them would make the room jump in the middle of a scroll.
    const onResize = () => {
      if (window.innerWidth !== W || small.clientHeight !== H || Math.max(H, cv.clientHeight) !== V) size();
    };
    window.addEventListener("resize", onResize);
    const measure = () => {
      page = document.documentElement.scrollHeight;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);

    /* -- the lamp leans towards the pointer, and frames towards it too -- */
    const hand = { x: 0, y: 0, tx: 0, ty: 0 };
    let tilted: HTMLElement | null = null;
    const onPoint = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || calm) return;
      hand.tx = event.clientX / W - 0.5;
      hand.ty = event.clientY / H - 0.5;
      const over = (event.target as Element).closest?.<HTMLElement>(".fr, .card") ?? null;
      if (tilted && tilted !== over) tilted.removeAttribute("data-lit");
      tilted = over;
      if (!over) return;
      const box = over.getBoundingClientRect();
      over.dataset.lit = "";
      over.style.setProperty("--gx", clamp((event.clientX - box.left) / box.width).toFixed(3));
      over.style.setProperty("--gy", clamp((event.clientY - box.top) / box.height).toFixed(3));
    };
    window.addEventListener("pointermove", onPoint, { passive: true });

    /* -- one clock --------------------------------------------------------- */
    let light: Light | null = null;
    let spot: Spot | null = null;
    let intensity = 0;
    let floor = 1;
    /** Where the room is, sideways, in windows. It goes wherever he goes. */
    let room = 0.5;
    let unit = 1;
    let scroll = window.scrollY;
    /** What the wall still has to move sideways. */
    let owed = 0;
    let sunk = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = clamp((now - last) / 16.67, 0.2, 4);
      const raw = window.scrollY;
      const y = clamp(raw, 0, Math.max(0, page - window.innerHeight));
      last = now;
      // A second or so of missed frames, and the room is drawn a little softer.
      // An even 30 a second is a phone saving power, which this would not change.
      const saving = Math.abs(dt - 2) < 0.12;
      slow = Math.max(0, slow + (dt > 1.5 && !saving ? 1 : -0.5));
      if (slow > 40 && quality > 0.5) {
        quality *= 0.75;
        slow = 0;
        size();
      }
      const frame: Frame = {
        W,
        H,
        y,
        over: raw - y,
        dt,
        calm,
        small: isSmall(),
        k: (rate) => (calm ? 1 : 1 - Math.pow(1 - rate, dt)),
      };
      const look = stage.scene(frame);

      // A new page is walked to unhurriedly, a scroll is followed closely.
      const settle = smooth(0, 1500, now - stage.changedAt);
      const gl0 = frame.k(mix(0.045, 0.11, settle));
      const gs = frame.k(mix(0.05, 0.13, settle));
      light = light ? (light.map((v, i) => mix(v, look.light[i], gl0)) as Light) : look.light;
      const stood = spot?.[0];
      if (look.spot) {
        const [from, to]: [Spot, Spot] = spot ? shortcut(spot, look.spot, W, H, now - stage.changedAt < 1500) : [look.spot, look.spot];
        spot = from.map((v, i) => mix(v, to[i], gs)) as Spot;
        const z = (spot[2] * H) / 1536;
        fig.style.transform = `translate3d(${spot[0] * W - 500 * z}px,${spot[1] * H - 1480 * z}px,0) scale(${z})`;
      } else spot = null;
      // The room is fixed to him: when he moves on screen it is the camera that
      // travels. Once he is out of the picture, scrolling walks along the wall.
      const gone = !spot || wing(spot[0], 0.3) || spot[1] < 0.72;
      if (spot) {
        if (stood === undefined) room = spot[0];
        const moved = stood === undefined ? 0 : spot[0] - stood;
        // A jump is him changing wings unseen. The wall stays where it is.
        const step = Math.abs(moved) < 0.25 ? moved : 0;
        room += step;
        if (wing(spot[0], 0.12)) {
          owed += clamp((y - scroll) / H, -0.2, 0.2) * 0.22 * (look.drift ?? -1);
          const paid = owed * frame.k(GLIDE);
          owed -= paid;
          room += paid;
        } else {
          owed = 0;
          const width = (0.8 * unit * H) / W;
          const off = room - spot[0];
          // The wall lines up behind him again as he walks, by going a little
          // faster or slower than he does, but never the other way.
          const most = calm ? 1 : Math.abs(step) * 0.7;
          room -= clamp(off - Math.round(off / width) * width, -most, most);
        }
      }
      scroll = y;
      const leaving = spot ? smooth(0, 0.3, Math.max(-spot[0], spot[0] - 1)) : 1;
      const below = (NO_FLOOR * V) / H;
      sunk = mix(sunk, look.sunk ?? (look.cut ? 1 : 0), frame.k(mix(0.045, 0.35, settle)));
      const ground = !spot || gone ? below : mix(spot[1], below, Math.max(leaving, sunk));
      floor = mix(floor, ground, frame.k(gone ? 0.05 : 0.35));
      unit = mix(unit, spot ? spot[2] : 1, frame.k(0.4));
      const side = !spot || spot[0] < -0.1 || spot[0] > 1.1 ? "" : spot[0] < 0.5 ? "left" : "right";
      if (root.dataset.host !== side) root.dataset.host = side;
      if (host.current) host.current.dataset.cut = look.cut ?? "";

      intensity = mix(intensity, stage.dim, frame.k(stage.dim ? 0.03 : 0.13));
      if (gl && program) {
        hand.x = mix(hand.x, hand.tx, frame.k(0.05));
        hand.y = mix(hand.y, hand.ty, frame.k(0.05));
        const lampX = (light[0] + hand.x * LEAN) * W;
        const lampY = (light[1] + hand.y * LEAN) * H;
        stage.lamp = [lampX, lampY];
        gl.uniform1f(at.I, intensity * light[3]);
        gl.uniform1f(at.time, calm ? 40 : (now / 1000) % 3600);
        gl.uniform3f(at.light, lampX, lampY, light[2] * Math.max(H, W * 0.55));
        const pan = look.pan;
        gl.uniform1f(at.plain, pan ? 1 : 0);
        gl.uniform1f(at.unit, (pan ? 0.95 * (look.zoom ?? 1) * 800 : unit * H));
        if (pan) gl.uniform2f(at.org, W / 2 - pan[0], H / 2 - pan[1]);
        else gl.uniform2f(at.org, room * W, (floor - unit * 0.085) * H);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPoint);
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} id="stage" aria-hidden />
      <div ref={gauge} className="gauge" aria-hidden />
      {/* The same man is in the framed portrait with a proper alt text. Here he
          is scenery, and announcing him on every page would only get in the way. */}
      <div ref={host} id="host" aria-hidden>
        <div ref={figure} className="fig">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sh" src={`/art/shadow-${outfit}.webp`} alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/art/me-${outfit}.webp`} alt="" />
        </div>
      </div>
    </>
  );
}
