import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { SHIP } from '../core/constants.js';
import { TIER } from '../core/tier.js';

// The iceberg (night only), a few growlers and brash ice around it, merged into one flat-shaded mesh.
// Shape: a displaced icosphere – broad fractal mass, sharp ridged crests, horizontal strata that break the steep
// faces into ledges, a wave-cut notch at the waterline. Colour per face: snow on the flat tops, glacier blue on the
// steep faces (darker in the clefts, banded with the strata), a wet darker band just above the water.

const WL = SHIP.waterline;

function hash3(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1640531535);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), fx), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), fx), fy),
    l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), fx), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), fx), fy),
    fz);
}
/** fractal noise, -0.5..0.5 */
function fbm(x, y, z, oct) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * (noise3(x * f, y * f, z * f) - 0.5); n += a; a *= 0.5; f *= 2.03; }
  return s / n * 0.5 * 2;
}
/** ridged noise: sharp crests (0..1) */
function ridged(x, y, z, oct) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(noise3(x * f, y * f, z * f) * 2 - 1); s += a * v * v; n += a; a *= 0.5; f *= 2.1; }
  return s / n;
}

/**
 * Displaced icosphere. len/wid = full extents (m), height above water (m), peaks = gaussian bumps of the top.
 * Indexed: every corner is displaced once, the faces stay closed (the material shades them flat).
 * o.cleave: number of calving planes – the berg's walls broken off flat, with sharp edges, where it calved; on those
 * faces and the other steep walls meltwater has cut vertical grooves. o.oct: octaves of the broad noise.
 */
export function bergGeometry(detail, len, wid, height, seed, peaks, o = {}) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const oct = o.oct ?? 5, strata = o.strata ?? height / 7;
  let sd = Math.floor(Math.abs(seed) * 1000) + 17;
  const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
  // the calving planes: mostly sheer walls, a few leaning back; each cuts a slice off one side above the water
  const planes = [];
  for (let k = 0; k < (o.cleave ?? 0); k++) {
    const a = rnd() * Math.PI * 2, tilt = (rnd() - 0.25) * 0.55;
    const nx = Math.cos(a) * Math.cos(tilt), ny = Math.sin(tilt), nz = Math.sin(a) * Math.cos(tilt);
    const ext = Math.abs(nx) * len * 0.5 + Math.abs(nz) * wid * 0.5;
    planes.push([nx, ny, nz, ext * (0.55 + rnd() * 0.3) + Math.max(0, ny) * height * 0.6]);
  }
  const cut = new Float32Array(p.count);
  const big = Math.min(1, height / 12); // (the grooves and fine relief only on the big bergs)
  for (let i = 0; i < p.count; i++) {
    const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i);
    const n = fbm(ux * 1.9 + seed, uy * 1.9, uz * 1.9, oct);
    const r = ridged(ux * 3.1 + seed * 0.7, uy * 3.1 + 11, uz * 3.1, Math.max(2, oct - 1));
    const rad = (1 + 0.5 * n + 0.18 * (r - 0.5)) * (1 - 0.32 * Math.max(uy, 0) ** 2) * (1 + (o.belly ?? 0) * Math.sin(Math.max(-uy, 0) * Math.PI));
    let y;
    if (uy > 0) {
      let prof = 0.42;
      for (const k of peaks) prof += k.h * Math.exp(-(((ux - k.x) / k.sx) ** 2 + ((uz - k.z) / k.sz) ** 2));
      y = Math.pow(uy, 0.42) * height * prof * (0.85 + 0.55 * r + 0.3 * n); // (steep walls rising straight from the sea)
      if (strata > 0.5) { const q = y / strata, f = q - Math.floor(q); y = (Math.floor(q) + Math.pow(f, 2.6)) * strata * 0.45 + y * 0.55; }
      if (y < 1.6) y *= 0.9;
    } else {
      y = uy * height * 0.42 * (o.deep ?? 1) * (1 + 0.3 * n);
    }
    const notch = uy > 0 && uy < 0.12 ? 0.9 : 1;
    let x = ux * len * 0.5 * rad * notch, z = uz * wid * 0.5 * rad * notch;
    // calving: whatever lies beyond a plane is gone (above the water only: the foot below stays, a ram under the sea)
    const above = THREE.MathUtils.smoothstep(y, 0.2, 2.5);
    for (const [nx, ny, nz, d] of planes) {
      const s = (nx * x + ny * y + nz * z - d) * above;
      if (s > 0) {
        x -= nx * s; y -= ny * s; z -= nz * s;
        // the fresh face: not glass-smooth – grooves running down it, a little relief
        const gr = ridged(x * 0.32 + seed, y * 0.06, z * 0.32, 3) * 0.35 * big + fbm(x * 0.5, y * 0.5, z * 0.5, 2) * 0.15 * big;
        x -= nx * gr; z -= nz * gr;
        cut[i] = 1;
      }
    }
    // meltwater grooves on the steep walls, fine crust on everything (the close-ups at the ship's side)
    if (y > 0.8 && big > 0.2) {
      const hl = Math.hypot(x, z) || 1, gv = ridged(x * 0.22 + 3, y * 0.045, z * 0.22, 3) * 0.45 * big * THREE.MathUtils.smoothstep(y, 0.8, 4);
      x -= (x / hl) * gv; z -= (z / hl) * gv;
    }
    if (o.fine) { const fx = fbm(x * 0.7 + 5, y * 0.7, z * 0.7, 3) * o.fine; x += fx; y += fx * 0.6 * above; z -= fx; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  colourise(g, seed, strata, cut);
  return g;
}

