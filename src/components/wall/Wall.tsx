"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { Divider } from "@/components/ui/Flourish";
import Reveal from "@/components/motion/Reveal";
import { clamp, mix, smooth, stage } from "@/components/stage/engine";
import { CARVING, type Piece } from "@/lib/wall";
import Framed from "./Framed";

export interface WallCopy {
  listLabel: string;
  wallLabel: string;
}

/** Frames it takes to step up to a picture, or back from it. */
const STEP = 80;
/** And how many more when it hangs far from where the visitor stands. */
const WALK = 45;
/** And how many more to come back into view after its account was read. */
const RETURN = 25;
/** Frames it takes to go up to the portrait, on the way through it to its page. */
const ENTER = 58;
/** How much closer that brings it, and where in the picture the face is. */
const CLOSER = 0.85;
const FACE = 0.27;

/** Sets off and arrives gently. */
const gentle = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/**
 * The wall. Pictures can be reached in any direction, by dragging, scrolling or
 * the arrow keys, and grow as they come to the centre. It sits in the layout of
 * /projects, so opening a project moves its picture aside while the page with
 * its account arrives next to it.
 */
export default function Wall({ pieces, copy }: { pieces: Piece[]; copy: WallCopy }) {
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const hang = useRef<HTMLDivElement>(null);
  const vignette = useRef<HTMLDivElement>(null);

  const [nearest, setNearest] = useState(0);
  const [listed, setListed] = useState(false);
  const [placeId, setPlaceId] = useState<string | null>(null);

  const slug = pathname.split("/")[2];
  const openId = slug ?? placeId;
  const open = pieces.find((piece) => piece.id === openId) ?? null;
  const place = open?.kind === "place" ? open : null;

  /** The account of a place, which stays for a moment after it is closed, to fade. */
  const [told, setTold] = useState(place);
  if (place && told !== place) setTold(place);
  useEffect(() => {
    if (place || !told) return;
    const timer = setTimeout(() => setTold(null), 220);
    return () => clearTimeout(timer);
  }, [place, told]);

  /** What the animation loop needs to know about React's side of things. */
  /** The list goes as soon as a picture opens. `listed` itself follows once it has faded. */
  const listing = listed && !open;
  const live = useRef({ open, listed: listing });
  useLayoutEffect(() => {
    live.current = { open, listed: listing };
  }, [open, listing]);
  useEffect(() => {
    if (!open || !listed) return;
    const timer = setTimeout(() => setListed(false), 700);
    return () => clearTimeout(timer);
  }, [open, listed]);

  const openPlace = useCallback((id: string | null) => {
    window.history.pushState(null, "", id ? `/projects#${id}` : "/projects");
    setPlaceId(id);
  }, []);

  // A place has no page of its own, only a fragment, so history is read here.
  useEffect(() => {
    const read = () => setPlaceId(window.location.hash.slice(1) || null);
    const frame = requestAnimationFrame(read);
    window.addEventListener("popstate", read);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", read);
    };
  }, [pathname]);

  useEffect(() => {
    const wall = root.current;
    const rail = hang.current;
    if (!wall || !rail) return;
    const links = Array.from(rail.children) as HTMLElement[];

    const cam = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, held: false, idle: 0 };
    const view = { x: 50, y: 48 };
    let openT = 0;
    let enterT = 0;
    /** Where the visitor stood when a picture was chosen, and how long the way is. */
    const from = { x: 0, y: 0 };
    /** The same for the chosen picture, whose way starts where it was seen hanging. */
    const base = { x: 0, y: 0 };
    let step = STEP;
    let focus: Piece | null = null;
    let was: Piece | null = null;
    let closest = 0;
    let zoom = 1;
    let scrolled = 0;
    /** Height of the window as the wall sees it. On phones the address bar comes and
     * goes: an open picture takes no notice, and the wall follows gently. */
    let tall = 0;
    let across = 0;
    /** 1 when the picture comes back from out of sight: then it is already moving. */
    let drop = 0;
    let first = true;
    let wasListed = false;

    const go = (piece: Piece) => {
      cam.tx = piece.x;
      cam.ty = piece.y;
      cam.vx = cam.vy = 0;
    };
    const idle = () => !live.current.open && !live.current.listed;

    const xs = pieces.map((piece) => piece.x);
    const ys = pieces.map((piece) => piece.y);
    const bounds = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];

    const release = stage.set(({ W, H: height, dt, small, calm, k }) => {
      const { open } = live.current;
      const turning = document.documentElement.classList.contains("turning");
      if (!small || calm || !tall || across !== W) tall = height;
      else if (!open) tall = Math.abs(height - tall) < 0.3 ? height : mix(tall, height, k(0.07));
      across = W;
      wall.style.setProperty("--tall", `${tall}px`);
      const H = tall;
      zoom = clamp(Math.min(W / 1440, H / 800), small ? 0.66 : 0.7, 1.35);

      if (open !== was) {
        if (open) {
          go(open);
          if (focus !== open) {
            openT = 0;
            drop = 0;
            base.x = cam.x;
            base.y = cam.y;
          }
          focus = open;
          // Taken up again while it was still going back: carry on from there.
          const done = Math.min(gentle(openT), 0.99);
          from.x = (cam.x - open.x * done) / (1 - done);
          from.y = (cam.y - open.y * done) / (1 - done);
          step = STEP + WALK * smooth(150, 1100, Math.hypot(open.x - cam.x, open.y - cam.y));
          // Arriving straight at a project's address: it is already open.
          if (first) {
            openT = 1;
            cam.x = open.x;
            cam.y = open.y;
          } else if (wasListed) {
            // Chosen from the list, which still covers the wall: no journey
            // past the others, it comes forward out of the dark.
            openT = 0.42;
            cam.x = open.x;
            cam.y = open.y;
          }
        }
        was = open;
      }
      first = false;
      wasListed = live.current.listed;

      if (!cam.held && !open) {
        cam.tx += cam.vx * dt;
        cam.ty += cam.vy * dt;
        const friction = Math.pow(0.93, dt);
        cam.vx *= friction;
        cam.vy *= friction;
        cam.idle += dt;
        if (cam.idle > 14 && Math.hypot(cam.vx, cam.vy) < 0.6) {
          const pull = 1 - Math.pow(0.94, dt);
          cam.tx = mix(cam.tx, pieces[closest].x, pull);
          cam.ty = mix(cam.ty, pieces[closest].y, pull);
        }
      }
      cam.tx = clamp(cam.tx, bounds[0], bounds[1]);
      cam.ty = clamp(cam.ty, bounds[2], bounds[3]);
      // Opening and closing is one eased move driven by time, the same both ways.
      // It starts back while the text is still fading, so that nothing waits.
      const closing = Boolean(open) && turning;
      openT = clamp(openT + (open && !closing ? dt : -dt) / (calm ? 0.001 : step));
      // Going through the portrait. The class is put there and taken away by usePassage.
      const entering = document.documentElement.classList.contains("entering");
      if (entering && !enterT) {
        go(pieces[0]);
        from.x = cam.x;
        from.y = cam.y;
      }
      enterT = clamp(enterT + (entering ? dt : -dt) / ENTER);
      if ((open && !closing) || entering) {
        // The way to a picture and its coming forward are the same movement.
        const way = gentle(open ? openT : enterT);
        cam.x = mix(from.x, cam.tx, way);
        cam.y = mix(from.y, cam.ty, way);
      } else {
        const follow = k(openT > 0 && !cam.held ? 0.05 : 0.14);
        cam.x = mix(cam.x, cam.tx, follow);
        cam.y = mix(cam.y, cam.ty, follow);
        const settle = Math.max(k(0.14), 1 - openT);
        base.x = mix(base.x, cam.x, settle);
        base.y = mix(base.y, cam.y, settle);
        from.x = cam.x;
        from.y = cam.y;
      }
      const near = enterT * enterT * (2 - enterT);
      const closer = 1 + CLOSER * near;
      const E = mix(gentle(openT), 1 - Math.sin(((1 - openT) * Math.PI) / 2), drop);
      // Where .casefile begins, which the frame must not reach.
      const textLeft = W - Math.max(W * 0.095, 136) - Math.min(W * 0.42, 528);
      const middle = Math.min(W * 0.29, (W * 0.04 + textLeft - 24) / 2);
      const spot = small
        ? { x: 0, y: -H * 0.25, h: H * 0.3, w: W * 0.8 }
        : { x: middle - W / 2, y: H * 0.01, h: H * 0.7, w: Math.min(W * 0.42, 1.84 * (textLeft - 24 - middle)) };

      // On phones the picture is part of the page while it is open and scrolls away
      // with its account, see .wall. It comes back from where that left it, but from
      // no further than just above the window: a long account is no longer a way.
      if (open && !closing) {
        const above = H * 0.25 + (open.oh / 2 + CARVING) * Math.min(spot.h / open.oh, spot.w / open.ow);
        scrolled = small ? Math.min(window.scrollY, above) : 0;
        if (small && openT === 1) {
          step = STEP + RETURN * (scrolled / above);
          drop = smooth(0.75, 1, scrolled / above);
        }
      }
      // While it is still part of the page, the page's scrolling is on top of it.
      const lift = closing && small ? window.scrollY : 0;
      const rise = open && !closing ? 0 : scrolled;

      const reach = Math.hypot(W, H) * 0.525;
      const grow = small ? 1.05 : 1.1;
      const shrink = small ? 0.22 : 0.4;
      // The face, not the middle of the picture, is what one walks up to.
      const down = near * closer * FACE * pieces[0].oh * zoom * grow;
      let distance = Infinity;
      let next = closest;
      pieces.forEach((piece, i) => {
        const far = Math.hypot(piece.x - cam.tx, piece.y - cam.ty);
        if (far < distance) {
          distance = far;
          next = i;
        }
        // Like the watch: pictures grow towards the centre, and the space
        // between them grows by the same amount.
        const eye = focus === piece && openT > 0 ? base : cam;
        const dx = (piece.x - eye.x) * zoom;
        const dy = (piece.y - eye.y) * zoom;
        const u = Math.hypot(dx, dy) / reach;
        const spread = grow - shrink * (u < 1 ? u * u - u ** 3 / 2 : 1 - 0.5 / u);
        let x = dx * spread;
        let y = dy * spread;
        let s = zoom * (grow - shrink * smooth(0, 1, u));
        let opacity = 1;
        if (focus === piece) {
          x = mix(x, spot.x, E);
          y = mix(y, spot.y - rise, E);
          s = mix(s, Math.min(spot.h / piece.oh, spot.w / piece.ow), E);
        } else {
          opacity = 1 - smooth(0, 0.92, openT);
          x *= 1 + 0.1 * E;
          y *= 1 + 0.1 * E;
        }
        x *= closer;
        y = y * closer + down + lift;
        s *= closer;
        const style = links[i].style;
        style.transform = `translate(${x - piece.ow / 2}px,${y - piece.oh / 2}px) scale(${s})`;
        style.opacity = String(opacity);
        style.visibility = opacity < 0.004 ? "hidden" : "visible";
        style.zIndex = focus === piece && E > 0 ? "3" : "1";
      });
      if (next !== closest) {
        closest = next;
        setNearest(next);
      }

      view.x = mix(50, small ? 50 : 30, E);
      view.y = mix(48, small ? 26 : 48, E);
      vignette.current?.style.setProperty("--lx", `${view.x}%`);
      vignette.current?.style.setProperty("--ly", `${(view.y / 100) * H}px`);
      return {
        light: [view.x / 100, ((view.y / 100) * H) / height, Math.max(H * 0.72, W * 0.42) / Math.max(height, W * 0.55), 0.95],
        spot: null,
        // The cloth moves at the pace of the pictures in the middle.
        pan: [cam.x * zoom * grow * closer, cam.y * zoom * grow * closer - down + (height - H) / 2],
        zoom: zoom * closer,
      };
    });

    /* -- hands ------------------------------------------------------------- */
    let down: { x: number; y: number; t: number } | null = null;
    let moved = 0;
    const inUi = (event: Event) => Boolean((event.target as Element).closest?.("[data-ui]"));

    const onDown = (event: PointerEvent) => {
      moved = 0;
      if (!idle() || inUi(event) || event.button) return;
      down = { x: event.clientX, y: event.clientY, t: performance.now() };
      cam.vx = cam.vy = 0;
      cam.held = true;
      wall.classList.add("drag");
    };
    const onMove = (event: PointerEvent) => {
      if (!down) return;
      const dx = (event.clientX - down.x) / zoom;
      const dy = (event.clientY - down.y) / zoom;
      const now = performance.now();
      const ms = Math.max(8, now - down.t);
      moved += Math.abs(dx) + Math.abs(dy);
      cam.tx -= dx;
      cam.ty -= dy;
      cam.vx = mix(cam.vx, (-dx / ms) * 16, 0.4);
      cam.vy = mix(cam.vy, (-dy / ms) * 16, 0.4);
      down = { x: event.clientX, y: event.clientY, t: now };
    };
    const onUp = () => {
      if (!down) return;
      if (performance.now() - down.t > 90) cam.vx = cam.vy = 0;
      down = null;
      cam.held = false;
      cam.idle = 0;
      wall.classList.remove("drag");
    };
    // The end of a drag is not a click on whatever lies under the pointer.
    // Enter on a focused picture also arrives as a click, with a detail of 0.
    const onClick = (event: MouseEvent) => {
      if (moved > 6 && event.detail > 0 && !inUi(event)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const onWheel = (event: WheelEvent) => {
      if (!idle()) return;
      event.preventDefault();
      const unit = event.deltaMode ? 30 : 1;
      const sideways = event.shiftKey && !event.deltaX;
      cam.tx += (sideways ? event.deltaY : event.deltaX) * unit;
      cam.ty += (sideways ? 0 : event.deltaY) * unit;
      cam.vx = cam.vy = 0;
      cam.idle = 0;
    };
    const onKey = (event: KeyboardEvent) => {
      const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!by || !idle()) return;
      event.preventDefault();
      const here = pieces[closest];
      let best: Piece | null = null;
      let score = Infinity;
      for (const piece of pieces) {
        const dx = piece.x - here.x;
        const dy = piece.y - here.y;
        const ahead = dx * by[0] + dy * by[1];
        const cost = ahead + 1.8 * (Math.abs(dx * by[1]) + Math.abs(dy * by[0]));
        if (ahead > 40 && cost < score) {
          score = cost;
          best = piece;
        }
      }
      if (best) go(best);
    };
    const onFocus = (event: FocusEvent) => {
      const i = links.indexOf(event.target as HTMLElement);
      if (i >= 0 && idle() && links[i].matches(":focus-visible")) go(pieces[i]);
    };
    const hold = (event: Event) => {
      if (!inUi(event)) event.preventDefault();
    };

    wall.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    wall.addEventListener("click", onClick, true);
    wall.addEventListener("wheel", onWheel, { passive: false });
    wall.addEventListener("mousedown", hold);
    wall.addEventListener("dragstart", hold);
    wall.addEventListener("focusin", onFocus);
    window.addEventListener("keydown", onKey);
    return () => {
      release();
      wall.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      wall.removeEventListener("click", onClick, true);
      wall.removeEventListener("wheel", onWheel);
      wall.removeEventListener("mousedown", hold);
      wall.removeEventListener("dragstart", hold);
      wall.removeEventListener("focusin", onFocus);
      window.removeEventListener("keydown", onKey);
    };
  }, [pieces]);

  /* What hangs further off is fetched once the pictures in view are there, so
   * that walking along the wall does not meet empty places. */
  useEffect(() => {
    let timer = 0;
    const fetchRest = () => {
      timer = window.setTimeout(() => {
        hang.current?.querySelectorAll<HTMLImageElement>("img[loading=lazy]").forEach((img) => {
          img.loading = "eager";
        });
      }, 1200);
    };
    if (document.readyState === "complete") fetchRest();
    else window.addEventListener("load", fetchRest, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", fetchRest);
    };
  }, []);

  /* Escape steps back, whichever way in was used. */
  const back = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (listing) setListed(false);
      else if (place) openPlace(null);
      else back.current?.click();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listing, place, openPlace]);

  const label = pieces[nearest];
  const follow = (piece: Piece) => (event: React.MouseEvent) => {
    if (piece.kind !== "place" || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    openPlace(piece.id);
  };

  return (
    <>
      <div ref={root} className="wall" data-open={Boolean(open)}>
        <div ref={hang} className="hang">
          {pieces.map((piece, i) => (
            <Link
              key={piece.id}
              href={piece.href}
              data-door={piece.kind === "door" ? "" : undefined}
              draggable={false}
              onClick={follow(piece)}
              aria-label={`${piece.title}. ${piece.meta}`}
              tabIndex={open ? -1 : undefined}
              // The same place the first frame puts it, so far pictures stay lazy.
              style={{
                width: piece.ow,
                height: piece.oh,
                transform: `translate(${piece.x - piece.ow / 2}px,${piece.y - piece.oh / 2}px)`,
              }}
            >
              <Framed piece={piece} eager={i === 0} wait={Math.min(650, Math.hypot(piece.x, piece.y) * 0.7)} alt={i === 0 ? piece.title : `Painting for ${piece.title}`} />
            </Link>
          ))}
        </div>
        <div ref={vignette} className="vignette" aria-hidden />

        <p className="sr-only" aria-live="polite">
          {open || listed ? "" : `${label.title}. ${label.meta}`}
        </p>
        <div className="plate" aria-hidden>
          <div style={{ opacity: listed || open ? 0 : 1 }}>
            <strong>{label.title}</strong>
            <Divider />
            <span className="note">{label.meta}</span>
          </div>
        </div>

        <div data-ui className="walllist" data-shown={listing}>
          {pieces
            .filter((piece) => piece.kind !== "door")
            .map((piece) => (
              <Link key={piece.id} href={piece.href} onClick={follow(piece)}>
                <span className="leader">
                  <strong>{piece.title}</strong> <i aria-hidden />
                  <span className="note">{piece.meta}</span>
                </span>
              </Link>
            ))}
        </div>
        <button data-ui type="button" className="pen listbutton" aria-expanded={listed} onClick={() => setListed(!listed)}>
          {listed ? copy.wallLabel : copy.listLabel}
        </button>
      </div>

      {slug ? <Link ref={back} href="/projects" hidden tabIndex={-1} aria-hidden /> : null}
      {told ? (
        <article key={told.id} className="casefile" data-gone={!place || undefined}>
          <Reveal delay={450}>
            <h2>{told.title}</h2>
            <p className="note mt-2">{told.meta}</p>
            <p className="mt-7">{told.text}</p>
            <p className="mt-8">
              <button type="button" className="pen" onClick={() => openPlace(null)}>
                {copy.wallLabel}
              </button>
            </p>
          </Reveal>
        </article>
      ) : null}
    </>
  );
}
