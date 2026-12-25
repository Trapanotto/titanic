import * as T from 'three'
import { onPhone } from './assets.ts'
import { beam, shellAt } from './beam.ts'
import { rng } from './craft.ts'
import { fadeAt, filmFrame } from './sequence.ts'

// Water thrown up where the sea meets moving steel or ice. Every droplet is a
// closed ballistic arc of film time, evaluated on the graphics card, so the
// film can be scrubbed in either direction without a particle history.
//
// A source is a line on the water. Continuous ones follow the edge at which the
// hull enters the sea. A blow, such as a falling funnel, throws everything up
// within half a second, first as a sheet that breaks into fingers, then as
// clumps, and leaves a mist that drifts off.
export type Source = {
  from: [x: number, z: number]
  to: [x: number, z: number]
  width: number
  speed: number
  strength: number
  start: number
  // Shorter than `life`: a single blow. Otherwise the source keeps running.
  lasts: number
  life: number
  // Metres above the sea at which the water, or powdered ice, sets out.
  height?: number
  // Thrown straight up from a round patch instead of out from a line.
  upright?: boolean
  // Only heavy drops: water running off a rising hull.
  drain?: boolean
}
// Bow: deck edge, port, starboard. Stern: the same and its keel. Then the ice,
// four funnels, the fall of the stern and the two places where the sea closes.
const slots = 18
const [ice, drop, closing, boil, column, collapse, dust] = [7, 12, 13, 14, 15, 16, 17]
// Free by then: water draining from the stern, and the mist over its grave.
const [runs, veil] = [9, 12]
const lanes = 16
// Water keeps the place and the force it left with. The shader therefore looks
// up where its source was when a drop was born, up to two seconds ago.
const past = 5,
  gap = 0.55
// Drops are dealt out to the sources of a shot, more to those near the lens.
const deals: [start: number, slots: number[]][] = [
  [0, [ice, ice, ice, dust, dust, dust, 0, 1, 2, 3, 4, 5, 0, 1, 2, 3]],
  [35, [0, 0, 1, 1, 2, 2]],
  [48, [0, 0, 1, 1, 2, 2, 8, 8, 8, 9, 9, 9, 9]],
  [54.94, [8, 0, 1, 2, 3, 4, 5, 10, 10, 10, 9, 11, 11, drop, drop, closing]],
  [61, [3, 3, 4, 4, 4, 5, 5, 6, 8, 8, 8, 10, 10, 10, runs, 11]],
  [67, [3, 4, 5, 6, 6, boil, boil, boil, column, column, collapse, 8, 9, 10, 11, veil]],
]
// The great blocks that break off the berg, by the moment they strike the sea.
// `along` counts from the middle of the berg towards the camera, `out` from the
// foot of its flank. src/spray.ts drops a block on every one of these places.
export const calved = Array.from({ length: 11 }, (_, k) => ({
  strikes: 13.82 + k * 0.43 + 0.1 * Math.sin(k * 4.1),
  along: 5 + 9 * ((k * 0.618) % 1),
  out: -1.2 + 2.4 * ((k * 0.381) % 1),
  size: 0.72 + 0.28 * Math.sin(k * 2.7 + 1) ** 2,
}))
export function toWorld([y, trim, list, x]: number[], along: number, height: number) {
  const a = (trim * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a)
  void list
  return { x: -18 + x + c * (along + 18) - s * height, y: y + s * (along + 18) + c * height }
}
const deck = (x: number) => (Math.abs(x) > 76 ? 12.2 + 1.65 * Math.pow(Math.abs(x) / 134.53, 4) : 18.44)
// Where the sinking end of a half meets the surface, at the height of its
// uppermost deck and of its keel. Both follow from the pose of that moment.
export function waterline(pose: number[], end: number, other: number) {
  const cut = (height: (x: number) => number) => {
    const step = (other - end) / 260
    for (let i = 0; i <= 260; i++) {
      const p = toWorld(pose, end + i * step, height(end + i * step))
      if (p.y > 0) return { along: end + i * step, x: p.x, awash: i > 0 }
    }
    return undefined
  }
  return { top: cut(deck), keel: cut(() => -9.8) }
}

