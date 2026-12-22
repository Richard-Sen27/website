/**
 * The stage: one light, one ground and one figure that persist across pages.
 *
 * It lives in the root layout and never unmounts, so on navigation the light
 * and the host travel from where they were to where the next page wants them.
 * A page takes part by handing over a scene, a function called once per frame
 * that says where both should be.
 */

/** Eye position, foot position and picture height, relative to the viewport. */
export type Spot = [x: number, foot: number, height: number];
/** Centre, radius and brightness, relative to the viewport. */
export type Light = [x: number, y: number, radius: number, brightness: number];

export interface Frame {
  W: number;
  H: number;
  /** Frames since the last tick, 1 at 60 fps. */
  dt: number;
  small: boolean;
  calm: boolean;
  /** Frame rate independent easing factor. */
  k: (rate: number) => number;
}

export interface Look {
  light: Light;
  /** Null leaves the host where he is, for the wall, where he is hidden. */
  spot: Spot | null;
  /** Pixels the host is carried up by, once the page has scrolled past him. */
  lift?: number;
  /** Offset of the ground, so it moves along with the wall. */
  pan?: [number, number];
  /** On phones, fades him out at the feet or the waist so text can follow. */
  cut?: Cut;
}

export type Cut = "foot" | "waist";

export type Scene = (frame: Frame) => Look;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const isSmall = () => window.innerWidth <= 760;
export const isCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Whether a position is beyond the left (-1) or right (1) edge, or on stage (0). */
export const wing = (x: number, reach = 0.1) => (x < -reach ? -1 : x > 1 + reach ? 1 : 0);

/**
 * He takes the shorter way: out by the edge he is closer to, and in by the edge
 * closer to where he will stand. Off stage nobody sees him change sides.
 * He never slides level either. On a new page he leaves upwards, comes in from
 * below, and dips on his way from one place to another. During a scroll the
 * scene itself sees to that, see `rise`.
 * Returns where he is now and where he should head.
 */
export function shortcut(spot: Spot, target: Spot, W: number, H: number, fresh: boolean): [Spot, Spot] {
  const away = wing(target[0]);
  if (away) {
    // Scrolled off at the top with the page: he stays gone, by the shortest way.
    if (spot[1] <= 0) return [target, target];
    if (spot[1] < HIGH && !wing(spot[0])) return [spot, [spot[0], -0.15, spot[2]]];
    const nearer = spot[0] > 0.5 ? 1 : -1;
    return [spot, [away === nearer ? target[0] : 1 - target[0], target[1] - (fresh ? RISE : 0), target[2]]];
  }
  // Half his width with the cane, so "gone" means no part of him is showing.
  const gone = wing(spot[0], ((spot[2] * H) / 1536) * (340 / W));
  // And back the same way, down from the top.
  if (gone && target[1] < HIGH) return [[target[0], Math.min(0, target[1]), target[2]], target];
  const side = Math.sign(target[0] - 0.5);
  let from = spot;
  if (gone && side && side !== gone) from = [1 - spot[0], target[1], target[2]];
  if (!fresh) return [from, target];
  if (gone) from = [from[0], target[1] + RISE / 3, target[2]];
  const far = Math.min(0.6, Math.abs(target[0] - from[0]));
  return [from, [target[0], target[1] + far * 0.9, target[2]]];
}

/** How far he moves up or down on his way off or onto the stage. */
const RISE = 0.3;
/** With his feet above this he is being carried off by the page. */
const HIGH = 0.6;

/**
 * Height to add to his path between two beats, `u` of the way along. Scrolling
 * down carries him up: out at the top of a slope, in from the foot of one, and
 * between two places he dips early and rises into place. Scrolling up is the
 * reverse, down into place from above. `down` is 1 for down, 0 for up, and
 * passes smoothly from one to the other when the visitor turns around.
 */
export function rise(from: Spot, to: Spot, u: number, down: number): number {
  const a = wing(from[0]);
  const b = wing(to[0]);
  if (a && b) return u < 0.5 ? -RISE : RISE;
  if (b) return -RISE * u;
  if (a) return RISE * (1 - u);
  const reach = Math.abs(to[0] - from[0]) * 0.27 * 6.75 * u * (1 - u);
  return reach * mix(-u, 1 - u, down);
}

/** Where he waits when a page has not said otherwise: out of the picture. */
const EMPTY: Scene = () => ({ light: [0.5, 0.3, 1, 0.5], spot: [1.4, 0.955, 1] });

export const stage = {
  scene: EMPTY as Scene,
  changedAt: -1e9,
  /** 0 takes the light down, for the moment between a page and the wall. */
  dim: 1,
  set(scene: Scene): () => void {
    stage.scene = scene;
    stage.changedAt = performance.now();
    stage.dim = 1;
    return () => {
      if (stage.scene === scene) stage.scene = EMPTY;
    };
  },
};

/* The painted ground: soft mottling that drifts like fog, one pool of light,
 * and a floor that curves up into the wall. */
export const VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

export const FRAGMENT = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 res, pan; uniform float dpr, I, floorY, time; uniform vec3 light;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y*dpr - gl_FragCoord.y)/dpr;
  vec2 q = (p+pan)/360.; float fl = smoothstep(-70.,50.,p.y-floorY);
  vec2 qf = vec2(q.x*.7, q.y*1.6); vec2 w = mix(q,qf,fl);
  float m = fbm(w+vec2(time*.042,time*-.014)+fbm(w*1.3+4.+vec2(time*-.055,time*.034))*1.1);
  vec3 col = mix(vec3(.105,.170,.135), vec3(.275,.400,.325), mix(smoothstep(.1,.95,m), .42, fl*.8));
  col *= 1.-.2*fl*(1.-smoothstep(0.,260.,p.y-floorY)*.5);
  float d = length((p-light.xy)*vec2(1.,.86))/light.z;
  vec3 c = col*(vec3(.13,.155,.145) + I*exp(-d*d*1.35)*1.22*vec3(1.05,1.04,.98));
  o = vec4(c+(h(gl_FragCoord.xy*.37)-.5)*.014,1.);
}`;
