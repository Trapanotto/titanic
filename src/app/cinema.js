// The night of 14 April as a film (app/sinking.js): a director that cuts between camera set-ups and moves the camera
// along each shot, and the wreckage – the torn edges of the hull where it broke, flying plates and timber, sparks,
// spray where things hit the sea, ice breaking off the berg along the starboard side.
//
// Frames: the ship is static in its own coordinates and the outside world is drawn through the inverse of its
// transform TA (see sinking.js). The director thinks in the world (a camera on the sea keeps the horizon level, one on
// deck tilts with the ship) and converts every shot into ship coordinates. Debris and spray live in the outside group
// (world coordinates); the torn edges belong to the two halves of the ship and are drawn after them (renderScene).
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { DECK_Y, SHIP, FUNNELS, hullHalfWidth } from '../core/constants.js';
import { TIER } from '../core/tier.js';

const WL = SHIP.waterline;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const ease = (t) => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const _q2 = new THREE.Quaternion(), _Zax = new THREE.Vector3(0, 0, 1);
const _c3 = new THREE.Color();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _v = new THREE.Vector3();

// ------------------------------------------------------------------ the shots
// t: start in real seconds (approach and collision), m: start in minutes after 23:40; dur in the same unit.
// cam / look: world points (c.S = a point of the ship, moving with it; c.W = a fixed point in the sea).
// up 'ship': the camera stands on deck and tilts with her; otherwise the horizon stays level.
const SHOTS = [
  // ---- Act I: calm night & looming iceberg (0..8.5s)
  // a long lens from far astern: ship and berg pressed together, she runs on straight at it, lights blazing
  { name: 'Kurs auf den Berg', t: 0, dur: 3.0, fov: (k) => 22 - 3 * ease(k), sway: 0.01,
    cam: (c, k) => c.W(-210 + 20 * k, 55 - 6 * k, -70),
    look: (c, k) => c.W(170 - 5 * k, 14, 15) },
  // low on the forecastle: the berg towering up ahead, coming on
  { name: 'Eisberg voraus', t: 3.0, dur: 3.0, fov: (k) => 58 - 8 * ease(k), up: 'ship', sway: 0.01, cap: '«Eisberg genau voraus!»',
    cam: (c, k) => c.S(117 + 3 * k, 25, -3),
    look: (c) => c.berg(18) },
  // low beside her port bow, the name on the plating: the berg towering up over the stem, seconds before
  { name: 'Hart Steuerbord', t: 6.0, dur: 2.5, fov: (k) => 40 - 6 * ease(k), sway: 0.03, shake: 0.03,
    cam: (c, k) => c.S(126 + 6 * k, WL + 2.2, -26 + 4 * k),
    look: (c, k) => c.S(138, 30 - 4 * k, 12) },
  // ---- Act II: collision & damage (8.5..20.0s)
  // raised, ahead to starboard: the bow coming on, the berg grinding down her flank (the berg reaches up to the hull
  // ahead of the contact too: lower than its top there is no free view of the side ahead of it)
  { name: 'Die Flanke', t: 8.5, dur: 1.8, fov: 34, sway: 0.03, shake: 0.05,
    cam: (c, k) => { const x0 = c.at('flk', () => c.s.touch?.x ?? 110); return c.W(x0 + 28 - 14 * k, WL + 85 - 10 * k, 4); },
    look: (c) => c.touch() },
  // ship-fixed, low on the side AFT of the contact, where the ice has not come yet: the berg scraping down the
  // plating towards the lens, the plates bursting open as it comes, sparks flying past
  { name: 'Gegen die Wand', t: 10.3, dur: 2.1, fov: 50, up: 'ship', sway: 0.02, shake: 0.08, roll: 0.05,
    cam: (c, k) => { const x0 = c.at('gdw', () => c.s.touch?.x ?? 90) - 48 - 12 * k; /* (backing away as the berg comes on: it never reaches the lens) */ return c.S(x0, WL + 5, hullHalfWidth(x0, WL) + 9); },
    look: (c) => c.touch() },
  { name: 'Eis auf Deck', t: 12.4, dur: 3.6, fov: (k) => 66 - 10 * ease(k), up: 'ship', sway: 0.02, shake: 0.03,
    cam: (c, k) => c.S(98 - 3 * k, DECK_Y.C + 3.5, 1 + k),
    look: (c, k) => c.S(84, DECK_Y.C + 3 - 1.5 * k, 9) },
  { name: 'Die Wunde', t: 16.0, dur: 4.0, fov: 54, up: 'ship', sway: 0.025, fill: 5000, fillCol: 0x9ab8dc, fillUp: 6,
    cam: (c, k) => { const x = 116 - 18 * k, z = hullHalfWidth(100, WL) + 7; return c.S(x, Math.max(WL + 4.5, c.s.seaLocalY(x, z) + 3.5), z); },
    look: (c, k) => c.S(102 - 14 * k, WL + 4.5, hullHalfWidth(100, WL)) },
  // ---- Act III: flooding & funnel collapse (20.0..32.0s)
  { name: 'Der Bug sinkt', t: 20.0, dur: 4.0, fov: (k) => 34 - 4 * ease(k), sway: 0.06, fill: 32000, fillCol: 0x8fa6c4, fillUp: 20,
    cam: (c, k) => c.at('bug', () => c.S(185, 0, 48).setY(WL + 7)).clone().add(_v.set(-8 * k, -4 * ease(k), 4 * k)),
    look: (c) => c.S(105, WL + 14, 0) },
  { name: 'See an Deck', t: 24.0, dur: 3.8, fov: 40, sway: 0.04, shake: 0.02, fill: 14000, fillCol: 0x8fa6c4, fillUp: 12,
    cam: (c, k) => c.S(94 - 4 * k, 45, 52), // (raised, abeam to starboard: the sea climbing the forecastle to the bridge front)
    look: (c, k) => c.S(86 - 4 * k, 31, 0) },
  { name: 'Schornstein stürzt', t: 27.8, dur: 4.2, fov: (k) => 40 + 8 * ease(clamp01((k * 4.2 - 1.8) / 1.0)), up: 'ship', sway: 0.03, shake: 0.03, fill: 5000, fillCol: 0x8fa6c4, fillUp: 18,
    cam: (c, k) => c.S(10 + 3 * k, 34, 26),
    look: (c, k) => { const e = ease(clamp01((k * 4.2 - 0.6) / 2.0)); return c.S(56, 40 - 10 * e, 4 + 12 * e); } },
  // ---- Act IV: breakup & final plunge (32.0..48.0s)
  // the V opening above the water: framed tight on the cut, pushing in slowly as it gapes
  { name: 'Der Bruch', t: 32.0, dur: 4.2, fov: (k) => 36 - 5 * ease(k), sway: 0.05, fixed: true, shake: 0.07, expo: 0.85, fill: 9000, fillCol: 0x8fa6c4, fillUp: 22,
    cam: (c, k) => c.at('brk', () => c.S(10, 0, 0).setY(15).add(_v.set(0, 0, 58))).clone().add(_v.set(-2 * k, 0, -4 * k)),
    look: (c, k) => c.at('brkL', () => c.S(2, 0, 0).setY(17)).clone().add(_v.set(0, -1.5 * k, 0)) },
  { name: 'Das Heck steigt', t: 36.2, dur: 3.8, fov: 44, sway: 0.06, shake: 0.02, fill: 30000, fillCol: 0xa8b4c8, fillUp: 110, cold: true,
    cam: (c, k) => c.W(-55 + 4 * k, WL + 1.8, 72),
    look: (c) => c.S(-85, 22, 0) },
  { name: 'Senkrecht ins Meer', t: 40.0, dur: 5.8, fov: (k) => 46 - 18 * ease(k), sway: 0.06, fill: 26000, fillCol: 0xa8b4c8, fillUp: 150, cold: true,
    cam: (c, k) => c.W(c.s.P0.x - 30 + 16 * ease(k), WL + 1.2, 44 - 12 * ease(k)),
    look: (c) => { const p = c.sternMid(); p.y = Math.max(p.y, WL + 6); return p; } }, // (the lens does not follow the stern all the way down: no tilt of the horizon)
  { name: 'Stille', t: 45.8, dur: 3.0, fov: 36, sway: 0.10, cold: true,
    cam: (c, k) => c.W(22 - 4 * k, WL + 2.2 + 12 * ease(k), 30 + 10 * k),
    look: (c) => c.W(c.s.P0.x - 50, WL + 1, -35) },
];

