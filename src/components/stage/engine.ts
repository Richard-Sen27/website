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
  /** Height of the window with the browser's bars showing. It stays the same when
   * they slide away, so that nothing on the stage moves because of them. */
  H: number;
  /** How far the page is scrolled, never beyond its ends. */
  y: number;
  /** How far it is pulled beyond its end, while it bounces. */
  over: number;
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
  /** Which way the wall passes while he is away and one scrolls down: right (1) or left (-1). */
  drift?: 1 | -1;
  /** Offset of the ground, so it moves along with the wall. */
  pan?: [number, number];
  /** Scale of the wall, to go with `pan`. */
  zoom?: number;
  /** On phones, fades him out at the feet or the waist so text can follow. */
  cut?: Cut;
  /** 1 where his feet are not seen: the floor then stays out of the picture and
   * the wall stands still behind him. By default wherever he is cut. */
  sunk?: number;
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
/** The window's height with the browser's bars showing, see `Frame.H`. */
export const stageHeight = () => stage.height || window.innerHeight;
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
  // Half his width with the cane, so "gone" means no part of him is showing.
  const gone = wing(spot[0], ((spot[2] * H) / 1536) * (340 / W));
  if (away) {
    // Scrolled off at the top with the page: he stays gone, by the shortest way.
    if (spot[1] <= 0) return [target, target];
    if (spot[1] < HIGH && !wing(spot[0])) return [spot, [spot[0], -0.15, spot[2]]];
    // Out of sight he changes wings at once, so he is on the right side to come back.
    if (gone && gone !== away) return [[1 - spot[0], spot[1], spot[2]], target];
    const nearer = spot[0] > 0.5 ? 1 : -1;
    return [spot, [away === nearer ? target[0] : 1 - target[0], target[1] - (fresh ? RISE : 0), target[2]]];
  }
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
  /** Measured by Stage. */
  height: 0,
  /** Where the lamp is right now, in pixels, for anything that wants to catch it. */
  lamp: [0, 0] as [number, number],
  set(scene: Scene): () => void {
    stage.scene = scene;
    stage.changedAt = performance.now();
    stage.dim = 1;
    return () => {
      if (stage.scene === scene) stage.scene = EMPTY;
    };
  },
};

/* The room. A panelled wall hung with damask, a chevron floor, haze and dust in
 * the beam, and one lamp that everything is lit by: the mouldings have a slope
 * and catch the light on the side that faces it.
 *
 * `org` is where the host's column of the wall meets the floor, in pixels, and
 * `unit` is his height, so the room keeps its size next to him. In the gallery
 * `plain` is 1: no panels and no floor, only cloth that moves with the pictures. */
export const VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

