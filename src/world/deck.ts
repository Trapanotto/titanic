/** The ship from outside and all open decks. */
import * as T from 'three'
import type { Builder } from '../core/kit.ts'
import type { World, Zone } from '../core/world.ts'
import { BOAT, DECK, FUNNEL, FUNNELS, PROM, ROOM } from '../core/plan.ts'
import { AFT, POOP, SECTIONS, WELL, FC, BREAK, deckEdge, hullCentre, hullSide, wreckage, type Section } from './deckhull.ts'
import { BOATS, HEAD, HOOK, PIVOT, SLACK, SWUNG, aerial, arms, davitArm, davitBase, funnel, gear, head, lifeboat, mast, type Boat, type Gear } from './deckgear.ts'
import { DOOR, HOUSES, LADDER, RADIO, boatDeck, bridgeShell, dome, houses, sides, windows } from './deckhouse.ts'
import { FCY, STEP, aftEnd, edge, foreEnd } from './deckends.ts'
import { brass, C, both, clamp, patchPane, power, rail, span } from './deckkit.ts'

export { BOATS, BREAK, SECTIONS, type Boat }

const BD = DECK.boat, AD = DECK.a
const inside = (s: Section, x: number) => x >= s[1] && x < s[2]

// ---- davits and falls that move ----------------------------------------------------
interface Moving { swing: number; drop: number }
const state: Moving[] = BOATS.map(o => ({ swing: o.cutter ? 1 : 0, drop: 0 }))
let dirty = true
const keelAt = (o: Boat, m: Moving) => { const c = o.cutter ? 1 : 0; return o.y + head(m.swing * SWUNG).y - head(c * SWUNG).y - SLACK * (m.swing - c) - m.drop }
/**
 * Swing out and lower one of the boats 1..8. swing 0 = on its chocks, 1 = outboard;
 * drop = metres paid out through the falls. Moves boat, davits and ropes together.
 */
export function launch(world: World, n: number, swing: number, drop = 0) {
  const o = BOATS.find(q => q.n === n), g = world.part('boat' + n)
  if (!o || !g) return
  const m = state[BOATS.indexOf(o)]
  m.swing = swing; m.drop = drop; dirty = true
  const h = head(swing * SWUNG)
  g.position.set(o.x, keelAt(o, m), o.side * (PIVOT.z + h.z))
}
/** All boats back to their places. */
export function resetBoats(world: World) { for (const o of BOATS) if (o.name) launch(world, o.n, o.cutter ? 1 : 0) }

let armMesh: T.InstancedMesh[] = [], ropes: T.InstancedMesh | null = null, smoke: T.Mesh | null = null
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(1, 1, 1)
function placeDavits() {
  let i = 0, r = 0
  for (let k = 0; k < 8; k++) {
    const o = BOATS[k], m = state[k], a = m.swing * SWUNG, h = head(a)
    for (const e of [-1, 1]) {
      const x = o.x + e * arms(o)
      // Half a turn instead of mirroring keeps the winding intact.
      Q.setFromEuler(E.set(a, o.side > 0 ? 0 : Math.PI, 0, 'YXZ'))
      M.compose(V.set(x, BD + PIVOT.y, o.side * PIVOT.z), Q, S.set(1, 1, 1))
      for (const q of armMesh) q.setMatrixAt(i, M)
      i++
      const top = BD + PIVOT.y + h.y - 0.1, hook = keelAt(o, m) + HOOK
      for (const d of [-0.055, 0.055]) {
        M.compose(V.set(x + d, hook, o.side * (PIVOT.z + h.z)), Q.identity(), S.set(1, Math.max(0.05, top - hook), 1))
        ropes!.setMatrixAt(r++, M)
      }
    }
  }
  for (const q of [...armMesh, ropes!]) { q.instanceMatrix.needsUpdate = true; q.computeBoundingSphere() }
  dirty = false
}