export class Director {
  constructor(sink) {
    this.s = sink;
    this.shots = SHOTS; // (for tests: the contact sheets)
    this.i = -1;
    this.memo = {};
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3();
    const s = sink, d = this;
    let c0 = null;
    // helpers for the shots
    this.c = c0 = {
      s,
      get B() { return s.berg; },
      W: (x, y, z) => new THREE.Vector3(x, y, z),
      S: (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(s.broken && x < 1 ? s.TB : s.TA),
      berg: (dy) => new THREE.Vector3(s.berg.x, WL + dy, s.berg.z),
      orbit: (a, r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
      boat: (h, j = 0) => {
        const S = s.away[Math.min(j, s.away.length - 1)];
        if (!S) return new THREE.Vector3(60, WL + h, 165);
        S.L.boat.updateWorldMatrix(true, false);
        return new THREE.Vector3(-1.2, 0.4 + h, 0).applyMatrix4(S.L.boat.matrix); // (a rowing boat hangs in the world group)
      },
      at: (key, fn) => (d.memo[key] ||= fn()),
      // the part of the stern still out of the water: halfway between the sea and her tip (the camera follows her down)
      sternMid: () => { const t = c0.S(-133, 15, 0); return new THREE.Vector3(t.x * 0.7, Math.max(WL + 4, (WL + t.y) / 2), t.z * 0.7); },
      touch: () => { const T0 = s.touch || { x: 90, y: WL + 2 }; const x = Math.max(-120, Math.min(120, T0.x)); return c0.S(x, T0.y, hullHalfWidth(x, T0.y)); },
      inBoat: (no, x, y, z) => {
        const S = s.away.find((q) => q.no === no) || [...(s.interact.boats.live.values())].find((q) => q.no === no);
        if (!S) return new THREE.Vector3(33, WL + 2, 20);
        S.L.boat.updateWorldMatrix(true, false);
        return new THREE.Vector3(x, y, z).applyMatrix4(S.L.boat.matrixWorld).applyMatrix4(s.TA); // (scene = ship frame -> world)
      },
      boatIn: (h, j = 0) => {
        const S = s.away[Math.min(j, s.away.length - 1)];
        if (!S) return new THREE.Vector3(60, WL + h, 165);
        S.L.boat.updateWorldMatrix(true, false);
        return new THREE.Vector3(-3.2, 0.4 + h, 0.3).applyMatrix4(S.L.boat.matrix); // (low in the stern, heads in front)
      },
      cx: () => s.contactX ?? 140,                                     // where the spur grinds along the hull now
      hu: (x) => hullHalfWidth(Math.max(-130, Math.min(128, x)), WL - 6), // hull half-width 6 m below the water
      sea: () => (d.memo.sea ||= (() => { const v = new THREE.Vector3(); s.crowd?.seaCentre(v); v.y = WL; return v; })()),
      backBoat: () => (s.back ? s.back.S.L.boat.position : d.c.sea()),
      carp: () => s.carpathia.position,
    };
  }

  /** the shot for this moment */
  _pick() {
    const s = this.s;
    let i = 0;
    for (let j = 0; j < SHOTS.length; j++) { const h = SHOTS[j]; if (h.need && !s[h.need]) continue; if (h.t !== undefined ? s.t >= h.t : s.m >= h.m) i = j; }
    return i;
  }

  /** set the camera (ship coordinates) for this frame; returns true on a cut */
  apply(cam, dt) {
    const s = this.s, i = this._pick(), h = SHOTS[i], cut = i !== this.i;
    if (cut) { this.i = i; this.shotT = 0; if (h.cap) s.caption?.(h.cap); if (h.morse) s.sound.morse?.('CQD CQD MGY'); }
    this.shotT += dt;
    const k = h.t !== undefined ? (s.t - h.t) / h.dur : (s.m - h.m) / h.dur;
    const kk = clamp01(k), pos = h.cam(this.c, kk), look = h.look(this.c, kk);
    // a hand-held camera in the rough moments: a quick, small unrest
    if (h.shake) { const T2 = s.t, a2 = h.shake; pos.x += (Math.sin(T2 * 7.3) + Math.sin(T2 * 11.9)) * a2 * 0.5; pos.y += (Math.sin(T2 * 8.7 + 1) + Math.sin(T2 * 13.1)) * a2 * 0.5; look.y += Math.sin(T2 * 6.1 + 2) * a2 * 0.6; look.x += Math.sin(T2 * 5.3) * a2 * 0.6; }
    // a hand on the camera: slow drift, never a jitter
    const T = s.t, a = h.sway ?? 0.05;
    pos.x += Math.sin(T * 0.37 + i) * a; pos.y += Math.sin(T * 0.53 + 2 * i) * a * 0.6; pos.z += Math.sin(T * 0.29 + 3 * i) * a;
    look.x += Math.sin(T * 0.21 + i) * a * 2; look.y += Math.sin(T * 0.31) * a;
    const up = h.up === 'ship' ? _s.set(0, 1, 0).transformDirection(s.TA) : _s.set(0, 1, 0);
    _m.lookAt(pos, look, up);
    _q.setFromRotationMatrix(_m);
    if (h.roll) _q.multiply(_q2.setFromAxisAngle(_Zax, h.roll * (0.7 + 0.3 * Math.sin(s.t * 0.4)))); // (a tilted horizon)
    cam.position.copy(pos).applyMatrix4(s.TAi);
    cam.quaternion.copy(s.qAi).multiply(_q);
    // lens: the shot's field of view is meant for a 16:9 picture; narrower screens (phones upright) see as wide
    const f0 = typeof h.fov === 'function' ? h.fov(kk) : h.fov;
    const asp = Math.max(0.3, cam.aspect || 1.78), fh = 2 * Math.atan(Math.tan((f0 * Math.PI) / 360) * 1.78);
    const fov = asp >= 1.78 ? f0 : Math.min(100, (2 * Math.atan(Math.tan(fh / 2) / asp) * 180) / Math.PI);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    // near plane: as close as anything gets in this shot
    const dist = pos.distanceTo(look);
    s.world.cineNear = h.near ?? (h.up === 'ship' ? 0.3 : Math.min(4, Math.max(0.5, dist * 0.012)));
    this.pos.copy(pos); this.look.copy(look);
    this.under = !!h.under;
    this.shot = h;
    return cut;
  }
}

// ------------------------------------------------------------------ wreckage

let _dot = null;
/** a soft round dot for every particle (square points look like pixels) */
function dot() {
  if (_dot) return _dot;
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2), a = Math.max(0, 1 - r) ** 1.6;
    const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(a * 255);
  }
  _dot = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  _dot.needsUpdate = true; _dot.magFilter = _dot.minFilter = THREE.LinearFilter;
  return _dot;
}

let _soft = null;
function soft() {
  if (_soft) return _soft;
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2), a = Math.exp(-r * r * 4.5) * Math.max(0, 1 - r * r);
    const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(a * 255);
  }
  _soft = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  _soft.needsUpdate = true; _soft.magFilter = _soft.minFilter = THREE.LinearFilter;
  return _soft;
}

/** a pool of points: spray (white) or sparks (glowing) */
class Particles {
  constructor(n, { color, size, additive, gravity, drag, life, rise = false, opacity, floor = WL - 0.3, smooth = false }) {
    this.floor = floor;
    this.n = n; this.g = gravity; this.drag = drag; this.life = life; this.rise = rise;
    this.p = new Float32Array(n * 3).fill(-1e4); this.v = new Float32Array(n * 3); this.t = new Float32Array(n);
    this.next = 0;
    const geo = new THREE.BufferGeometry();
    this.attr = new THREE.BufferAttribute(this.p, 3);
    this.attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.attr);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.mat = new THREE.PointsMaterial({ color, size, map: smooth ? soft() : dot(), alphaTest: 0.01, sizeAttenuation: true, transparent: true, opacity: opacity ?? (additive ? 1 : 0.8), depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !additive });
    this.mesh = new THREE.Points(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.alive = 0;
  }