export const blows: [
  start: number,
  x: number,
  side: number,
  speed: number,
  aft: boolean,
  strength: number,
][] = [
  [50.4, 50, -1, 17, false, 1.5],
  [52.75, 23, 1, 27, false, 1.6],
  [56.88, -12.6, -1, 19, false, 1.7],
  [59.85, -48.1, 1, 13, true, 0.9],
]
export const bursts = [
  [boil, 72.75, -50, -16, 4.5, 7.5, 1],
  [column, 73.2, -41, -14, 6, 10.5, 1.4],
  [collapse, 73.7, -47.5, -17, 3.6, 8.5, 1.2],
  [8, 74.1, -35, -13, 3, 6.5, 1],
  [9, 74.5, -53, -13.5, 3.4, 5.5, 0.9],
  [10, 75, -43, -15.5, 4.2, 6, 0.9],
  [11, 75.6, -38, -16.5, 2.6, 4, 0.7],
]
// The camera changes sides at a cut. `now` says which side the picture shows.
export function sources(t: number, now = t): (Source | undefined)[] {
  const list: (Source | undefined)[] = Array(slots).fill(undefined)
  const frame = filmFrame(t)
  if (t < 21) {
    if (t > 12.4 && t < 20) {
      const blow = Math.exp(-Math.max(0, t - 13.3) * 0.7) * fadeAt(12.9, 13.3, t)
      list[ice] = {
        from: [frame.ice - 8, frame.iceZ - 0.4],
        to: [frame.ice + 6, frame.iceZ + 0.6],
        width: 1.5,
        speed: 8 + 5 * blow,
        strength: fadeAt(12.4, 13, t) * (1 - fadeAt(18.6, 19.8, t)) * (0.1 + 0.42 * blow),
        start: 12.4,
        lasts: 99,
        life: 2.1,
      }
      // Ice ground to powder hangs between the berg and the plates.
      list[dust] = {
        from: [frame.ice - 6, frame.iceZ + 0.2],
        to: [frame.ice + 5, frame.iceZ + 1],
        width: 0.9,
        speed: 3.4 + 2.5 * blow,
        strength: fadeAt(13.1, 13.3, t) * (1 - fadeAt(18.6, 19.8, t)) * (0.02 + 0.06 * blow),
        start: 13.1,
        lasts: 99,
        life: 1.8,
        height: 9,
      }
    }
    // Each great lump that drops into the sea throws up a splash of its own.
    for (const [k, { strikes: start, along, out, size: force }] of calved.entries()) {
      const life = 1.7
      if (t < start || t > start + life || t > 20) continue
      const x = frame.ice + along,
        z = frame.iceZ + out
      list[k % 6] = {
        from: [x - 0.7, z - 0.3],
        to: [x + 0.7, z + 0.3],
        width: 0.6,
        speed: 13 * force,
        strength: 2.4 * force,
        start,
        lasts: 0.25,
        life,
      }
    }
    return list
  }
  const before = filmFrame(t - 0.4)
  for (const aft of [false, true]) {
    if (t < (aft ? 56.4 : 37) || t > (aft ? 74 : 61.5)) continue
    const pose = aft ? frame.stern : frame.bow,
      old = aft ? before.stern : before.bow,
      base = aft ? 3 : 0
    const { top, keel } = aft ? waterline(pose, -18, -134) : waterline(pose, 134, -18)
    if (!top?.awash) continue
    // The faster the deck goes under, the harder the water bursts over it.
    const pace = Math.min(3.4, Math.max(0, (old[0] - pose[0]) / 0.4 + Math.abs(old[1] - pose[1]) * 0.25))
    const w = Math.abs(top.along) > 76 ? beam(top.along) : 13.8
    const strength = aft ? fadeAt(56.4, 56.9, t) : fadeAt(37, 40, t)
    // A list also carries the deep hull sideways at the surface.
    const off = -pose[0] * Math.sin((pose[2] * Math.PI) / 180)
    const steady = { start: 0, lasts: 99 }
    // The stern stands on end and the sea heaps up round it in a broken collar.
    const collar = aft ? fadeAt(60.8, 62.6, t) * (1 - fadeAt(72, 73.6, t)) : 0
    list[base] = {
      from: [top.x, off - w],
      to: [top.x, off + w],
      width: 1.6,
      speed: 2.6 + 1.7 * pace + 2.6 * collar,
      strength: strength * (0.5 + 0.18 * pace) * (1 + collar),
      life: 1.9,
      ...steady,
    }
    if (aft && keel?.awash && t > 61.4) {
      const breadth = 9 + 3 * Math.min(1, pace)
      list[6] = {
        from: [keel.x, off - breadth],
        to: [keel.x, off + breadth],
        width: 1.8 + collar,
        speed: 2.2 + 1.5 * pace + 3 * collar,
        strength: strength * (0.45 + 0.2 * pace) * (1 + collar),
        life: 1.9,
        ...steady,
      }
    }
    const end = keel ? keel.x : top.x + (aft ? 1 : -1) * 26
    if (collar > 0 && t < 67)
      list[runs] = {
        from: [top.x + 1, off + w + 0.15],
        to: [end - 1, off + w * 0.95 + 0.15],
        width: 0.12,
        speed: 0.7,
        strength: 0.9 * collar,
        life: 1.15,
        height: 6.5,
        drain: true,
        ...steady,
      }
    if (aft && now >= 61) {
      // Follow the true outline of the hull in the surface, from deck to keel.
      const a = (pose[1] * Math.PI) / 180
      const reach = (h: number) =>
        Math.max(-133, Math.min(-18, -18 - (pose[0] + Math.cos(a) * h) / Math.sin(a)))
      // Aft of the screws the bottom rises to the counter. There is no hull below it.
      const low = -9.8 + 14.3 * fadeAt(-114, -132, reach(-3))
      const [p0, p1, p2, p3] = [0, 0.375, 0.75, 1].map((share) => {
        const h = 11.5 + (low - 11.5) * share
        const along = reach(h)
        return { x: toWorld(pose, along, h).x, z: shellAt(along, h) + 0.2 }
      })
      const near = 1
      const edge = (slot: number, p: typeof p0, q: typeof p0, side: number, force: number) => {
        list[slot] = {
          from: [p.x, off + side * p.z],
          to: [q.x, off + side * q.z],
          width: 0.6 + 1.1 * collar,
          speed: 1.6 + 1.1 * pace + 2.6 * collar * force,
          strength: strength * (0.42 + 0.2 * pace) * (0.8 + 2.1 * collar) * force,
          life: 1.5,
          ...steady,
        }
      }
      edge(near < 0 ? 4 : 5, p0, p1, near, 0.8)
      edge(8, p1, p2, near, 1.25)
      edge(10, p2, p3, near, 0.95)
      edge(near < 0 ? 5 : 4, p0, p3, -near, 0.8)
      edge(6, { x: p3.x, z: -p3.z }, p3, 1, 0.7)
      if (list[runs])
        list[runs] = {
          ...list[runs],
          from: [p0.x, off - p0.z],
          to: [p2.x, off - p2.z],
          height: 3.4,
          strength: 0.6 * collar,
        }
      continue
    }
    for (const side of [-1, 1])
      list[base + (side < 0 ? 1 : 2)] = {
        from: [top.x, off + side * (w + 0.3)],
        to: [end, off + side * (w * 0.93 + 0.3)],
        width: 0.7 + 1.1 * collar,
        speed: 1.4 + 1.15 * pace + 4 * collar,
        strength: strength * (0.24 + 0.2 * pace) * (1 + 1.6 * collar),
        life: 1.7,
        ...steady,
      }
  }
  for (const [i, [start, x, side, speed, aft, strength]] of blows.entries()) {
    if (t < start || t > start + 4.4 || (now >= 61 && i === 2)) continue
    const at = filmFrame(start)
    const p = toWorld(aft ? at.stern : at.bow, x, 18.44)
    const near = i === 2
    list[8 + i] = {
      from: [p.x - 1, side * (near ? 6 : 11)],
      to: [p.x + 1, side * (near ? 23 : i === 0 ? 29 : 27)],
      width: near ? 3.6 : i === 0 ? 5.2 : 3.4,
      speed,
      strength,
      start,
      lasts: near ? 0.3 : 0.45,
      life: near ? 2.3 : 3.8,
      // It falls on the far side: only what goes straight up shows over the roofs.
      upright: i === 1,
    }
  }
  // The sea pours in over the lip of its mouth.
  if (t > 57.5 && t < 59.6) {
    const { x } = toWorld(frame.bow, -6, 18.44)
    list[8] = {
      from: [x - 3, -26],
      to: [x + 3, -26],
      width: 1.2,
      speed: 3.4,
      strength: fadeAt(57.5, 57.9, t) * (1 - fadeAt(58.9, 59.5, t)),
      start: 0,
      lasts: 99,
      life: 0.9,
    }
  }
  // The third funnel lies awash, fills through its mouth and is drawn under.
  if (t > 58.7 && t < 61)
    list[9] = {
      from: [-12, -20],
      to: [-7, -9],
      width: 3,
      speed: 5,
      strength: 1.5,
      start: 58.7,
      lasts: 1,
      life: 1.4,
    }
  // The after part drops back on to the sea.
  if (t > 56.3 && t < 60.4)
    list[drop] = {
      from: [-21, -15],
      to: [-21, 15],
      width: 5,
      speed: 12,
      strength: 1,
      start: 56.3,
      lasts: 0.8,
      life: 3.2,
    }
  // The last deck of the forward part goes under, and the sea falls in after it.
  if (t > 59.7 && t < 63.4)
    list[closing] = {
      from: [-15, -12],
      to: [-4, 12],
      width: 5,
      speed: 7,
      strength: 0.8,
      start: 59.7,
      lasts: 0.9,
      life: 2.6,
    }
  // The stern has gone. What air is left in it comes up in bursts, here and
  // there over its whole length, each weaker than the one before.
  if (t > 67)
    for (const [slot, start, x, z, wide, speed, strength] of bursts) {
      if (t < start || t > start + 2.1) continue
      list[slot] = {
        from: [x - wide, z - 0.8],
        to: [x + wide, z + 0.8],
        width: wide * 0.6,
        speed,
        strength,
        start,
        lasts: 0.8,
        life: 2,
        upright: true,
      }
    }
  if (t > 72)
    list[veil] = {
      from: [-60, -17],
      to: [-30, -12],
      width: 7,
      speed: 2.6,
      strength: 0.6 * fadeAt(72, 73.4, t) * (1 - 0.6 * fadeAt(75, 76.5, t)),
      start: 72,
      lasts: 99,
      life: 2.6,
      height: 0.4,
    }
  return list
}