export const FRAGMENT = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 res, org; uniform float dpr, I, unit, plain, time; uniform vec3 light; uniform sampler2D cloth;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float ridge(float d,float c,float w){float t=clamp(1.-abs(d-c)/w,0.,1.);return t*t*(3.-2.*t);}
float profile(float d){return ridge(d,.002,.012)+.4*ridge(d,-.0145,.0045);}
/* Slope of a moulding that runs around a box, and how much of it is gilded. */
vec3 moulding(vec2 r,vec2 b){
  vec2 a=abs(r)-b; float d=max(a.x,a.y);
  if(abs(d)>.03) return vec3(0.);
  vec2 dir=a.x>a.y?vec2(sign(r.x),0.):vec2(0.,sign(r.y));
  float s=(profile(d+.0015)-profile(d-.0015))*1.25;
  return vec3(-dir*s,ridge(d,-.0145,.0035));
}
/* The same for a rail across the whole wall. */
float rail(float y){return ridge(y,0.,.013)+.45*ridge(y,.0175,.0055);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;
  vec2 r=vec2(p.x-org.x,org.y-p.y)/unit;
  float px=1./(unit*dpr);
  vec2 q=p/420.;
  float haze=fbm(q+vec2(time*.03,time*-.012)+fbm(q*1.3+4.+vec2(time*-.04,time*.026))*1.1);
  vec2 to=light.xy-p; float d=length(to*vec2(1.,.86))/light.z;
  float lit=exp(-d*d*1.35);
  vec3 L=normalize(vec3(to.x,-to.y,light.z*.55));

  vec3 col; float floorIn=(1.-plain)*smoothstep(px,-px,r.y);
  /* -- wall -- */
  float silk=texture(cloth,vec2(r.x,-r.y)/vec2(.27,.405)+.5).r;
  float tone=.9+.2*n(r*9.);
  vec3 green=vec3(.128,.196,.160);
  float near=lit*I;
  vec3 weave=green*tone*(.94+(.07+.20*near)*silk)+vec3(.075,.085,.055)*silk*near*near*.5;
  vec3 wall=weave; vec2 slope=vec2(0.); float gilt=0.;
  if(plain<.5){
    float P=.80; float cx=r.x-P*floor(r.x/P+.5);
    vec2 up=vec2(cx,r.y-.90); vec2 low=vec2(cx,r.y-.262);
    vec2 ub=vec2(.325,.365), lb=vec2(.325,.108);
    float in1=smoothstep(px,-px,max(abs(up.x)-ub.x,abs(up.y)-ub.y)+.019);
    vec3 paint=green*vec3(.80,.82,.82)*(.94+.12*n(r*vec2(5.,40.)));
    wall=mix(paint,weave,in1);
    vec3 m=moulding(up,ub)+moulding(low,lb);
    slope=m.xy; gilt=m.z;
    for(int i=0;i<3;i++){
      float at=i==0?.45:i==1?.095:1.345;
      float y=r.y-at;
      slope.y-=(rail(y+.0015)-rail(y-.0015))*1.2;
      if(i==0) gilt=max(gilt,.8*ridge(y,.0175,.0035));
    }
    float foot=smoothstep(0.,.09,r.y);
    wall*=mix(.55,1.,foot);
  }
  /* Away from the lamp the room keeps quiet, for whatever is written there. */
  float calm=.22+.78*smoothstep(.08,.75,near);
  float relief=dot(slope,L.xy)*1.75*calm;
  wall=mix(wall,vec3(.42,.325,.165)*(.6+.5*max(0.,relief)),gilt*.8*calm);
  wall*=max(.25,1.+relief);
  wall+=gilt*vec3(.36,.27,.13)*pow(max(0.,relief),2.)*lit*I;
  col=wall;
  /* -- floor -- */
  if(floorIn>0.){
    float t=max(0.,-r.y), eye=.66, D=2.4;
    float dist=eye*D/(eye+t);
    float mid=(res.x*.5-org.x)/unit;
    vec2 f=vec2(mid+(r.x-mid)*dist/D,D-dist);
    float W=.17, c=f.x/W, id=floor(c), u=fract(c);
    float v=(f.y*1.05+(mod(id,2.)<.5?u:1.-u)*W*.62)/.058;
    float plank=h(vec2(floor(v),id)+7.);
    float g=fract(v), aa=fwidth(v)+.02;
    float seam=smoothstep(0.,aa,g)*smoothstep(0.,aa,1.-g);
    float aw=fwidth(c)+.008; seam*=smoothstep(0.,aw,u)*smoothstep(0.,aw,1.-u);
    float grain=n(vec2(v*9.,(u+id)*5.))*.5+n(vec2(v*22.,(u+id)*9.))*.5;
    vec3 wood=mix(vec3(.175,.112,.068),vec3(.300,.196,.118),plank*.65+grain*.35);
    wood*=mix(.45,1.,seam);
    /* Polished: the lamp and the wall lie in it as a soft long stain. */
    float stain=exp(-pow((p.x-light.x)/(light.z*.42),2.))*exp(-t*3.2);
    wood+=vec3(.19,.185,.13)*stain*I*(.55+.45*plank);
    wood*=mix(.42,1.,smoothstep(0.,.045,t));
    col=mix(col,wood*.9,floorIn);
  }
  /* -- light -- */
  vec3 c=col*(vec3(.105,.128,.122)+I*lit*1.46*vec3(1.08,1.03,.92));
  c+=vec3(.052,.066,.050)*I*lit*smoothstep(.25,.95,haze);
  /* Dust, in two depths. */
  for(int i=0;i<2;i++){
    float k=float(i); float cell=mix(120.,74.,k);
    vec2 g=(p+vec2(time*(5.+4.*k),time*(-3.5-2.*k)+sin(time*.21+k)*9.))/cell;
    vec2 id=floor(g); float a=h(id+k*31.);
    if(a>.62){
      vec2 at=.5+.32*vec2(sin(time*.31*a+a*40.),cos(time*.27+a*90.));
      float s=length(fract(g)-at)*cell;
      c+=vec3(.95,.85,.60)*smoothstep(mix(1.9,1.3,k),0.,s)*lit*lit*I*.42*(.55+.45*sin(time*.8*a+a*60.));
    }
  }
  o=vec4(c+(h(gl_FragCoord.xy*.37)-.5)*.012,1.);
}`;