  /** count particles at p (world), speed, upward bias, horizontal direction (optional) */
  emit(p, count, speed, up = 1, dir = null, spread = 1) {
    for (let k = 0; k < count; k++) {
      const i = this.next; this.next = (this.next + 1) % this.n;
      const a = Math.random() * Math.PI * 2, u = Math.random();
      let vx = Math.cos(a) * spread, vz = Math.sin(a) * spread, vy = up * (0.4 + u);
      if (dir) { vx += dir.x; vz += dir.z; vy += dir.y; }
      const sp = speed * (0.3 + Math.random() * 0.9);
      const jit = this.rise ? 0.6 : 1.5;
      this.p[i * 3] = p.x + (Math.random() - 0.5) * jit; this.p[i * 3 + 1] = p.y + (Math.random() - 0.5) * jit; this.p[i * 3 + 2] = p.z + (Math.random() - 0.5) * jit;
      this.v[i * 3] = vx * sp; this.v[i * 3 + 1] = vy * sp; this.v[i * 3 + 2] = vz * sp;
      this.t[i] = this.life * (0.5 + Math.random() * 0.7);
    }
    this.alive = this.n;
  }

  /** count particles flying out from p in every direction (a rocket's stars) */
  burst(p, count, speed) {
    for (let k = 0; k < count; k++) {
      const i = this.next; this.next = (this.next + 1) % this.n;
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = speed * (0.75 + Math.random() * 0.4);
      this.p[i * 3] = p.x; this.p[i * 3 + 1] = p.y; this.p[i * 3 + 2] = p.z;
      this.v[i * 3] = r * Math.cos(a) * sp; this.v[i * 3 + 1] = u * sp + 2; this.v[i * 3 + 2] = r * Math.sin(a) * sp;
      this.t[i] = this.life * (0.6 + Math.random() * 0.5);
    }
    this.alive = this.n;
  }

  update(dt) {
    if (!this.alive) return;
    let any = 0;
    const p = this.p, v = this.v, f = Math.exp(-dt * this.drag);
    for (let i = 0; i < this.n; i++) {
      if (this.t[i] <= 0) continue;
      this.t[i] -= dt;
      const j = i * 3;
      v[j] *= f; v[j + 2] *= f; v[j + 1] = v[j + 1] * f - this.g * dt;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      if (this.t[i] <= 0 || (this.rise ? p[j + 1] > WL - 0.15 : p[j + 1] < this.floor)) { this.t[i] = 0; p[j + 1] = -1e4; } else any = 1;
    }
    this.attr.needsUpdate = true;
    if (!any) this.alive = 0;
  }
}

/** a splinter of ice: an irregular, sharp-edged lump drawn out to a point (convex hull of random points) */
export function shardGeometry() {
  let sd = 9137;
  const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u), k = 0.5 + rnd() * 0.5;
    pts.push(new THREE.Vector3(Math.cos(a) * r * k * 0.8, u * k * 0.68, Math.sin(a) * r * k * 0.72)); // (a lump with body, not a flat chip)
  }
  pts.push(new THREE.Vector3(0.95, 0.1, 0.04), new THREE.Vector3(-0.7, -0.2, 0.1), new THREE.Vector3(0.2, 0.62, -0.1)); // the points
  const g = new ConvexGeometry(pts);
  g.deleteAttribute('uv');
  return g;
}