export function whitewater(scene: T.Scene) {
  const count = onPhone() ? 8000 : 26000,
    rand = rng(1912)
  const seed = new Float32Array(count * 4),
    kick = new Float32Array(count * 4)
  for (let i = 0; i < seed.length; i++) {
    seed[i] = rand()
    kick[i] = rand()
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4))
  g.setAttribute('kick', new T.InstancedBufferAttribute(kick, 4))
  g.instanceCount = count
  const vectors = (n: number) => Array.from({ length: n }, () => new T.Vector4())
  const u = {
    clock: { value: 0 },
    line: { value: vectors(slots * past) },
    shape: { value: vectors(slots * past) },
    span: { value: vectors(slots) },
    tint: { value: new T.Vector3(1, 1, 1) },
    lane: { value: Array<number>(lanes).fill(-1) },
  }
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `
attribute vec4 seed,kick;
uniform float clock;
uniform vec4 line[${slots * past}],shape[${slots * past}],span[${slots}];
uniform float lane[${lanes}];
varying vec2 disc;
varying vec3 look;
varying float kind,above,shade;
float hash(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){
  gl_Position=vec4(0.,0.,-2.,1.);
  disc=position.xy; look=vec3(0.); kind=0.; above=1.; shade=1.;
  int slot=int(lane[gl_InstanceID%${lanes}]);
  if(slot<0) return;
  vec4 w=span[slot];
  if(w.z<=0.) return;
  float start=w.x,lasts=w.y,life=w.z;
  float turn=0., birth;
  if(lasts<life) birth=start+seed.w*seed.w*lasts;
  else { turn=floor((clock-start)/life-seed.w); birth=start+(turn+seed.w)*life; if(turn<0.||birth>start+lasts) return; }
  float t=clock-birth;
  if(t<0.||t>life) return;
  float back=lasts<life ? 0. : min(t/${gap},${past - 1}.);
  int now=min(int(back),${past - 2});
  vec4 l=mix(line[slot*${past}+now],line[slot*${past}+now+1],back-float(now));
  vec4 s=mix(shape[slot*${past}+now],shape[slot*${past}+now+1],back-float(now));
  if(s.z<.002) return;
  // Three sizes of water: drops, torn clumps and mist.
  bool blow=lasts<life, up=w.w>.5&&w.w<1.5;
  kind=kick.w<(blow ? .84 : .74) ? 0. : kick.w<(blow ? .982 : .95) ? 1. : 2.;
  // Powdered ice has no clumps, water running off a wall is nothing but drops.
  if(s.w>.01) kind=kick.w<.6 ? 0. : 2.;
  if(w.w>1.5) kind=0.;
  // Whole groups leave together, which draws a splash out into fingers.
  float group=floor(seed.x*46.)+float(slot)*61.+turn*17.;
  float along=hash(group), gust=hash(group+.37), aim=hash(group+.71)*2.-1., rush=hash(group+.13)*2.-1.;
  float edge=lasts<life ? 1.-.55*abs(along*2.-1.) : 1.;
  vec2 way=l.zw-l.xy, side=length(way)>.01 ? normalize(vec2(-way.y,way.x)) : vec2(0.,1.);
  vec2 foot=l.xy+way*clamp(along+(kick.x-.5)*.09,0.,1.)+side*((seed.y*2.-1.)*s.x);
  // The hem of a moving hull is ragged, not a ruled line.
  if(lasts>=life&&w.w<.5&&s.w<.01) foot+=side*(hash(group+.23)-.35)*s.x*2.6;
  float lift=s.y*edge*(.35+.65*gust*gust)*(.34+.66*pow(seed.z,.8));
  // The middle of a column goes highest and hardly spreads.
  float centre=1.-clamp(length(vec2((along*2.-1.),(seed.y*2.-1.)*.8)),0.,1.);
  if(up) lift=s.y*(.22+.78*centre)*(.45+.55*gust)*(.3+.7*pow(seed.z,.6));
  // Along a moving edge the sea breaks here and lies quiet there.
  float calm=hash(group+.91);
  if(!blow&&s.w<.01) lift*=(.35+1.5*calm*calm)*(kind>.5&&kind<1.5 ? .85 : 1.25);
  vec3 v=vec3(0.,lift,0.);
  // A body that strikes the water throws a curtain out to either side.
  if(blow&&w.w<.5) aim=sign(aim)*(.45+.75*abs(aim));
  if(up) {aim*=.7; rush*=.8;}
  v.xz=side*(aim*.42+(kick.y-.5)*.2)*s.y*edge+normalize(way+vec2(1e-4))*(rush*.2+(kick.z-.5)*.16)*s.y;
  float drag=kind>1.5 ? 1.7 : kind>.5 ? .55 : .3;
  if(kind>1.5) v*=.72;
  float run=(1.-exp(-drag*t))/drag;
  float fall=kind>1.5 ? .5 : 4.9;
  vec3 p=vec3(foot.x,.05+s.w*(.3+kick.y),foot.y)+v*run-vec3(0.,fall*t*t,0.);
  vec3 vel=v*exp(-drag*t)-vec3(0.,2.*fall*t,0.);
  float age=t/life, size=clamp(s.y/12.,.3,1.2);
  // The wind of a calm night barely moves the mist.
  if(kind>1.5) p+=vec3(.5,0.,.3)*t;
  float radius=kind<.5 ? (.016+.036*seed.y*seed.y)*(w.w>1.5 ? 1.5 : blow ? 1.2 : 1.) : kind<1.5 ? (.12+.42*seed.y*seed.y)*size*(1.+1.7*min(t,1.4))*(blow ? .8 : .5) : size*(1.+3.6*sqrt(age)+1.2*seed.y);
  vec4 mv=viewMatrix*vec4(p,1.);
  // A shutter open for 1/40 s draws fast drops as short strokes.
  vec2 dir=(viewMatrix*vec4(vel,0.)).xy;
  float stretch=kind<.5 ? length(dir)*(w.w>1.5 ? .03 : blow ? .022 : .009) : kind<1.5 ? min(radius*(blow ? 2.4 : 1.4),length(dir)*(blow ? .11 : .05)) : 0.;
  float a=hash(seed.x*91.+seed.y)*6.28;
  vec2 axis=kind>1.5 ? vec2(cos(a),sin(a)) : length(dir)>.01 ? normalize(dir) : vec2(0.,1.);
  // Never thinner than about a pixel. Fade instead, which avoids sparkle.
  float pixel=-mv.z*.00121/projectionMatrix[1][1];
  float shown=max(radius,pixel);
  float cover=min(1.,radius*radius/(shown*shown)*1.5);
  mv.xy+=axis*disc.y*(shown+stretch)+vec2(axis.y,-axis.x)*disc.x*shown;
  mv.z+=radius*.6;
  // Height of this corner over the sea, in sprite radii.
  if(kind>.5) above=(dot(viewMatrix[1].xyz,mv.xyz-viewMatrix[3].xyz))/shown;
  float wet=p.y>-.05||kind>1.5 ? 1. : 0.;
  float alpha=kind<.5 ? .34*cover*wet*(1.-smoothstep(.75,1.,age))
    : kind<1.5 ? (blow ? .36 : .3)*wet*smoothstep(0.,.06,t)*(1.-smoothstep(blow ? .3 : .45,blow ? .88 : 1.,age))
    : (blow ? .06 : .075)*smoothstep(0.,.25,t)*pow(1.-age,1.5);
  // A sprite that fills the lens is a grey curtain, not water.
  if(kind>.5) alpha*=smoothstep(6.,34.,-mv.z);
  alpha*=kind>1.5 ? min(s.z,.7)*(up ? .8 : 1.) : s.z;
  // Dense water shades itself: dark at the root and between the fingers,
  // bright where a finger stands clear of the rest.
  shade=mix(.52,1.22,hash(group+.53))*mix(.7,1.12,smoothstep(0.,s.y*.22,p.y));
  if(!blow&&s.w<.01) alpha*=mix(.5,1.6,calm*calm);
  if(alpha<.002) return;
  gl_Position=projectionMatrix*mv;
  // Thin water at the top of a splash lets the sky through and looks darker.
  look=vec3(alpha,seed.z*37.+seed.x*11.,age);
}`,
      fragmentShader: `
varying vec2 disc;
varying vec3 look;
varying float kind,above,shade;
uniform vec3 tint;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  float r=dot(disc,disc);
  if(r>1.) discard;
  float a=1.-smoothstep(.3,1.,r);
  vec3 tone=vec3(.27,.32,.36);
  if(kind>.5){
    vec2 q=disc*(kind>1.5 ? 1.5 : 3.1)+look.y;
    float n=noise(q)*.55+noise(q*2.3+4.)*.3+noise(q*5.1)*.15;
    // Erode from the rim and with age, so no sprite shows as a disc.
    float gone=kind>1.5 ? .18+.3*look.z : .2+.42*look.z;
    a=smoothstep(gone,gone+(kind>1.5 ? .55 : .5),n+.5*(1.-r)-.2)*(1.-smoothstep(.3,1.,r));
    tone=mix(vec3(.085,.115,.145),vec3(.27,.315,.35),clamp(.5+.16*disc.y+.75*(n-.45),0.,1.));
    if(kind>1.5) tone*=.72;
  }
  // Sprites dissolve into the surface instead of being cut off by it.
  if(kind>.5) a*=smoothstep(.05,.75,above);
  if(kind<1.5) tone*=shade;
  a*=look.x;
  if(a<.002) discard;
  gl_FragColor=vec4(tone*tint,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    }),
  )
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 3
  scene.add(mesh)
  return (t: number, film: boolean) => {
    mesh.visible = false
    if (!film) return
    u.clock.value = t
    // Ground ice is blue-white next to the buff of the lamps.
    if (t < 21) u.tint.value.set(0.86, 1.04, 1.24)
    else u.tint.value.set(1, 1, 1)
    const deal = deals.findLast((d) => d[0] <= t)![1]
    for (let i = 0; i < lanes; i++) u.lane.value[i] = deal[i] ?? -1
    const history = Array.from({ length: past }, (_, k) => sources(t - k * gap, t))
    for (let i = 0; i < slots; i++) {
      const known = history.find((h) => h[i])?.[i]
      u.span.value[i].set(
        known?.start ?? 0,
        known?.lasts ?? 0,
        known?.life ?? 0,
        known?.upright ? 1 : known?.drain ? 2 : 0,
      )
      if (!known || !deal.includes(i)) continue
      mesh.visible = true
      const blow = known.lasts < known.life
      let near = known
      for (const [k, h] of history.entries()) {
        const s = blow ? known : h[i]
        near = s ?? near
        u.line.value[i * past + k].set(...near.from, ...near.to)
        u.shape.value[i * past + k].set(near.width, near.speed, s?.strength ?? 0, near.height ?? 0)
      }
    }
  }
}