// value noise in 3D for the fine surface of the ice (fragment shader)
const ICE_NOISE = /* glsl */ `
float iceH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float iceV(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(iceH(i), iceH(i + vec3(1, 0, 0)), f.x), mix(iceH(i + vec3(0, 1, 0)), iceH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(iceH(i + vec3(0, 0, 1)), iceH(i + vec3(1, 0, 1)), f.x), mix(iceH(i + vec3(0, 1, 1)), iceH(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float iceFbm(vec3 p) { return 0.5 * iceV(p) + 0.3 * iceV(p * 2.03 + 3.1) + 0.2 * iceV(p * 4.1 + 7.7); }
`;

const SNOW = new THREE.Color(1.0, 1.0, 1.0), OLD = new THREE.Color(0.8, 0.85, 0.9), FRESH = new THREE.Color(0.7, 0.79, 0.88);
const DEEP = new THREE.Color(0.4, 0.51, 0.62), DIRT = new THREE.Color(0.26, 0.28, 0.3);
const WET = new THREE.Color(0.2, 0.36, 0.45), UNDER = new THREE.Color(0.14, 0.42, 0.5), _c = new THREE.Color();
/**
 * colour per corner: snow on the ledges and tops, weathered grey-white on the old walls, the calving faces glacier blue
 * (deep blue in their clefts), a dark streak of moraine through the ice, wet and dark just above the water
 */
function colourise(g, seed, strata, cut) {
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i);
    const v = noise3(x * 0.21 + seed, y * 0.35, z * 0.21);
    const band = strata > 0.5 ? 0.5 + 0.5 * Math.sin((y / strata) * Math.PI * 2 + v * 2.5) : 0.5;
    if (y < -0.05) _c.copy(UNDER);
    else if (y < 1.5) _c.copy(WET).lerp(cut[i] ? FRESH : OLD, (y / 1.5) ** 2 * 0.45);
    else {
      const flat = THREE.MathUtils.smoothstep(ny, 0.55, 0.85);
      if (cut[i]) _c.copy(FRESH).lerp(DEEP, Math.max(0, 0.55 - v) * 1.1);
      else _c.copy(OLD).lerp(DEEP, Math.max(0, (0.45 - v) * 0.9) + 0.18 * band);
      const streak = Math.abs(y * 0.9 + x * 0.16 - z * 0.08 - 9 - Math.sin(x * 0.07 + seed) * 3);
      if (strata > 0.5) _c.lerp(DIRT, THREE.MathUtils.smoothstep(1.1, 0.2, streak) * 0.6 * (1 - flat));
      _c.lerp(SNOW, flat * (0.8 + 0.2 * v));
    }
    const k = 0.94 + 0.12 * noise3(x * 1.3, y * 1.3, z * 1.3);
    col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/** small loose pieces: brash ice and bergy bits round the berg (more on its lee side) */
function brash(cx, cz, rot, count, rnd) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, d = 38 + Math.pow(rnd(), 0.7) * 95, lee = 1 + 0.8 * Math.max(0, Math.cos(a - rot - 2.4));
    const x = cx + Math.cos(a) * d * lee, z = cz + Math.sin(a) * d * lee * 0.8;
    const s = 0.35 + Math.pow(rnd(), 3) * 3.2;
    const gg = bergGeometry(s > 1.6 ? 2 : 1, s * 2.2, s * (1.2 + rnd()), s * (0.25 + rnd() * 0.5), i * 1.37, [{ x: 0, z: 0, sx: 0.7, sz: 0.7, h: 0.6 }], { oct: 2, strata: 0 });
    gg.rotateY(rnd() * 6.28);
    gg.translate(x, WL - 0.12 - s * 0.05, z);
    parts.push(gg);
  }
  return parts;
}

