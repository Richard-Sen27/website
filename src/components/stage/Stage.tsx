"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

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

/** What he wears: public/art/me-*.webp and the shadow that goes with it. */
const OUTFIT = "evening";

const onWall = (path: string) => path.startsWith("/projects");

export default function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("leaving", "to-wall", "turning");
    root.classList.toggle("onwall", onWall(pathname));
    root.classList.toggle("onhome", pathname === "/");
  }, [pathname]);

  /* Lets the page go before the next one arrives. Listens on body, which is
   * below React's own listener and above the wall, whose drag guard must be
   * able to stop a click first. */
  useEffect(() => {
    let timer = 0;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest?.("a");
      if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin) return;
      const from = location.pathname;
      const to = link.pathname;
      if (to === from || /^\/(admin|api)|\.\w+$/.test(to) || isCalm()) return;

      const within = onWall(from) && onWall(to);
      if (within && from === "/projects") return;
      event.preventDefault();
      const root = document.documentElement;
      root.classList.add(within ? "turning" : "leaving");
      if (!within && (onWall(from) || onWall(to))) {
        root.classList.add("to-wall");
        stage.dim = 0;
      }
      clearTimeout(timer);
      timer = window.setTimeout(
        () => router.push(link.pathname + link.search + link.hash),
        within ? 220 : 420,
      );
    };
    document.body.addEventListener("click", onClick);
    return () => {
      clearTimeout(timer);
      document.body.removeEventListener("click", onClick);
    };
  }, [router]);

  useEffect(() => {
    const cv = canvas.current;
    const fig = figure.current;
    if (!cv || !fig) return;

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
        for (const name of ["res", "pan", "dpr", "I", "floorY", "time", "light"]) {
          at[name] = gl.getUniformLocation(program, name);
        }
      } else program = null;
    }
    root.classList.toggle("no-gl", !program);

    let W = 0;
    let H = 0;
    const size = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      // The ground is soft, so it can be drawn small and scaled up.
      const d = Math.min(window.devicePixelRatio || 1, 1.5) * 0.7;
      cv.width = W * d;
      cv.height = H * d;
      if (gl && program) {
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform1f(at.dpr, d);
        gl.uniform2f(at.res, W, H);
      }
    };
    size();
    window.addEventListener("resize", size);

    /* -- one clock --------------------------------------------------------- */
    let light: Light | null = null;
    let spot: Spot | null = null;
    let intensity = 0;
    let floor = 1;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = clamp((now - last) / 16.67, 0.2, 4);
      last = now;
      const frame: Frame = {
        W,
        H,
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
      if (look.spot) {
        const [from, to]: [Spot, Spot] = spot ? shortcut(spot, look.spot, W, H, now - stage.changedAt < 1500) : [look.spot, look.spot];
        spot = from.map((v, i) => mix(v, to[i], gs)) as Spot;
        const z = (spot[2] * H) / 1536;
        fig.style.transform = `translate3d(${spot[0] * W - 500 * z}px,${spot[1] * H - 1480 * z - (look.lift ?? 0)}px,0) scale(${z})`;
      } else spot = null;
      // The floor goes with him, and back to its place once he has left.
      const gone = !spot || wing(spot[0], 0.3);
      floor = mix(floor, spot && !gone ? spot[1] : 0.985, frame.k(gone ? 0.04 : 0.3));
      const side = !spot || spot[0] < -0.1 || spot[0] > 1.1 ? "" : spot[0] < 0.5 ? "left" : "right";
      if (root.dataset.host !== side) root.dataset.host = side;
      if (host.current) host.current.dataset.cut = look.cut ?? "";

      intensity = mix(intensity, stage.dim, frame.k(stage.dim ? 0.03 : 0.13));
      if (gl && program) {
        const pan = look.pan ?? [0, 0];
        gl.uniform1f(at.I, intensity * light[3]);
        gl.uniform1f(at.time, calm ? 0 : (now / 1000) % 3600);
        gl.uniform1f(at.floorY, spot ? floor * H - spot[2] * H * 0.06 - (look.lift ?? 0) : 1e5);
        gl.uniform2f(at.pan, pan[0], pan[1]);
        gl.uniform3f(at.light, light[0] * W, light[1] * H, light[2] * Math.max(H, W * 0.55));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} id="stage" aria-hidden />
      {/* The same man is in the framed portrait with a proper alt text. Here he
          is scenery, and announcing him on every page would only get in the way. */}
      <div ref={host} id="host" aria-hidden>
        <div ref={figure} className="fig">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sh" src={`/art/shadow-${OUTFIT}.webp`} alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/art/me-${OUTFIT}.webp`} alt="" />
        </div>
      </div>
    </>
  );
}