// ---- funnel smoke -------------------------------------------------------------------
function makeSmoke(tier: number) {
  const per = [10, 13, 18, 24][tier], g = new T.InstancedBufferGeometry(), o = new Float32Array(per * 3 * 4)
  const quad = new T.PlaneGeometry(1, 1)
  g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv)
  for (let f = 0; f < 3; f++) for (let i = 0; i < per; i++) o.set([FUNNELS[f] - (FUNNEL.top - BD) * Math.tan(FUNNEL.rake), FUNNEL.top - 0.6, f, (i + f * 0.37) / per], (f * per + i) * 4)
  g.setAttribute('o', new T.InstancedBufferAttribute(o, 4))
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, tint: { value: new T.Color() }, k: { value: 1 } },
    vertexShader: `attribute vec4 o; uniform float t; varying vec2 vU; varying float vA, vS;
      void main(){ float s=fract(sin(o.w*91.7+o.z*17.3)*437.5), a=fract(o.w+t*.034); vA=smoothstep(0.,.05,a)*pow(1.-a,1.5); vS=s;
      vec3 p=vec3(o.x-pow(a,1.3)*100.,o.y+2.+22.*(1.-exp(-a*2.4)),(s-.5)*18.*a+sin(t*.2+a*7.+o.z*2.)*2.5*a);
      vec4 v=viewMatrix*modelMatrix*vec4(p,1.); float r=6.+a*29., c=cos(s*6.+a*2.), n=sin(s*6.+a*2.);
      v.xy+=mat2(c,n,-n,c)*position.xy*r; vU=uv; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform vec3 tint; uniform float k; varying vec2 vU; varying float vA, vS;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
      void main(){ vec2 q=vU-.5; float d=length(q)*2.; vec2 u=vU*3.5+vS*40.; float w=n(u)*.65+n(u*2.3)*.35;
      float a=smoothstep(1.,.15,d+(w-.5)*.75)*vA*k; if(a<.004) discard;
      gl_FragColor=vec4(tint*(.7+.6*w+.25*q.y),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  })
  const s = new T.Mesh(g, m)
  s.frustumCulled = false; s.renderOrder = 4; s.name = 'smoke'
  return s
}
const SMOKE = { day: [0.2, 0.19, 0.18, 0.6], dusk: [0.085, 0.062, 0.058, 0.66], night: [0.012, 0.013, 0.018, 0.6] } as const

// ---- boat deck fittings --------------------------------------------------------------
function fittings(b: Builder, s: Section, g: Gear) {
  const t = b.q.tier
  const put = (p: keyof Gear, x: number, y: number, z: number, ry = 0, k = 1) => { if (inside(s, x)) { b.stamp(g[p], x, y, z, ry, k); b.stamp(g[p], x, y, -z, -ry, k) } }
  const one = (p: keyof Gear, x: number, y: number, z: number, ry = 0, k = 1) => { if (inside(s, x)) b.stamp(g[p], x, y, z, ry, k) }
  // Roofs: heights follow HOUSES.
  const R1 = BD + 2.91, R2 = BD + 3.31, R3 = BD + 3.01, RL = BD + 1.78
  put('cowl', 57.6, R1, 4.6, 0.2, 1.05); put('cowl', 54.4, R1, 5.3, -0.2); put('cowl', 44.6, R1, 5.2, 0.3, 1.1); put('mush', 52, R1, 2.2)
  one('collapsible', 56.2, BD + 0.02, 12.2)
  one('collapsible', 50.6, R1, 5.5, 0, 0.92); one('collapsible', 50.6, R1, -5.5, 0, 0.92)
  one('sky', 56, R1, 0); one('sky', 53.6, R1, 0)
  put('fan', 31.8, R2, 5.2); one('fan', 41.4, R2, 0, Math.PI / 2); put('mush', 40.6, R2, 5.6)
  put('cowl', 28.4, R3, 5.4, 0.25, 1.2); put('cowl', 22.6, R3, 5.2, -0.1, 1.2); put('mush', 21.9, R3, 1.6)
  one('sky', 19, RL, 0, 0, 1.2); one('sky', 7.2, RL, 0, 0, 1.2); put('mush', 17, RL, 6.6); put('fan', 5.2, RL, 6.2); put('mush', 9.6, RL, 6.9)
  put('cowl', -3.4, BD + 2.66, 3.4, 0.15, 1.15); put('cowl', 2.6, BD + 2.66, 4, -0.2)
  put('fan', -7.6, BD, 3.6); put('cowl', -8, BD, 1.2, 0, 1.3)
  for (const x of [-15.6, -13.2, -10.9]) one('sky', x, BD + 1.31, 0, 0, 1)
  put('cowl', -18.6, BD, 2.6, 0.1, 1.45)
  put('cowl', -29, BD + 2.66, 3.6, 0.2, 1.1); put('cowl', -31.8, BD, 3, 0, 1.4); put('fan', -31.8, BD, 5.8)
  for (const x of [-44, -41.4, -36, -38.7]) one('sky', x, BD + 1.56, 0, 0, 1.15)
  put('mush', -40, BD + 1.56, 4.6); put('fan', -48.4, BD, 3.8); put('cowl', -48.2, BD, 1.2, 0.3, 1.3)
  put('cowl', -52, BD + 2.76, 3.6); put('mush', -60, BD + 2.76, 3); one('sky', -56, BD + 2.76, 0, 0, 1.2)
  // Benches face the sea.
  for (const x of [18.6, 15.8, 12.4, 9.6, 5.8]) put('bench', x, BD, 9.85)
  for (const x of [1, -2.6]) put('bench', x, BD, 5.6)
  for (const x of [-37, -40.4, -43.4]) put('bench', x, BD, 6.9)
  for (const x of [27.7, 53.4]) put('bench', x, BD, 7.75)
  for (const x of [17, 11, 0, -12]) put('raft', x, BD, 12.9)
  for (const x of [13.8, 12.6, 7.8, 6.6, -5, -6.2]) if (t || x > 7) put('chair', x, BD, 11.6, 0.04 * x)
  if (s[0] === 'stern') { const p = b.proto(() => lifeboat(b, 9.14, 2.75, 1.2, false)); for (const o of BOATS) if (!o.name) b.stamp(p, o.x, o.y, o.z) }
  both(b, () => {
    for (const x of [44.3, 22.3, -4.8, -52.9, 59.2]) if (inside(s, x)) b.stamp(g.buoy, x, BD + 1.35, (HOUSES.find(h => x > h.x0 && x < h.x1)?.half ?? 5) + 0.02)
    // Boats with their davits, chocks and gripes.
    for (const o of BOATS) {
      if (o.side < 0 || !inside(s, o.x)) continue
      for (const e of [-1, 1]) {
        b.at(o.x + e * arms(o), BD, PIVOT.z, () => davitBase(b))
        if (!o.name) {
          b.at(o.x + e * arms(o), BD + PIVOT.y, PIVOT.z, () => davitArm(b))
          b.use('deck/canvas', C.rope); for (const d of [-0.055, 0.055]) b.rod([o.x + e * arms(o) + d, o.y + HOOK, o.z], [o.x + e * arms(o) + d, BD + PIVOT.y + HEAD.y - 0.1, o.z], 0.016, 3)
        }
        if (!o.cutter) b.at(o.x + e * 2.1, BD, o.z, () => { b.use('deck/wood', 0x6b5138).prism([[-0.62, 0], [0.62, 0], [0.62, 0.14], [0.5, 0.52], [0.3, 0.44], [0, 0.42], [-0.3, 0.44], [-0.5, 0.52], [-0.62, 0.14]], 0.12, -0.06) }, Math.PI / 2)
      }
    }
    // Rails: closed amidships, short pieces between the boats.
    const Z = 13.86, a = Math.max(s[1], BOAT.x0), c = Math.min(s[2], BOAT.x1)
    for (const [p, q] of [[61.4, 66], [51.6, 51.9], [-21.8, 20.8], [-66, -62.8]] as const) { const u = Math.max(p, a), v = Math.min(q, c); if (v - u > 0.2) rail(b, [[u, Z], [v, Z]], BD, { cap: q > 20 && p < 0 }) }
    // Low chain rail outboard of the boats.
    for (const [p, q] of [[20.8, 61.4], [-62.8, -21.8]] as const) { const u = Math.max(p, a), v = Math.min(q, c); if (v > u) rail(b, [[u, 13.98], [v, 13.98]], BD, { bars: 2, h: 0.86 }) }
  })
  // Raised platform with the standard compass amidships.
  if (inside(s, 13.2)) {
    const x = 13.2, y = BD + 1.78
    b.use('deck/wood', C.teak).box(x - 1.9, x + 1.9, y + 1.9, y + 2.0, -1.7, 1.7); b.use('paint', C.white)
    for (const q of [-1.7, 1.7]) for (const z of [-1.5, 1.5]) b.rod([x + q, y, z], [x + q, y + 1.9, z], 0.05, 5)
    rail(b, [[x - 1.8, -1.6], [x + 1.8, -1.6], [x + 1.8, 1.6], [x - 1.8, 1.6], [x - 1.8, -1.6]], y + 2, { bars: 3 })
    brass(b).at(x, y + 2, 0, () => b.lathe([[0.26, 0], [0.2, 0.15], [0.17, 0.85], [0.26, 0.95], [0.25, 1.1], [0.14, 1.32], [0.01, 1.36]], b.seg(14, 8)))
  }
  if (s[0] === 'stern') rail(b, [[BOAT.x0 + 0.1, -13.86], [BOAT.x0 + 0.1, 13.86]], BD, { cap: true })
}

// ---- collision ----------------------------------------------------------------------
function collide(b: Builder) {
  const f = (x0: number, x1: number, z0: number, z1: number, y0: number, y1 = y0) => b.floor(x0, x1, z0, z1, y0, y1)
  for (const s of [1, -1]) {
    const band = (x0: number, x1: number, z0: number, z1: number, y0: number, y1 = y0) => f(x0, x1, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1), y0, y1)
    // Boat deck beside the houses; the staircase and the cabins keep their own floors.
    band(BOAT.x0, BOAT.x1, 7.2, 14, BD)
    b.wall(BOAT.x0, s * 13.84, 66.4, s * 13.84, BD, BD + 1.6)
    for (const h of HOUSES) {
      const gaps = h.x0 < DOOR[0] && h.x1 > DOOR[1] ? [DOOR] : s < 0 && h.x0 < RADIO[0] && h.x1 > RADIO[1] ? [RADIO] : []
      let x: number = h.x0
      const w = (a: number, c: number) => b.solid(a, c, BD, BD + h.h, Math.min(s * (h.half - 0.12), s * h.half), Math.max(s * (h.half - 0.12), s * h.half))
      for (const g of gaps) { w(x, g[0]); x = g[1] }
      w(x, h.x1)
    }
    for (const o of BOATS) if (o.side === s && !o.cutter) b.solid(o.x - 4.6, o.x + 4.6, BD, BD + 2, s > 0 ? 10.95 : -14, s > 0 ? 14 : -10.95)
    b.solid(52.6, 59.8, BD, BD + 0.9, s > 0 ? 11.1 : -13.3, s > 0 ? 13.3 : -11.1)
    for (const x of [18.6, 15.8, 12.4, 9.6, 5.8]) b.solid(x - 0.9, x + 0.9, BD, BD + 0.9, s > 0 ? 9.4 : -10.1, s > 0 ? 10.1 : -9.4)
    for (const x of [27.7, 53.4]) b.solid(x - 0.9, x + 0.9, BD, BD + 0.9, s > 0 ? 7.3 : -8, s > 0 ? 8 : -7.3)
    for (const [x, z] of [[1, 5.6], [-2.6, 5.6], [-37, 6.9], [-40.4, 6.9], [-43.4, 6.9]]) b.solid(x - 0.9, x + 0.9, BD, BD + 0.9, s * z - 0.4, s * z + 0.3)
    // Promenade.
    band(PROM.x0, 71, 9.4, 14, AD)
    b.wall(PROM.x0, s * 13.88, 71, s * 13.88, AD, AD + 2)
    b.solid(-78, DOOR[0], AD, AD + 2.8, s > 0 ? 9.2 : -9.42, s > 0 ? 9.42 : -9.2); b.solid(DOOR[1], 66, AD, AD + 2.8, s > 0 ? 9.2 : -9.42, s > 0 ? 9.42 : -9.2)
    band(DOOR[0], DOOR[1], 7.1, 9.5, AD)
    for (const x of DOOR) b.wall(x, s * 7.2, x, s * 9.4, AD, AD + 2.4)
    // Outside stairs to the well and on to the forecastle.
    const L = LADDER, z0 = Math.min(s * L.z0, s * L.z1), z1 = Math.max(s * L.z0, s * L.z1)
    f(71, L.x1, z0, z1, AD, WELL)
    for (const z of [L.z0, L.z1]) b.wall(71, s * z, L.x1, s * z, WELL, AD + 1.6)
    b.solid(71.4, 75.8, WELL, WELL + 1.1, z0, z1)
    f(STEP.x0, FC, Math.min(s * STEP.z0, s * STEP.z1), Math.max(s * STEP.z0, s * STEP.z1), WELL, FCY(FC))
    for (const z of [STEP.z0, STEP.z1]) b.wall(STEP.x0, s * z, FC, s * z, WELL, FCY(FC) + 1.3)
    b.solid(82.4, FC, WELL, WELL + 1, Math.min(s * STEP.z0, s * STEP.z1), Math.max(s * STEP.z0, s * STEP.z1))
    b.wall(71, s * 13.86, FC, s * 13.86, WELL, WELL + 2.8)
    b.wall(FC, s * STEP.z1, FC, s * 14, WELL, FCY(FC) + 1.2)
    // Forecastle edge.
    const p = edge(FC, 131.8, s, 0.16)
    for (let i = 0; i < p.length - 1; i++) b.wall(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], FCY(p[i][0]) - 0.6, FCY(p[i][0]) + 1.5)
    b.wall(106.8, 0, 102.6, s * 9.4, FCY(104) - 0.3, FCY(104) + 1.2)
    const box = (x: number, z: number, hx: number, hz: number, y: number, h = 1.1) => b.solid(x - hx, x + hx, y, y + h, s * z - hz, s * z + hz)
    // Cowls and fans between the houses, deck chairs.
    for (const [x, z, r] of [[-7.6, 3.6, 0.75], [-8, 1.2, 0.65], [-18.6, 2.6, 0.7], [-31.8, 3, 0.7], [-31.8, 5.8, 0.75], [-48.4, 3.8, 0.75], [-48.2, 1.2, 0.65]]) box(x, z, r, r, BD, 2.4)
    for (const x of [13.8, 12.6, 7.8, 6.6, -5, -6.2]) if (b.q.tier || x > 7) box(x, 11.75, 0.3, 0.75, BD, 0.8)
    box(81.6, 4.6, 0.7, 0.7, WELL, 3); box(80.7, 1.6, 0.9, 1.3, WELL)
    box(117.6, 5, 0.6, 0.6, FCY(117.6)); box(109.4, 6.6, 0.6, 0.6, FCY(109.4)); box(114, 1.9, 0.8, 0.8, FCY(114)); box(110.5, 1.9, 0.75, 0.6, FCY(110.5)); box(122.4, 2.35, 0.8, 0.6, FCY(122.4), 0.9)
    box(92.6, 2.6, 0.9, 1.4, FCY(92.6)); box(89.2, 3.4, 0.9, 1.4, FCY(89.2)); box(101.4, 4.6, 0.5, 0.5, FCY(101.4), 2); box(87.6, 6.2, 0.55, 0.55, FCY(87.6), 2); box(96, 12.2, 0.75, 0.35, FCY(96), 0.7)
    // Bell, mushroom vents and bollards.
    box(104.9, 0, 0.15, 0.4, FCY(104.9), 1.5); for (const [x, z] of [[107.8, 3.4], [99.6, 7.6]]) box(x, z, 0.35, 0.35, FCY(x), 1); for (const z of [6.6, 9.6]) box(72.2, z, 0.35, 0.35, WELL, 1)
    box(113, 8.6, 0.75, 0.35, FCY(113), 0.7); box(124.6, 3.7, 0.65, 0.5, FCY(124.6), 0.7); box(75.5, 13.2, 0.75, 0.3, WELL, 0.7)
  }
  b.wall(71, -LADDER.z0, 71, LADDER.z0, WELL, AD + 2); for (const s of [1, -1]) b.wall(71, s * LADDER.z1, 71, s * 14, WELL, AD + 2)
  b.wall(66.02, -9.4, 66.02, 9.4, AD, AD + 2.6); b.wall(PROM.x0 + 0.1, -14, PROM.x0 + 0.1, 14, AD, AD + 1.5); b.wall(-78, -9.4, -78, 9.4, AD, AD + 2.6)
  b.wall(BOAT.x0 + 0.1, -14, BOAT.x0 + 0.1, 14, BD, BD + 1.5)
  b.wall(FC, -STEP.z0, FC, STEP.z0, WELL, FCY(FC) + 1.2)
  f(66, 71, -9.4, 9.4, AD); f(PROM.x0, -78, -9.4, 9.4, AD)
  // Open spaces of the boat deck between the houses.
  for (const [a, c] of [[BOAT.x0, -62], [-62, -46], [-50.5, -20], [-33.5, -5.6], [-21.2, 3.5]]) f(a, c, -7.3, 7.3, BD)
  for (const h of HOUSES) for (const x of [h.x0, h.x1]) if (h.x1 < 5) b.wall(x, -h.half, x, h.half, BD, BD + h.h)
  b.wall(3.4, -9.3, 3.4, 9.3, BD, BD + 1.7); b.wall(21.4, 7.3, 21.4, 9.3, BD, BD + 1.7); b.wall(21.4, -7.3, 21.4, -9.3, BD, BD + 1.7)
  // Front of the wheelhouse row, where the side deck widens round the officers' house.
  b.wall(60.3, 6.1, 60.3, 7.35, BD, BD + 2.8); b.wall(60.3, -6.1, 60.3, -7.35, BD, BD + 2.8)
  f(60.3, BOAT.x1, 5.9, 7.3, BD); f(60.3, BOAT.x1, -7.3, -5.9, BD)
  // Crow's nest.
  f(85.7, 87.3, -0.75, 0.75, 27.65); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, c = a + 0.7854; b.wall(86.5 + Math.cos(a) * 0.8, Math.sin(a) * 0.8, 86.5 + Math.cos(c) * 0.8, Math.sin(c) * 0.8, 27.4, 29) }
  // After well and poop.
  f(POOP, AFT, -13.8, 13.8, WELL); b.wall(AFT, -14, AFT, 14, WELL, WELL + 3); b.wall(POOP, -14, POOP, 14, WELL, FCY(POOP) + 1.2)
  for (const s of [1, -1]) b.wall(POOP, s * 13.7, AFT, s * 13.7, WELL, WELL + 2.6)
  b.solid(-92.1, -88.5, WELL, WELL + 0.95, -2.7, 2.7); b.solid(-98.5, -94.1, WELL, WELL + 0.95, -2.7, 2.7)
  const Q = span(-133.6, POOP, 4)
  for (let i = 0; i < Q.length - 1; i++) { const h = Math.min(deckEdge(Q[i]), deckEdge(Q[i + 1])); f(Q[i], Q[i + 1], -h, h, FCY(Q[i]), FCY(Q[i + 1])); for (const s of [1, -1]) b.wall(Q[i], s * Math.max(0, deckEdge(Q[i]) - 0.2), Q[i + 1], s * Math.max(0, deckEdge(Q[i + 1]) - 0.2), FCY(Q[i]) - 0.3, FCY(Q[i]) + 1.4) }
  b.wall(-133.5, -6, -133.5, 6, FCY(-133.5) - 0.3, FCY(-133.5) + 1.4)
  for (const s of [1, -1]) for (const [x, z, r] of [[-103, 5.6, 0.7], [-127, 4.4, 0.6], [-114, 6.6, 0.6], [-120, 9, 0.7], [-106.4, 3, 0.5], [-111, 3, 0.4], [-108.5, 8.4, 0.9], [-111.5, 8.4, 0.9], [-116.6, 8.4, 0.9]] as const) b.solid(x - r, x + r, FCY(x), FCY(x) + 1, s * z - 0.5, s * z + 0.5)
  // Forward well and forecastle following the sheer.
  f(71, FC, -14, 14, WELL)
  b.solid(73.5, 79.1, WELL, WELL + 0.95, -3.5, 3.5)
  const X = span(FC, 132, 4)
  for (let i = 0; i < X.length - 1; i++) { const h = deckEdge(X[i]); f(X[i], X[i + 1], -h, h, FCY(X[i]), FCY(X[i + 1])) }
  b.solid(94.5, 99.7, FCY(94.5), FCY(94.5) + 1.05, -2.4, 2.4); b.solid(102.3, 104.1, FCY(103), FCY(103) + 0.9, -0.9, 0.9)
  b.solid(85.4, 86.6, FCY(86), 20, -0.5, 0.5); b.solid(125.1, 126.1, FCY(125), 17, -0.45, 0.45); b.solid(132, 132.6, FCY(132), 17, -1.5, 1.5)
}

// ---- the zone -------------------------------------------------------------------------
export const deck: Zone = {
  id: 'deck', label: 'Bootsdeck', bounds: [], margin: 0, outdoors: true,
  *build(b, ctx) {
    patchPane(ctx.mats)
    armMesh = []; ropes = null; smoke = null; dirty = true
    const g = gear(b), w = windows(b)
    yield
    for (const s of SECTIONS) {
      // One part per section so that the cinematic can move the stern on its own.
      b.part(s[0], 0, 0, 0, () => {
          both(b, side => hullSide(b, s, side)); hullCentre(b, s)
          sides(b, s, w, g)
          boatDeck(b, s); houses(b, s, w, g)
          if (s[0] !== 'bow') fittings(b, s, g)
          FUNNELS.forEach((x, i) => { if (inside(s, x)) funnel(b, i, BD + [2.9, 3, 2.65, 2.65][i]) })
          if (inside(s, 35)) dome(b, 35, ROOM.stair[3] + 0.2, 4.55, 3.9, 1.75)
          if (s[0] === 'stern') { mast(b, false); aftEnd(b, g) }
          if (s[0] === 'bow') { mast(b, true); foreEnd(b, g) }
          aerial(b, s[1], s[2])
      })
      yield
    }
    for (const o of BOATS) if (o.name) { b.part(o.name, o.x, o.y, o.z, () => lifeboat(b, o.length, o.cutter ? 2.2 : 2.75, o.cutter ? 1.05 : 1.2, true)); if (o.n % 4 === 0) yield }
    b.part('boatD', 56.2, BD + 0.02, -12.2, () => b.stamp(g.collapsible, 0, 0, 0))
    b.part('davits', 0, BD, 13, () => davitArm(b)).visible = false
    for (const [n, d] of [['breakF', -1], ['breakS', 1]] as const) b.part(n, 0, 0, 0, () => wreckage(b, d)).visible = false
    b.part('bridgeShell', 0, 0, 0, () => bridgeShell(b, w))
    // Warm dusk behind the open doors while the rooms themselves are not drawn.
    b.part('doorStair', 0, 0, 0, () => both(b, () => { b.use('deck/pane', 0x68431f); for (const y of [AD, BD]) b.face([DOOR[0], y, 7.1], [1.6, 0, 0], [0, y === AD ? 2.45 : 2.2, 0], 9, false, 0, -9) }))
    b.part('doorRadio', 0, 0, 0, () => b.at(0, 0, 0, () => b.use('deck/pane', 0x68431f).face([RADIO[0], BD, 7.1], [1.2, 0, 0], [0, 2.2, 0], 9, false, 0, -9), 0, 0, 0, [1, 1, -1]))
    yield
    collide(b)
    b.spot('boat', 22.6, BD, 8.9, 0.07)
    b.spot('boatdeckPort', 33.4, BD, -9.15, -0.05)
    b.spot('boatD', 50.9, BD, -9.4, -0.55)
    b.spot('promenade', 36.5, AD, 12, 0)
    b.spot('welldeck', 72.9, WELL, 9.6, -0.25)
    b.spot('bow', 130, FCY(130), 0.5, 0.03)
    b.spot('stern', -104, FCY(-104), 0.4, Math.PI)
    b.spot('aftwell', -90.5, WELL, 8.5, Math.PI)
    b.interact({ id: 'poopDown', x: POOP - 0.4, y: FCY(POOP) + 1, z: 0, r: 1.9, label: 'Hinunter zum Welldeck', on: () => ctx.player.place({ x: POOP + 1.6, y: WELL, z: 0, yaw: 0 }) })
    b.interact({ id: 'poopUp', x: POOP, y: WELL + 1, z: 0, r: 1.9, label: 'Hinauf zum Achterdeck', on: () => ctx.player.place({ x: POOP - 1.6, y: FCY(POOP - 1.6), z: 0, yaw: Math.PI }) })
    b.spot('nest', 86.5, 27.65, 0, 0)
  },
  update(_dt, ctx, b) {
    const root = ctx.world.zones.get('deck')!.group
    if (!smoke) {
      for (const m of b.parts.davits.children as T.Mesh[]) { const q = new T.InstancedMesh(m.geometry, m.material, 16); q.castShadow = q.receiveShadow = true; q.name = 'davits'; armMesh.push(q); root.add(q) }
      const r = new T.CylinderGeometry(0.016, 0.016, 1, 4, 1, true).translate(0, 0.5, 0)
      ropes = new T.InstancedMesh(r, new T.MeshLambertMaterial({ color: 0x8d7a58 }), 32); ropes.name = 'falls'; root.add(ropes)
      smoke = makeSmoke(ctx.q.tier); root.add(smoke)
      // Glass and planking add nothing to the shadow map.
      root.traverse(o => { const m = (o as T.Mesh).material as T.Material | undefined; if (m && /pane|plank/.test(m.name)) o.castShadow = false })
    }
    if (dirty) placeDavits()
    // Stand-ins for rooms that are not built or not in view.
    for (const [part, id] of [['bridgeShell', 'bridge'], ['doorStair', 'stair'], ['doorRadio', 'radio']] as const) {
      const z = ctx.world.zones.get(id)
      b.parts[part].visible = !(z?.ready && z.group.visible)
    }
    const u = (smoke.material as T.ShaderMaterial).uniforms, k = SMOKE[ctx.sky.time]
    u.t.value = ctx.time; u.tint.value.setRGB(k[0], k[1], k[2])
    // Fires die down as she settles by the head.
    u.k.value = k[3] * clamp(1.15 - Math.abs(ctx.world.pose.trim) * 9) * (ctx.sky.time === 'night' ? clamp(power.value * 2) : 1)
    smoke.visible = u.k.value > 0.01
  },
}