export function createIceberg() {
  const f = TIER.fine ?? 3, parts = [];
  const D = [18, 28, 56, 72][f] ?? 56; // (indexed: about 10 (D+1)^2 corners – the close-ups at the ship's side want the fine ones)
  // the main berg: about 120 m long, 25 m high, with a sharp peak (survivors compared it to the Rock of Gibraltar)
  const main = bergGeometry(D, 120, 62, 25, 3.1, [
    { x: 0.32, z: 0.05, sx: 0.28, sz: 0.55, h: 0.78 },
    { x: 0.18, z: -0.1, sx: 0.1, sz: 0.16, h: 0.35 },
    { x: -0.5, z: 0.2, sx: 0.22, sz: 0.5, h: 0.42 },
    { x: -0.05, z: -0.4, sx: 0.25, sz: 0.3, h: 0.22 },
    { x: 0.6, z: 0.3, sx: 0.12, sz: 0.2, h: 0.25 },
  ], { oct: f >= 2 ? 7 : 5, deep: 2.6, belly: 0.3, cleave: 9, fine: f >= 2 ? 0.12 : 0 }); // (most of it under water: a broad, deep foot)
  main.rotateY(0.45);
  main.translate(520, WL - 0.3, 140);
  parts.push(main);
  // the near face of the berg where it can touch a hull (above the water, up to C deck): per metre along x and 1.5 m
  // of height the point nearest the ship – the film (app/sinking.js) slides the berg along the plating with it
  const bins = new Map(), MP = main.attributes.position;
  for (let i = 0; i < MP.count; i++) {
    const y = MP.getY(i);
    if (y < WL + 0.4 || y > SHIP.waterline + 9.2) continue;
    const dx = MP.getX(i) - 520, dz = MP.getZ(i) - 140;
    if (dz > 0) continue;
    const key = Math.round(dx) * 100 + Math.round(y / 1.5);
    const b = bins.get(key);
    if (!b || dz < b[2]) bins.set(key, [dx, y, dz]);
  }
  const profile = new Float32Array([...bins.values()].flat());
  // a height map of the main berg (2 m cells, in its own coordinates, one cell grown all round): the film keeps its
  // cameras out of the ice with it
  const HX0 = 520 - 110, HZ0 = 140 - 110, HN = 110, hts = new Float32Array(HN * HN).fill(-1e9);
  for (let i = 0; i < MP.count; i++) {
    const ci = Math.floor((MP.getX(i) - HX0) / 2), cj = Math.floor((MP.getZ(i) - HZ0) / 2), y = MP.getY(i);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const I = ci + a, J = cj + b;
      if (I >= 0 && J >= 0 && I < HN && J < HN && y > hts[J * HN + I]) hts[J * HN + I] = y;
    }
  }
  const growlers = [
    [432, 96, 9, 6, 2.4, 0.4], [468, 196, 6, 4, 1.5, 1.9], [588, 92, 12, 7, 3.0, 2.7],
    [392, 158, 5, 4, 1.2, 0.9], [610, 214, 8, 5, 2.0, 5.2], [455, 118, 4, 3, 0.9, 3.3], [560, 205, 7, 5, 1.6, 4.1],
  ];
  for (const [x, z, len, wid, h, rot] of growlers) {
    const gg = bergGeometry(f >= 2 ? 6 : 4, len, wid, h, x * 0.37, [{ x: 0.1, z: 0, sx: 0.6, sz: 0.6, h: 0.7 }], { oct: 3, strata: h > 2 ? 1 : 0, cleave: 3 });
    gg.rotateY(rot);
    gg.translate(x, WL - 0.15, z);
    parts.push(gg);
  }
  let seed = 12345;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  parts.push(...brash(520, 140, 0.45, [30, 50, 80, 110][f] ?? 80, rnd));
  const geometry = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  const material = new THREE.MeshStandardMaterial({
    name: 'ice', color: 0xffffff, vertexColors: true, roughness: 0.42, metalness: 0, flatShading: false,
    emissive: 0x0b1420, emissiveIntensity: 1, transparent: true, opacity: 0,
  });
  // the faint glow of the ice in the starlight follows its colour: the snow stands out pale against the blue walls.
  // Close up the faces get a grain of their own (in the berg's own coordinates, so it stays put as the berg moves):
  // fissures darker and bluer, a crusted, rippled surface that catches the light facet by facet.
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vBergP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBergP = position;');
    sh.fragmentShader = 'varying vec3 vBergP;\n' + ICE_NOISE + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  float iceN = iceFbm(vBergP * 0.45), iceF = iceFbm(vBergP * 2.3 + 7.0);
  float crev = smoothstep(0.08, 0.0, abs(iceFbm(vBergP * vec3(0.9, 0.25, 0.9)) - 0.5) - 0.015);
  float runl = smoothstep(0.62, 0.9, iceFbm(vBergP * vec3(1.6, 0.12, 1.6)));       // meltwater runnels, down the walls
  diffuseColor.rgb *= 0.86 + 0.22 * iceN + 0.1 * iceF - 0.14 * runl;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.18, 0.27, 0.36), crev * 0.45);
  float iceH0 = vBergP.y - ${(WL - 0.3).toFixed(2)};                                  // height above the sea
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.7, 0.8), (1.0 - smoothstep(0.0, 1.8, iceH0)) * 0.6); // wet`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(0.1, roughnessFactor, smoothstep(0.2, 2.0, iceH0)) * (0.7 + 0.5 * iceF) * (1.0 - 0.35 * runl);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 q = vBergP * 1.7, e = vec3(0.35, 0.0, 0.0);
    vec3 gN = vec3(iceFbm(q + e.xyy) - iceFbm(q - e.xyy), iceFbm(q + e.yxy) - iceFbm(q - e.yxy), iceFbm(q + e.yyx) - iceFbm(q - e.yyx));
    normal = normalize(normal - (viewMatrix * vec4(gN, 0.0)).xyz * 0.9);
  }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance *= vColor.rgb * vColor.rgb * 1.8;
  {
    vec3 vd = normalize(vViewPosition);
    // the light the ice lets through at its thin edges: a cold blue rim
    totalEmissiveRadiance += vec3(0.04, 0.12, 0.22) * pow(1.0 - abs(dot(normal, vd)), 4.0) * 0.25;
    // crystals glinting as the eye moves
    float gl = step(0.992, iceH(floor(vBergP * 7.0))) * step(0.9, fract(dot(vBergP, vec3(3.1, 1.7, 2.3)) * 0.2 + dot(vd, vec3(2.7, 3.3, 1.9))));
    totalEmissiveRadiance += vec3(0.6, 0.8, 1.0) * gl * 0.25;
  }`);
  };
  material.customProgramCacheKey = () => 'iceberg3';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'iceberg';
  // the swell breaking white along the foot of the main berg: a ring following its outline at the waterline
  const NA = 96, rad = new Float32Array(NA);
  for (let i = 0; i < MP.count; i++) {
    if (Math.abs(MP.getY(i) - WL) > 1.2) continue;
    const dx = MP.getX(i) - 520, dz = MP.getZ(i) - 140, a = Math.floor((((Math.atan2(dz, dx) / (Math.PI * 2)) + 1) % 1) * NA) % NA;
    rad[a] = Math.max(rad[a], Math.hypot(dx, dz));
  }
  for (let k = 0; k < 3; k++) for (let a = 0; a < NA; a++) if (!rad[a]) rad[a] = Math.max(rad[(a + NA - 1) % NA], rad[(a + 1) % NA]);
  const rp = [], ru = [];
  for (let a = 0; a <= NA; a++) {
    const ang = (a / NA) * Math.PI * 2, r = rad[a % NA] || 30;
    for (const [o, u] of [[-0.6, 0], [3.2, 1]]) { rp.push(520 + Math.cos(ang) * (r + o), WL + 0.06, 140 + Math.sin(ang) * (r + o)); ru.push((a / NA) * 24, u); }
  }
  const ri = [];
  for (let a = 0; a < NA; a++) { const i = a * 2; ri.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2));
  rg.setIndex(ri);
  const surfU = { uT: { value: 0 }, uK: { value: 0 } };
  const surf = new THREE.Mesh(rg, new THREE.ShaderMaterial({
    name: 'bergSurf', uniforms: surfU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uT, uK;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float w = n(vec2(vU.x * 3.0 + uT * 0.3, vU.y * 4.0 - uT * 0.8)) * 0.6 + n(vec2(vU.x * 9.0 - uT * 0.5, vU.y * 9.0)) * 0.4;
        float edge = (1.0 - smoothstep(0.0, 1.0, vU.y)) * smoothstep(0.0, 0.12, vU.y + 0.05);
        float a = smoothstep(0.45, 0.8, w) * edge * uK;
        gl_FragColor = vec4(vec3(0.62, 0.7, 0.76), a * 0.55);
      }`,
  }));
  surf.name = 'bergSurf';
  surf.frustumCulled = false;
  surf.renderOrder = 3;
  mesh.add(surf);
  mesh.visible = false;
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.noMerge = true;
  return {
    mesh,
    profile,
    /** top of the berg (m) at the world point x, z; -1e9 where there is no ice */
    heightAt(x, z) {
      const I = Math.floor((x - mesh.position.x - HX0) / 2), J = Math.floor((z - mesh.position.z - HZ0) / 2);
      return I >= 0 && J >= 0 && I < HN && J < HN ? hts[J * HN + I] : -1e9;
    },
    update(n) {
      mesh.visible = n > 0.01;
      material.opacity = n;
      surfU.uT.value = performance.now() / 1000;
      surfU.uK.value = n;
    },
  };
}