/** a piece of torn plating (1 x 1, 4 cm thick): buckled, curled at one end, its edges ragged */
function bentPlate() {
  let sd = 3301;
  const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
  const g = new THREE.BoxGeometry(1, 0.04, 1, 8, 1, 8), P = g.attributes.position;
  const jag = new Map();
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    // ragged rim: the outermost corners pulled in by a random amount (the same for top and bottom)
    if (Math.abs(x) > 0.49 || Math.abs(z) > 0.49) {
      const key = Math.round(x * 16) * 100 + Math.round(z * 16);
      if (!jag.has(key)) jag.set(key, 1 - rnd() * 0.28);
      const j = jag.get(key); x *= j; z *= j;
    }
    y += 0.28 * Math.max(0, x + 0.1) ** 2 + 0.07 * Math.sin(z * 6.5 + 1) * (x + 0.5) + 0.04 * Math.sin(x * 11 + z * 5);
    P.setXYZ(i, x, y, z);
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

/** the ice material of shards and blocks: pale, glossy, a cold rim of light at the thin edges */
export function iceMaterial(name) {
  const m = new THREE.MeshStandardMaterial({ color: 0xc4ccd2, roughness: 0.3, metalness: 0, emissive: 0x070c10 });
  m.name = name;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += vec3(0.1, 0.17, 0.24) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5) * 0.5;`);
  };
  m.customProgramCacheKey = () => 'iceRim1';
  return m;
}

const STEEL = new THREE.Color(0x2c2b2a), HULL = new THREE.Color(0x151515), WOOD = new THREE.Color(0x2b2018), WHITE = new THREE.Color(0x8a867c); // (dark, wet timber and grimy paint: lit by the fill they read as brown paper)
const ICE = new THREE.Color(0xbcd6ea), RED = new THREE.Color(0x5e2216);

export class Wreckage {
  constructor(sink) {
    this.s = sink;
    const fine = TIER.fine ?? 2;
    this.n = fine >= 2 ? 260 : 130;
    // flying pieces: plates of the hull, timber of the decks, ice (one instanced box)
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0.25 });
    mat.name = 'debris';
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float aHeat;\nvarying float vHeat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHeat = aHeat;');
      sh.fragmentShader = 'varying float vHeat;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += vec3(1.0, 0.36, 0.08) * vHeat * vHeat * 2.5 * (0.35 + 0.65 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.5));`);
    };
    mat.customProgramCacheKey = () => 'debrisHeat';
    const pg = bentPlate();
    this.heat = new Float32Array(this.n);
    this.heatAttr = new THREE.InstancedBufferAttribute(this.heat, 1);
    this.heatAttr.setUsage(THREE.DynamicDrawUsage);
    pg.setAttribute('aHeat', this.heatAttr);
    this.mesh = new THREE.InstancedMesh(pg, mat, this.n);
    this.mesh.name = 'debris';
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const im = iceMaterial('iceDebris');
    this.iceMesh = new THREE.InstancedMesh(shardGeometry(), im, this.n);
    this.iceMesh.name = 'iceDebris';
    this.iceMesh.frustumCulled = false;
    this.iceMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pieces = [];
    for (let i = 0; i < this.n; i++) {
      this.pieces.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), sc: new THREE.Vector3(1, 1, 1), float: false, wet: false });
      this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
      this.iceMesh.setMatrixAt(i, _m);
      this.mesh.setColorAt(i, STEEL);
      this.iceMesh.setColorAt(i, _c3.setScalar(0.92 + Math.random() * 0.16)); // (each piece of ice a shade lighter or darker)
    }
    this.next = 0;
    this.spray = new Particles(fine >= 2 ? 1400 : 700, { color: 0xc8d6e2, size: 0.30, additive: false, gravity: 9.8, drag: 0.6, life: 2.4, opacity: 0.55 });
    this.sparks = new Particles(fine >= 2 ? 1200 : 450, { color: 0xffa040, size: 0.3, additive: true, gravity: 9.8, drag: 0.4, life: 1.4 });
    this.steam = new Particles(fine >= 2 ? 700 : 300, { color: 0xd4dce4, size: 8, additive: false, gravity: -1.4, drag: 0.5, life: 4.5, opacity: 0.12, smooth: true });
    this.powder = new Particles(fine >= 2 ? 1400 : 500, { color: 0xdbe9f4, size: 3.2, additive: false, gravity: 0.3, drag: 2.2, life: 3.0, opacity: 0.09, smooth: true });
    // the glow of the tearing steel (present from the start: a light added later would recompile every shader)
    this.glow = new THREE.PointLight(0xff8a3a, 0, 140, 1.5);
    this.glowT = 0;
    this.bubbles = new Particles(fine >= 2 ? 1600 : 700, { color: 0xd8f0ff, size: 0.16, additive: true, gravity: -2.2, drag: 1.6, life: 4, rise: true, opacity: 0.55 });
    // specks drifting in the water (only seen under water): give the murk depth and the camera motion a reference
    const ns = fine >= 2 ? 900 : 400, sp = new Float32Array(ns * 3);
    for (let i = 0; i < ns * 3; i++) sp[i] = Math.random();
    this.snowBase = sp;
    const sg = new THREE.BufferGeometry();
    this.snowAttr = new THREE.BufferAttribute(new Float32Array(ns * 3), 3);
    sg.setAttribute('position', this.snowAttr);
    sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x9fc4cc, size: 0.08, map: dot(), sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false }));
    this.snow.frustumCulled = false;
    this.snow.visible = false;
    // distress rockets: the stars of the burst, the trail going up; the flash lights the whole ship for a moment
    this.stars = new Particles(fine >= 2 ? 2400 : 1200, { color: 0xfff2d8, size: 2.6, additive: true, gravity: 3.2, drag: 1.1, life: 4.6 });
    this.trail = new Particles(fine >= 2 ? 900 : 450, { color: 0xffd9a0, size: 0.9, additive: true, gravity: 3, drag: 0.6, life: 1.3 });
    this.flash = new THREE.PointLight(0xfff0dc, 0, 0, 2);
    // the sea bursting in through the plating (inside the hull, under the waterline)
    this.jets = new Particles(fine >= 2 ? 1600 : 800, { color: 0xc8dce4, size: 0.3, additive: false, gravity: 9.8, drag: 0.4, life: 0.9, floor: -50, opacity: 0.75 });
    this.flashT = 0;
    sink.outside.add(this.mesh, this.iceMesh, this.spray.mesh, this.sparks.mesh, this.powder.mesh, this.steam.mesh, this.bubbles.mesh, this.snow, this.stars.mesh, this.trail.mesh);
    sink.scene.add(this.jets.mesh); // (inside the hull: drawn with the ship, the outside world is hidden there)
    sink.scene.add(this.glow, this.flash); // (in ship coordinates: they light the hull in every pass)
    // the surface of the sea seen from below: a rippling mirror, brighter straight up (Snell's window)
    this.disc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9aa6ae, map: soft(), transparent: true, opacity: 0, depthWrite: false }));
    this.disc.name = 'foamDisc'; this.disc.visible = false; this.disc.renderOrder = 3; this.discT = -1;
    sink.outside.add(this.disc);
    this.surf = underSurface();
    sink.outside.add(this.surf);
    // the torn edges of the two halves (drawn after them, without the cut: renderScene in sinking.js)
    this.fxBow = new THREE.Scene(); this.fxStern = new THREE.Scene();
    const em = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.42, side: THREE.DoubleSide });
    em.name = 'tornEdge';
    em.emissive.setHex(0xc83a0c); em.emissiveIntensity = 0; // (the tearing steel glows for a few seconds)
    this.edgeMat = em;
    this.fxBow.add(new THREE.Mesh(tornEdge(sink.XB, -1, 7), em));
    this.fxStern.add(new THREE.Mesh(tornEdge(sink.XB, 1, 19), em));
    for (const [sc, dir] of [[this.fxBow, -1], [this.fxStern, 1]]) {
      sc.add(new THREE.HemisphereLight(0x9ab0d4, 0x161c26, 1.5));
      const dl = new THREE.DirectionalLight(0xb8d0f5, 2.2);
      dl.position.set(dir * 40, 28, 60);
      sc.add(dl);
      const cav = new THREE.PointLight(0xff8c42, 40, 25, 1.5);
      cav.position.set(sink.XB - dir * 1.5, 8, 0);
      sc.add(cav);
    }
  }

  /** one piece: p world, v world velocity, kind 'steel' | 'wood' | 'ice' | 'hull', size */
  piece(p, v, kind, size, hot = 0) {
    const P = this.pieces[this.next], i = this.next;
    this.heat[i] = kind === 'ice' || kind === 'wood' ? 0 : hot; this.heatAttr.needsUpdate = true;
    this.next = (this.next + 1) % this.n;
    P.on = true; P.wet = p.y < WL; P.p.copy(p); P.v.copy(v); P.age = 0; // (born under water: no splash)
    P.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    P.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(8);
    P.float = kind === 'wood' || kind === 'ice';
    P.ice = kind === 'ice';
    // (a piece lives in one of the two meshes: hide it in the other)
    (P.ice ? this.mesh : this.iceMesh).setMatrixAt(i, _m.makeScale(0, 0, 0));
    if (kind === 'wood') P.sc.set(size * (0.6 + Math.random()), size * 2.6, size * (0.2 + Math.random() * 0.25));
    else if (kind === 'ice') P.sc.set(size * (0.9 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6));
    else P.sc.set(size * (0.7 + Math.random() * 0.8), size * (0.7 + Math.random() * 0.6), size * (0.5 + Math.random() * 0.6));
    this.mesh.setColorAt(i, kind === 'wood' ? WOOD : kind === 'ice' ? ICE : kind === 'hull' ? (Math.random() < 0.3 ? RED : HULL) : Math.random() < 0.2 ? WHITE : STEEL);
    this.mesh.instanceColor.needsUpdate = true;
  }

  // ---------------------------------------------------------------- events

  /** ice breaking off the berg where it grinds along the starboard side (world point of contact) */
  ice(p) {
    if (Math.random() < 0.6) this.piece(_v.set(p.x, p.y + Math.random() * 6, p.z), _s.set(-2 + Math.random() * 3, 1 + Math.random() * 3, 1 + Math.random() * 2.5), 'ice', 0.25 + Math.random() * Math.random() * 1.4);
    this.powder.emit(_v.set(p.x, p.y + Math.random() * 3, p.z + 0.8), 5, 2.5, 0.7, _s.set(-1.5, 0.3, 0.8), 1);
    this.spray.emit(_v.set(p.x, WL + 0.2, p.z), 4, 6, 1.4, null, 0.6);
  }

  /** steel and air where the spur cuts the plating (world point of contact, under water) */
  grind(p) {
    this.bubbles.emit(p, 26, 3.2, 1.2, _s.set(1.2, 0.2, 0.8), 1.1);
    if (Math.random() < 0.35) this.piece(_v.copy(p), _s.set(1 + Math.random() * 3, -0.5 - Math.random(), 1 + Math.random() * 2), 'hull', 0.25 + Math.random() * 0.6, 0.7);
    if (Math.random() < 0.25) this.piece(_v.copy(p).add(_s.set(0, 0, 1.5)), _s.set(Math.random() * 2, 0.5, 2), 'ice', 0.5 + Math.random() * 0.8);
  }

  /** the sea forcing its way into an opened compartment: streaks of air drawn into the rent */
  inflow(p) {
    this.bubbles.emit(p, 10, 2.6, 0.15, _s.set(0, 0.05, -1.8), 0.5);
  }

  /** whole blocks of ice break off the berg's shoulder and come down beside the ship */
  calve(B, hull) {
    for (let k = 0; k < 7; k++) {
      const p = _v.set(B.x - 5 + Math.random() * 25, WL + 14 + Math.random() * 10, hull + 16 + Math.random() * 8); // (off the berg's outer shoulder: clear of the low camera on her side)
      this.piece(p, _s.set(-1 - Math.random() * 2, Math.random() * 2, 1 + Math.random() * 2), 'ice', 1.2 + Math.random() * 1.6);
    }
  }

  /** the specks: wrapped round the camera (world point) */
  drift(cam, on, t) {
    this.snow.visible = on;
    if (!on) return;
    const b = this.snowBase, a = this.snowAttr.array, S = 28;
    for (let i = 0; i < a.length; i += 3) {
      const wrap = (u, c, off) => { const v = u * S + off; return c + ((((v - c) % S) + S * 1.5) % S) - S / 2; };
      a[i] = wrap(b[i], cam.x, Math.sin(t * 0.1 + i) * 0.3);
      a[i + 1] = Math.min(WL - 0.3, wrap(b[i + 1], cam.y, t * 0.05));
      a[i + 2] = wrap(b[i + 2], cam.z, 0);
    }
    this.snowAttr.needsUpdate = true;
  }

  /** the forward funnel hits the sea */
  funnel(p) {
    this.spray.emit(p, 420, 11, 1.6, null, 1.1);
    for (let k = 0; k < 14; k++) this.piece(_v.copy(p).add(_s.set((Math.random() - 0.5) * 8, 2 + Math.random() * 3, (Math.random() - 0.5) * 8)), _s.set((Math.random() - 0.5) * 6, 4 + Math.random() * 6, (Math.random() - 0.5) * 6), 'steel', 0.8 + Math.random() * 1.5, 0.8);
    this.powder.emit(_v.copy(p).add(_s.set(0, 4, 0)), 35, 13, 3.2, null, 0.4); // (a column of water thrown up, 20 m and more)
  }

  /** the hull breaks: plates and timber burst out of the cut, sparks, the sea boils at the waterline */
  breakUp() {
    const s = this.s, n = this.n;
    for (let k = 0; k < n; k++) {
      const y = Math.random() * (DECK_Y.boat + 1), hw = hullHalfWidth(s.XB, Math.min(y, DECK_Y.C)) || 10, z = (Math.random() * 2 - 1) * hw;
      const p = _v.set(s.XB + (Math.random() - 0.5) * 3, y, z).applyMatrix4(s.TA);
      const out = _s.set((Math.random() - 0.5) * 6, 3 + Math.random() * 9, Math.sign(z || 1) * (2 + Math.random() * 7));
      this.piece(p, out, y > DECK_Y.B ? 'wood' : Math.abs(z) > hw - 1.5 ? 'hull' : 'steel', 0.6 + Math.random() * 2.2, Math.random() < 0.6 ? 1 : 0);
    }
    this.glow.position.set(s.XB, DECK_Y.F, 0); // (low in the hull: the glow of the tearing steel, not lighting the funnels)
    this.glowT = 6;
    this.tearT = 2.8; // (the tearing goes on: sparks up the gap, the sea boiling into it)
    this.pourT = 4;
    for (let k = 0; k < 24; k++) this.powder.emit(_v.set(s.XB, 4 + Math.random() * 24, (Math.random() - 0.5) * 24).applyMatrix4(s.TA), 18, 4, 1, null, 1.2);
    for (let k = 0; k < 14; k++) {
      const y = 4 + Math.random() * 22, p = _v.set(s.XB, y, (Math.random() - 0.5) * 22).applyMatrix4(s.TA);
      this.sparks.emit(p, Math.round(this.sparks.n / 5), 9, 1.3, null, 1);
    }
    for (const sd of [-1, 1]) for (let x = -30; x <= 30; x += 3) {
      const p = _v.set(s.XB + x, WL, sd * 14.5).applyMatrix4(s.TA); p.y = WL + 0.2;
      this.spray.emit(p, 18, 9, 1.5, null, 0.9);
    }
  }

  /** she is gone: a spreading disc of foam, a field of wreckage coming up round it */
  gone(p) {
    this.discT = 0; this.disc.position.set(p.x, WL + 0.06, p.z);
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 16;
      this.piece(_v.set(p.x + Math.cos(a) * r, WL - 1.5 - Math.random() * 2, p.z + Math.sin(a) * r), _s.set(Math.cos(a) * 1.5, 1 + Math.random(), Math.sin(a) * 1.5), 'wood', 0.5 + Math.random() * 1.2);
    }
  }

  /** the stern falls back onto the sea */
  slam() {
    const s = this.s;
    for (const sd of [-1, 1]) for (let x = -120; x <= -5; x += 4) {
      const p = _v.set(x, WL, sd * (hullHalfWidth(x, WL) + 0.5)).applyMatrix4(s.TB); p.y = WL + 0.2;
      this.spray.emit(p, 14, 12, 1.6, null, 0.8);
    }
  }

  /** deck chairs, gratings, coal, fittings sliding off the rising stern */
  slide() {
    const s = this.s, x = -128 + Math.random() * 115, deck = Math.random() < 0.55 ? DECK_Y.boat : Math.random() < 0.5 ? DECK_Y.A : DECK_Y.B;
    const z = (Math.random() * 2 - 1) * (Math.max(2, hullHalfWidth(x, DECK_Y.C) - 1));
    const p = _v.set(x, deck + 0.6, z).applyMatrix4(s.TB);
    this.piece(p, _s.set((Math.random() - 0.5) * 2, -1 - Math.random() * 2, Math.sign(z) * Math.random() * 2), Math.random() < 0.7 ? 'wood' : 'steel', 0.6 + Math.random() * 1.2);
  }

  // ---------------------------------------------------------------- per frame (real seconds)

  update(dt) {
    const m = this.mesh;
    let dirty = false;
    for (let i = 0; i < this.n; i++) {
      const P = this.pieces[i];
      if (!P.on) continue;
      dirty = true;
      // what floats drifts away astern in a minute or so (the ship had way on her still): gone from the pictures
      P.age += dt;
      if (this.heat[i] > 0) { this.heat[i] = Math.max(0, this.heat[i] - dt / 1.5); this.heatAttr.needsUpdate = true; }
      if (P.float && P.age > 45) { P.on = false; (P.ice ? this.iceMesh : m).setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
      if (P.p.y < WL) {
        if (!P.wet) { P.wet = true; this.spray.emit(_v.set(P.p.x, WL + 0.1, P.p.z), Math.min(40, 6 + Math.round(P.sc.x * 6)), Math.min(8, 2 + Math.abs(P.v.y) * 0.4), 1.4, null, 0.7); }
        const f = Math.exp(-dt * 2.5);
        P.v.multiplyScalar(f);
        P.w.multiplyScalar(f);
        if (P.float) P.v.y += (Math.min(4, (WL - 0.3 - P.p.y) * 14) - 0) * dt; // (riding low, half awash)
        else P.v.y = Math.max(P.v.y - 2 * dt, -1.6);
        if (!P.float && P.p.y < WL - 40) { P.on = false; (P.ice ? this.iceMesh : m).setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
      } else P.v.y -= 9.8 * dt;
      if (P.float && P.wet && P.p.y > WL - 0.6) { P.v.y *= Math.exp(-dt * 4); P.w.multiplyScalar(Math.exp(-dt * 3)); } // riding the swell
      P.p.addScaledVector(P.v, dt);
      P.r.addScaledVector(P.w, dt);
      _q.setFromEuler(_e.set(P.r.x, P.r.y, P.r.z));
      (P.ice ? this.iceMesh : m).setMatrixAt(i, _m.compose(P.p, _q, P.sc));
    }
    if (dirty) { m.instanceMatrix.needsUpdate = true; this.iceMesh.instanceMatrix.needsUpdate = true; }
    this.spray.update(dt);
    this.sparks.update(dt);
    this.powder.update(dt);
    this.steam.update(dt);
    this.bubbles.update(dt);
    this.stars.update(dt);
    this.trail.update(dt);
    this.jets.update(dt);
    if (this.flashT > 0) {
      this.flashT = Math.max(0, this.flashT - dt);
      const k = this.flashT / 3.2;
      this.flash.intensity = 90000 * k * k * (0.85 + 0.15 * Math.random());
    } else this.flash.intensity = 0;
    if (this.tearT > 0) {
      this.tearT -= dt;
      const s = this.s, k = Math.max(0, this.tearT / 2.8);
      for (let j = 0; j < 3; j++) {
        const y = 2 + Math.random() * 26, hw = hullHalfWidth(s.XB, Math.min(y, DECK_Y.C)) || 10;
        this.sparks.emit(_v.set(s.XB + (Math.random() - 0.5) * 2, y, (Math.random() * 2 - 1) * hw).applyMatrix4(s.TA), Math.round((14 * k + 4) * (this.tearT > 1.3 ? 3 : 1)), 8, 1.2, null, 1);
      }
      for (const sd of [-1, 1]) { const p = _v.set(s.XB + (Math.random() - 0.5) * 16, WL, sd * 14.5).applyMatrix4(s.TA); p.y = WL + 0.2; this.spray.emit(p, Math.round(16 * k + 4), 8, 1.5, null, 0.9); }
    }
    if (this.discT >= 0 && this.discT < 5) {
      this.discT += dt;
      const k = this.discT / 5, d = this.disc;
      d.visible = true; d.scale.setScalar(12 + 40 * Math.sqrt(k)); d.material.opacity = 0.07 * (1 - k) * Math.min(1, this.discT * 3);
      if (k >= 1) d.visible = false;
    }
    if (this.pourT > 0) { // the sea pouring out of the open ends of both halves, a white curtain down the cut
      this.pourT -= dt;
      const s = this.s;
      for (const [M, dx] of [[s.TA, 1.5], [s.TB, -1.5]]) for (let j = 0; j < 3; j++) {
        const y = WL + 1 + Math.random() * (DECK_Y.C - WL), hw = hullHalfWidth(s.XB, y) * 0.85;
        const p = _v.set(s.XB + dx, y, (Math.random() * 2 - 1) * hw).applyMatrix4(M);
        this.spray.emit(p, 4, 1.2, -0.2, null, 0.4);
        if (Math.random() < 0.5) this.powder.emit(p, 1, 1, -0.5, null, 0.4);
      }
    }
    this.edgeMat.emissiveIntensity = 0; // (a glow on the whole edge read as pink paint: the light in the hull does it)
    if (this.glowT > 0) {
      this.glowT = Math.max(0, this.glowT - dt);
      const k = this.glowT / 6;
      this.glow.intensity = 1600 * k * k * (0.7 + 0.3 * Math.random());
    } else if (!this.fill) this.glow.intensity = 0;
  }
}

/**
 * The torn edge of one half where the hull broke at x: ragged plates of the shell (black topsides, red below the
 * waterline) and of every deck, reaching into the gap (dir -1: the bow's edge reaching aft, +1: the stern's reaching
 * forward), peeled outward and drooping – the plating did not part along a straight line.
 */
function tornEdge(x, dir, seed) {
  let sd = seed * 7919;
  const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pos = [], col = [];
  const tri = (a, b, c, cl) => { pos.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) col.push(cl.r, cl.g, cl.b); };
  const quad = (a, b, c, d, cl) => { tri(a, b, c, cl); tri(a, c, d, cl); };
  const box = (x0, y0, z0, x1, y1, z1, cl) => {
    quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], cl);
    quad([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], cl);
    quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], cl);
    quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], cl);
    quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], cl);
    quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], cl);
  };
  const cyl = (cx, cy, cz, r, len, axX, tiltY, tiltZ, segs, cl) => {
    const ring = (u) => {
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        let lx = axX ? u : Math.cos(a) * r;
        let ly = axX ? Math.sin(a) * r : u;
        let lz = axX ? Math.cos(a) * r : Math.sin(a) * r;
        const y2 = ly * Math.cos(tiltZ) - lx * Math.sin(tiltZ), x2 = ly * Math.sin(tiltZ) + lx * Math.cos(tiltZ);
        const z3 = lz * Math.cos(tiltY) + x2 * Math.sin(tiltY), x3 = -lz * Math.sin(tiltY) + x2 * Math.cos(tiltY);
        pts.push([cx + x3, cy + y2, cz + z3]);
      }
      return pts;
    };
    const r0 = ring(0), r1 = ring(len);
    for (let i = 0; i < segs; i++) {
      const n = (i + 1) % segs;
      quad(r0[i], r1[i], r1[n], r0[n], cl);
      tri([cx, cy, cz], r0[n], r0[i], cl);
      tri([r1[0][0], r1[0][1], r1[0][2]], r1[i], r1[n], cl);
    }
  };
  const plate = (p0, p1, len0, len1, nrm, droop, cl) => {
    // base p0-p1 on the cut; the far edge ragged: three points at different lengths, bent along nrm
    const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2], lm = (len0 + len1) / 2 * (0.6 + rnd() * 1.2);
    const far = (p, L, b) => [x + dir * L, p[1] + nrm[1] * L * b - droop * L, p[2] + nrm[2] * L * b];
    const b0 = rnd() * 0.5, b1 = rnd() * 0.5, bm = rnd() * 0.6;
    const q0 = far(p0, len0, b0), q1 = far(p1, len1, b1), qm = far(mid, lm, bm);
    const a0 = [x, p0[1], p0[2]], a1 = [x, p1[1], p1[2]];
    tri(a0, a1, qm, cl); tri(a0, qm, q0, cl); tri(a1, q1, qm, cl);
  };
  const DARK_CAV = new THREE.Color(0x0c0e12), IRON = new THREE.Color(0x3a322e), BRASS = new THREE.Color(0x6e5a38);
  const GIRDER = new THREE.Color(0x4a4642), PIPE = new THREE.Color(0x52565c), RIB = new THREE.Color(0x5a4c44);
  const hullCol = (y) => (y < 9.2 ? RED : y < DECK_Y.C + 1.5 ? HULL : WHITE);

  // 1. recessed dark interior bulkhead backing (4.5 m behind the cut) so the broken cross-section reads with real depth
  const xb = x - dir * 4.5;
  for (let y = 0.6; y < DECK_Y.A; y += 2.2) {
    const y1 = Math.min(DECK_Y.A, y + 2.2), hw0 = hullHalfWidth(xb, Math.min(y, DECK_Y.C)) || 12, hw1 = hullHalfWidth(xb, Math.min(y1, DECK_Y.C)) || 12;
    quad([xb, y, -hw0 + 0.2], [xb, y, hw0 - 0.2], [xb, y1, hw1 - 0.2], [xb, y1, -hw1 + 0.2], DARK_CAV);
  }

  // 2. exposed cylindrical boilers & steam drums in the lower holds/boiler rooms (y = 2..9 m)
  for (let k = 0; k < 5; k++) {
    const cy = 2.6 + rnd() * 5.8, cz = (k - 2) * 3.8 + (rnd() - 0.5) * 1.2, r = 1.25 + rnd() * 0.65;
    const len = dir * (1.8 + rnd() * 3.4);
    cyl(x - dir * 1.8, cy, cz, r, len, true, (rnd() - 0.5) * 0.25, -0.15 - rnd() * 0.35, 8, k % 2 ? IRON : STEEL);
    // brass steam dome / manifold cap
    cyl(x - dir * 1.2, cy + r * 0.85, cz, r * 0.32, 0.7 + rnd() * 0.5, false, 0, dir * 0.2, 6, BRASS);
  }

  // 3. outer hull shell & white superstructure plating (denser, finer strips up to boat deck)
  const top = DECK_Y.boat + 0.6;
  for (const side of [-1, 1]) {
    for (let y = 0.6; y < top; y += 0.6 + rnd() * 0.35) {
      const y1 = Math.min(top, y + 0.6 + rnd() * 0.4);
      if (rnd() < 0.14) continue; // a plate torn away altogether
      const z0 = side * (hullHalfWidth(x, Math.min(y, DECK_Y.C)) || 12), z1 = side * (hullHalfWidth(x, Math.min(y1, DECK_Y.C)) || 12);
      plate([x, y, z0], [x, y1, z1], 0.3 + rnd() * 1.8, 0.3 + rnd() * 1.8, [0, 0, side], 0.06, hullCol((y + y1) / 2)); // (short and ragged: long spikes read as a paper fringe)
    }
  }
  const hb = hullHalfWidth(x, 0.6);
  for (let z = -hb; z < hb; z += 0.85 + rnd() * 0.45) {
    const z1 = Math.min(hb, z + 0.9 + rnd() * 0.4);
    if (rnd() < 0.12) continue;
    plate([x, 0.4, z], [x, 0.4, z1], 0.3 + rnd() * 1.6, 0.3 + rnd() * 1.6, [0, -1, 0], 0, RED);
  }

  // 4. hull frames / ribs standing in the cut
  for (let k = 0; k < 5; k++) {
    const xr = x - dir * (0.3 + k * 0.85);
    for (const side of [-1, 1]) {
      const rTop = DECK_Y.B - rnd() * (k * 3.5);
      for (let y = 0.4; y < rTop; y += 0.9) {
        const y1 = Math.min(rTop, y + 0.9), z0 = side * (hullHalfWidth(xr, Math.min(y, DECK_Y.C)) - 0.15), z1 = side * (hullHalfWidth(xr, Math.min(y1, DECK_Y.C)) - 0.15);
        const w = 0.18, d = side * -0.4;
        quad([xr - w, y, z0], [xr + w, y, z0], [xr + w, y1, z1], [xr - w, y1, z1], RIB);
        quad([xr, y, z0], [xr, y, z0 + d], [xr, y1, z1 + d], [xr, y1, z1], RIB);
      }
    }
  }

  // 5. decks: torn plating, splintered teak planking, and twisted steel I-beam girders jutting 1.5..5.5 m into the gap
  for (const k of ['tank', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat']) {
    const y = DECK_Y[k] - 0.05, hw = (hullHalfWidth(x, Math.min(y, DECK_Y.C)) || 12) - 0.3;
    const isWood = k === 'boat' || k === 'A' || k === 'B';
    for (let z = -hw; z < hw; z += 0.65 + rnd() * 0.6) {
      const z1 = Math.min(hw, z + 0.65 + rnd() * 0.55);
      if (rnd() < 0.18) continue;
      plate([x, y, z], [x, y, z1], 0.3 + rnd() * 2.0, 0.3 + rnd() * 2.0, [0, 0, 0], 0.18 + rnd() * 0.55, isWood ? WOOD : STEEL);
    }
    // jutting bent girders across each deck
    for (let z = -hw + 1.2; z < hw - 1.2; z += 2.6 + rnd() * 2.0) {
      const len = 1.5 + rnd() * 4.0, drop = 0.35 + rnd() * 1.4, xTip = x + dir * len, yTip = y - drop;
      const bw = 0.12, bh = 0.24;
      quad([x, y - bh, z - bw], [xTip, yTip - bh, z - bw], [xTip, yTip + bh, z - bw], [x, y + bh, z - bw], GIRDER);
      quad([x, y + bh, z - bw], [xTip, yTip + bh, z - bw], [xTip, yTip + bh, z + bw], [x, y + bh, z + bw], GIRDER);
      quad([x, y - bh, z + bw], [xTip, yTip - bh, z + bw], [xTip, yTip + bh, z + bw], [x, y + bh, z + bw], GIRDER);
    }
    // interior transverse partition walls inside the gap
    if (k !== 'tank' && k !== 'boat') {
      for (let z = -hw + 2; z < hw - 2; z += 4.2 + rnd() * 3) {
        const wallH = 2.1, xOut = x + dir * (0.4 + rnd() * 1.8);
        box(x - dir * 3.2, y, z - 0.08, xOut, y + wallH, z + 0.08, k === 'A' || k === 'B' || k === 'C' ? WHITE : STEEL);
      }
    }
  }

  // 6. broken steam pipes, ventilation ducts, and dangling cables hanging down from upper decks into the chasm
  for (let i = 0; i < 18; i++) {
    const dk = ['C', 'B', 'A', 'boat'][i % 4];
    const y0 = DECK_Y[dk] - 0.2, z0 = (rnd() * 2 - 1) * 10.5, x0 = x + dir * (0.4 + rnd() * 2.4);
    const len = -(2.2 + rnd() * 5.2);
    cyl(x0, y0, z0, 0.06 + rnd() * 0.18, len, false, (rnd() - 0.5) * 0.25, dir * (0.1 + rnd() * 0.35), 6, i % 3 ? PIPE : DARK_CAV);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ the damage the ice did

// the openings along the starboard bow (ship x of their forward end, length m, height of the middle above the keel):
// not one long gash but a row of sprung seams and torn plates over about 90 m, 4 to 7 m below the waterline
const RENTS = [[112, 5.5, WL + 2.2], [102, 7.5, WL + 2.6], [88, 6.0, WL + 1.8], [124, 2.6, 5.6], [119.5, 4.5, 4.8], [112, 2.2, 5.4], [106.5, 7.5, 4.6], [96.5, 3.8, 5.2], [90, 6, 4.4], [81.5, 2.8, 5.0], [76, 5.5, 4.2], [67.5, 4, 4.8], [61, 3, 4.5]];

export class HullDamage {
  constructor(sink) {
    this.s = sink;
    this.g = new THREE.Group();
    this.g.name = 'hullDamage';
    sink.shipLive.add(this.g);
    // the gap: not a black cut-out but a look into the hull behind it (interior mapping: the ray from the eye is followed
    // into a box behind the plating – frames and stringers on its back wall, deck plating above, the sea sloshing below)
    const hole = new THREE.ShaderMaterial({
      name: 'rent', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: `attribute float aYc;
varying vec3 vP; varying float vYc;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vYc = aYc; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vP; varying float vYc;
void main() {
  vec3 V = normalize(vP - cameraPosition);
  float D = 2.4, H = 1.7;
  float tz = D / max(abs(V.z), 0.05);
  float ty = abs(V.y) > 1e-4 ? ((V.y > 0.0 ? vYc + H : vYc - H) - vP.y) / V.y : 1e9;
  float t = min(tz, max(ty, 0.0));
  vec3 Q = vP + V * t;
  float rib = smoothstep(0.62, 0.8, fract(Q.x / 0.9)) * (1.0 - smoothstep(0.8, 0.98, fract(Q.x / 0.9)));
  vec3 col;
  if (tz <= ty) {                      // the back wall: frames standing, a stringer, rusty shell plating between
    float str = 1.0 - smoothstep(0.05, 0.14, abs(Q.y - vYc - 0.3));
    col = mix(vec3(0.022, 0.022, 0.024), vec3(0.12, 0.11, 0.105), max(rib, str * 0.8));
  } else if (V.y < 0.0) {              // the sea that has come in, black-green, a glint off its swell
    col = vec3(0.006, 0.02, 0.026) + vec3(0.1, 0.13, 0.14) * pow(max(0.0, sin(Q.x * 5.0 + Q.z * 3.0) * sin(Q.x * 2.3 - Q.z * 4.1)), 6.0);
  } else {                             // the deck above: plating and its beams
    col = mix(vec3(0.02, 0.02, 0.022), vec3(0.08, 0.075, 0.072), rib);
  }
  col *= exp(-t * 0.35) * 1.6;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    });
    const plate = new THREE.MeshStandardMaterial({ color: 0x6a2a1c, roughness: 0.6, metalness: 0.35, side: THREE.DoubleSide, flatShading: true });
    plate.name = 'rentPlate';
    const bright = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.62, metalness: 0.5, side: THREE.DoubleSide, flatShading: true }); // torn edges: bare steel
    bright.name = 'rentSteel';
    // the torn plates: crumpled, curled outward, ragged at the free edge (hinged at the lower edge)
    const plateGeos = [0, 1, 2, 3].map((v) => crumpled(v));
    let sd = 4711;
    const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
    this.rents = RENTS.map(([x0, len, yc]) => {
      const grp = new THREE.Group();
      grp.visible = false;
      // the black gap: a ragged strip following the curve of the plating
      const pos = [], n = Math.max(3, Math.round(len / 0.35));
      const hgt = [];
      for (let i = 0; i <= n; i++) { const u = i / n; hgt.push((0.15 + 0.85 * Math.sin(u * Math.PI) ** 0.6) * (0.6 + 0.8 * rnd())); }
      for (let i = 0; i < n; i++) {
        const xa = x0 - (len * i) / n, xb = x0 - (len * (i + 1)) / n;
        const pt = (x, y) => [x, y, hullHalfWidth(x, y) + 0.04];
        const a0 = pt(xa, yc - hgt[i]), a1 = pt(xa, yc + hgt[i]), b0 = pt(xb, yc - hgt[i + 1]), b1 = pt(xb, yc + hgt[i + 1]);
        pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
      }
      const hg = new THREE.BufferGeometry();
      hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      hg.setAttribute('aYc', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(yc), 1));
      const holeMesh = new THREE.Mesh(hg, hole);
      grp.add(holeMesh);
      // the plates on either side, torn and bent outward by the ice (hinged at the edge of the gap)
      const flaps = [];
      for (let i = 0; i < n; i += 1 + Math.floor(rnd() * 2)) {
        const x = x0 - (len * (i + 0.5)) / n, up = rnd() < 0.55 ? 1 : -1, y = yc + up * hgt[i];
        const wl = yc > 9; // (the gash at the waterline: torn bare steel all round, bigger plates – it has to read on the black topsides)
        const m = new THREE.Mesh(plateGeos[Math.floor(rnd() * 4)], wl || rnd() < 0.25 ? bright : plate);
        const w = (0.7 + rnd() * 1.1) * (wl ? 1.05 : 1), h = (0.6 + rnd() * 1.1) * (wl ? 1.05 : 1);
        m.scale.set(w, h, 1);
        m.position.set(x, y, hullHalfWidth(x, y) + 0.05);
        m.rotation.set(0, Math.atan2(hullHalfWidth(x - 1, y) - hullHalfWidth(x + 1, y), 2) * 0.5, up > 0 ? 0 : Math.PI); // (along the flare of the bow)
        m.userData = { up, a: (0.35 + rnd() * 0.9) * (yc > 9 ? 0.8 : 1), tw: (rnd() - 0.5) * 0.5 }; // (bent out: a bright ragged rim round the black hole)
        grp.add(m);
        flaps.push(m);
      }
      this.g.add(grp);
      return { x0, len, yc, grp, holeMesh, flaps, k: 0, open: false, t: 0 };
    });
    // above the waterline, where the berg's flank ground along the side: a continuous hull-conforming ribbon with
    // feathered procedural texture (dark grazed steel, fine metallic score lines, subtle primer) revealed behind the berg
    const xStart = 127, xEnd = 46, cols = xStart - xEnd, rows = 4;
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= cols; i++) {
      const x = xStart - i;
      const yc = WL + 1.15 + 0.32 * Math.sin(x * 0.09) + 0.14 * Math.sin(x * 0.23);
      const hh = 0.72 + 0.22 * Math.sin(x * 0.14 + 1.0);
      const u = (xStart - x) / 14;
      for (let j = 0; j <= rows; j++) {
        const v = j / rows, y = yc + (v * 2 - 1) * hh;
        pos.push(x, y, hullHalfWidth(x, y) + 0.035);
        uvs.push(u, v);
      }
    }
    const stride = rows + 1;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const a = i * stride + j, b = (i + 1) * stride + j, c = b + 1, d = a + 1;
      idx.push(a, b, c, a, c, d);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    sg.setIndex(idx);
    sg.computeVertexNormals();
    this.scrapeReveal = { value: 135 };
    const scrapeMat = new THREE.MeshStandardMaterial({
      map: scrapeTexture(), transparent: true, roughness: 0.32, metalness: 0.8,
      emissive: 0x222c38, emissiveIntensity: 0.75,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    scrapeMat.name = 'scrape';
    scrapeMat.onBeforeCompile = (sh) => {
      sh.uniforms.uRevealX = this.scrapeReveal;
      sh.vertexShader = 'varying float vScrapeX;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vScrapeX = position.x;');
      sh.fragmentShader = 'uniform float uRevealX;\nvarying float vScrapeX;\n' + sh.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n  diffuseColor.a *= smoothstep(uRevealX - 2.0, uRevealX + 0.5, vScrapeX);\n  if (diffuseColor.a < 0.01) discard;',
      );
    };
    scrapeMat.customProgramCacheKey = () => 'scrapeRibbon1';
    this.scrapeMesh = new THREE.Mesh(sg, scrapeMat);
    this.scrapeMesh.name = 'scrapeRibbon';
    this.scrapeMesh.visible = false;
    this.scrapeMesh.renderOrder = 1;
    this.g.add(this.scrapeMesh);
  }

  /** contactX: ship x where the spur cuts now; returns the rents that opened this frame */
  update(dt, contactX, touchX = 200) {
    const opened = [];
    // above the water: reveal the scrape ribbon smoothly behind the grinding iceberg
    if (touchX < 128) {
      this.scrapeMesh.visible = true;
      this.scrapeReveal.value = Math.min(this.scrapeReveal.value, touchX);
    }
    for (const R of this.rents) {
      if (!R.open && contactX <= R.x0 + 0.5) { R.open = true; R.grp.visible = true; opened.push(R); }
      if (!R.open || R.k >= 1) continue;
      // the rent runs aft with the ice; the plates spring out
      R.t += dt;
      R.k = Math.min(1, R.t / Math.max(0.3, R.len / 11));
      const e = 1 - (1 - R.k) ** 3;
      R.holeMesh.scale.set(1, 1, 1);
      R.holeMesh.position.x = 0;
      R.grp.scale.x = 1;
      for (const m of R.flaps) {
        const u = m.userData, on = (R.x0 - m.position.x) / R.len <= R.k + 0.05;
        m.visible = on;
        // rotate about the hinge: outward (+z) and twisted
        const a = u.a * e;
        m.rotation.x = u.up > 0 ? a : -a;
        m.rotation.z = (u.up > 0 ? 0 : Math.PI) + u.tw * e;
      }
    }
    return opened;
  }

  /** a point in the mouth of an open rent (ship coordinates), for the inflow */
  mouth(R, out) {
    const x = R.x0 - Math.random() * R.len * R.k;
    return out.set(x, R.yc + (Math.random() - 0.5) * 0.6, hullHalfWidth(x, R.yc) + 0.3);
  }
}

/** procedural feathered steel-scrape texture (seamless horizontally, transparent at top/bottom borders) */
function scrapeTexture() {
  const W = 1024, H = 128;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  let sd = 6109;
  const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
  // soft organic grazed steel & oxide-primer base bands (wrapped seamlessly across x = 0 / W)
  const strokeWrap = (x, y, w, h, fill) => {
    ctx.fillStyle = fill;
    for (const ox of [-W, 0, W]) if (x + ox + w >= 0 && x + ox <= W) ctx.fillRect(x + ox, y, w, h);
  };
  for (let i = 0; i < 95; i++) {
    const x = rnd() * W, y = H * (0.2 + rnd() * 0.6), w = 40 + rnd() * 140, h = 4 + rnd() * 16;
    const rust = rnd() < 0.25;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    const col = rust ? '64, 42, 34' : '58, 64, 72';
    const a = (0.25 + rnd() * 0.20).toFixed(2);
    g.addColorStop(0, `rgba(${col}, 0)`);
    g.addColorStop(0.25, `rgba(${col}, ${a})`);
    g.addColorStop(0.75, `rgba(${col}, ${a})`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    for (const ox of [-W, 0, W]) if (x + ox + w >= 0 && x + ox <= W) {
      ctx.save(); ctx.translate(ox, 0); ctx.fillStyle = g; ctx.fillRect(x, y - h / 2, w, h); ctx.restore();
    }
  }
  // fine tapering horizontal metallic score lines
  for (let i = 0; i < 240; i++) {
    const x = rnd() * W, y = H * (0.16 + rnd() * 0.68), w = 24 + rnd() * 110, h = rnd() < 0.7 ? 1 : 2;
    const dy = (rnd() - 0.5) * 3;
    const a = (0.45 + rnd() * 0.30).toFixed(2);
    for (const ox of [-W, 0, W]) if (x + ox + w >= 0 && x + ox <= W) {
      const g = ctx.createLinearGradient(x + ox, y, x + ox + w, y + dy);
      g.addColorStop(0, 'rgba(148, 158, 170, 0)');
      g.addColorStop(0.2, `rgba(148, 158, 170, ${a})`);
      g.addColorStop(0.8, `rgba(148, 158, 170, ${a})`);
      g.addColorStop(1, 'rgba(148, 158, 170, 0)');
      ctx.strokeStyle = g; ctx.lineWidth = h;
      ctx.beginPath(); ctx.moveTo(x + ox, y); ctx.lineTo(x + ox + w, y + dy); ctx.stroke();
    }
  }
  // occasional small dark seam / rivet shadows
  for (let i = 0; i < 55; i++) {
    const x = rnd() * W, y = H * (0.25 + rnd() * 0.5), w = 6 + rnd() * 22, h = 1 + rnd() * 2;
    strokeWrap(x, y, w, h, `rgba(12, 14, 16, ${(0.35 + rnd() * 0.3).toFixed(2)})`);
  }
  // organic vertical alpha feathering so top and bottom edges dissolve smoothly into the hull
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, 0, 0, H);
  mask.addColorStop(0, 'rgba(255,255,255,0)');
  mask.addColorStop(0.18, 'rgba(255,255,255,0.45)');
  mask.addColorStop(0.35, 'rgba(255,255,255,1)');
  mask.addColorStop(0.65, 'rgba(255,255,255,1)');
  mask.addColorStop(0.82, 'rgba(255,255,255,0.45)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** a torn plate (1 x 1, hinged at y 0): crumpled, curling outward towards its free edge, the edge itself ragged */
function crumpled(seed) {
  let sd = 977 + seed * 131;
  const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
  const g = new THREE.PlaneGeometry(1, 1, 6, 6).translate(0, 0.5, 0), P = g.attributes.position;
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i);
    let z = 0.32 * y * y + 0.05 * Math.sin(x * 9 + ph[0]) * y + 0.06 * Math.sin(y * 11 + x * 4 + ph[1]) * y + (rnd() - 0.5) * 0.05 * y;
    let yy = y;
    if (y > 0.99) yy = y - rnd() * 0.45;                       // ragged free edge
    if (Math.abs(x) > 0.49 && y > 0.3) yy -= rnd() * 0.15;
    z += 0.08 * Math.sin(x * 3.1 + ph[2]) * y;
    P.setXYZ(i, x * (1 - 0.15 * y * rnd()), yy, z);
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

/** the underside of the sea surface: rippling, dark, brighter in the circle straight above the camera */
function underSurface() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color(0x0a3442) }, uLit: { value: 0 } },
    side: THREE.DoubleSide, depthWrite: false, transparent: true,
    vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform float uT, uLit; uniform vec3 uCam, uCol; varying vec3 vW;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 d = vW - uCam; float r = length(d.xz), dep = max(0.5, uCam.y < vW.y ? vW.y - uCam.y : 0.5);
        float ang = atan(r, dep);                                        // angle off the vertical
        float win = 1.0 - smoothstep(0.72, 0.86, ang);                   // Snell's window (48.6 deg)
        vec2 p = vW.xz * 0.35;
        float rip = n(p + vec2(uT * 0.25, uT * 0.18)) * 0.6 + n(p * 2.3 - vec2(uT * 0.4, -uT * 0.2)) * 0.4;
        float caus = pow(1.0 - abs(rip * 2.0 - 1.0), 6.0);
        vec3 col = uCol * (0.8 + 0.5 * rip) + vec3(0.02, 0.045, 0.05) * win * (0.5 + 0.8 * caus) + vec3(0.3, 0.25, 0.18) * uLit * win * caus;
        float far = 1.0 - exp(-length(d) * 0.026);                       // into the murk
        gl_FragColor = vec4(mix(col, uCol, far), 1.0);
      }`,
  });
  m.name = 'underSurface';
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1).rotateX(-Math.PI / 2), m);
  mesh.name = 'underSurface';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 1;
  return mesh;
}
