import * as T from 'three'
import { Craft, coal, dark, group, pi, sides, rng, type XYZ } from './craft.ts'
import { fadeAt, shots } from './sequence.ts'
import { oceanY } from './waterView.ts'
import { bowLight, survivors } from './survivors.ts'
import { axle, falls, jib, shipBoat } from './yard.ts'

export const stations = [61, 50, 39, 28, -36, -47, -58, -69]
export function boatId(x: number, s: number) {
  const row = stations.indexOf(x)
  if (row < 0) throw Error('Davit without station')
  return 2 * row + (s > 0 ? 1 : 2)
}
// Relative timing of launches after Wormstedt, Fitch and Behe. Film time
// compresses the intervals, while leaving the individual falls legible.
export const launch: Record<string, number> = {
  7: 21,
  5: 21.84,
  3: 24.69,
  1: 27.2,
  9: 33.9,
  11: 35.4,
  13: 36.87,
  15: 37.55,
  8: 26.08,
  6: 28.57,
  16: 31.19,
  14: 32.51,
  12: 33.9,
  2: 37.15,
  10: 38.31,
  4: 38.61,
  C: 41.16,
  D: 43.15,
}
// The two boats in front of the camera in the last shot.
const nearest = ['9', '13']
// Some of the eight oars are left idle. Each of the others has its own time.
export const idle = (i: number, j: number, h: number) => (i * 5 + j * 3 + (h > 0 ? 1 : 0)) % 7 === 0
export const lag = (i: number, j: number, h: number) => j * 0.31 + 0.5 * Math.sin(i * 3 + j * 5 + h)
const cut = (t: number) => shots.findLastIndex((s) => s[0] <= t)
// Where and when a funnel or the stern strikes the sea.
const blows = [
  [50.45, 47, -19],
  [52.8, 28, 16],
  [56.8, -12, -17],
  [59.85, -49, 16],
]
export type Lifeboat = { g: T.Group; x: number; s: number; r: T.Group }
export type Collapsible = Lifeboat & { id: string; y: number; z: number }
const wood = 0x705340
const cork = 0xb9ad97
// One seated survivor, facing +x, with the thwart at the origin. The film's last
// shot comes within a few metres, so no two may sit, look or dress alike.
function rider(rand: () => number, lady: boolean, child: boolean) {
  const k = new Craft()
  const any = <A>(list: A[]) => list[Math.floor(rand() * list.length)]
  const coat = any([0x594d48, dark, 0x4b5258, 0x3d3a3b, 0x4a3430, 0x39424b, 0x5a5140])
  const hair = any([0x413137, 0x422923, 0x705337, 0x221c1b, 0x5f5850])
  const skin = any([0xc59375, 0xb5856a, 0xdbad8b, 0xcf9f82])
  // Six ways to sit: upright, bent over the knees, turned to a neighbour, arms
  // wrapped round the body, propped back on the thwart, a hand on the gunwale.
  const sit = Math.floor(rand() * 6)
  const lean = [0.02, 0.5, 0.12, 0.24, -0.14, 0.08][sit] + 0.08 * rand(),
    sway = (rand() - 0.5) * (sit === 2 ? 0.5 : 0.22),
    twist = (rand() - 0.5) * (sit === 2 || sit === 5 ? 1.5 : 0.5)
  // The spine bends and turns from the hips up.
  const at = (x: number, y: number, z: number): XYZ => {
    const a = twist * Math.min(1, Math.max(0, y) / 0.42),
      c = Math.cos(a),
      n = Math.sin(a)
    return [x * c + z * n + lean * y, y - 0.3 * Math.abs(lean) * y * y, z * c - x * n + sway * y]
  }
  for (const q of sides) {
    const knee = q * (lady ? 0.085 : 0.11),
      foot = 0.4 + 0.1 * rand()
    k.rod(coat, [0, 0.075, knee], [0.41, 0.06, knee], lady ? 0.112 : 0.088, 10)
    k.rod(coat, [0.41, 0.06, knee], [foot, -0.33, knee], lady ? 0.112 : 0.068, 10)
    k.ball(coat, 0.41, 0.06, knee, lady ? 0.112 : 0.088)
    k.ball(coal, foot + 0.08, -0.35, knee, 0.135, 0.055, 0.064)
  }
  if (lady) k.ball(coat, 0.2, 0.0, 0, 0.36, 0.2, 0.25)
  // Hips, waist, chest and the slope of the shoulders.
  k.ball(coat, ...at(0, 0.09, 0), 0.165, 0.14, 0.2)
  k.rod(coat, at(0, 0.06, 0), at(0, 0.3, 0), 0.14, 12)
  k.ball(coat, ...at(0.012, 0.32, 0), 0.142, 0.19, 0.182)
  k.ball(coat, ...at(0, 0.445, 0), 0.105, 0.085, 0.2)
  for (const d of sides) {
    const shoulder = at(0.005, 0.44, d * 0.188)
    const out = 0.225 + 0.05 * rand()
    const elbow: XYZ = [
      at(0.03, 0.19, d * out),
      [shoulder[0] + 0.1, 0.17, d * 0.2] as XYZ,
      at(0.1, 0.22, d * out),
      at(0.13, 0.23, d * 0.23),
      at(-0.13, 0.2, d * 0.24),
      d > 0 ? at(0.12, 0.3, 0.3) : at(0.03, 0.19, -out),
    ][sit]
    const hand: XYZ = [
      [0.29, 0.14, d * 0.055] as XYZ,
      [0.42, 0.13, d * 0.05] as XYZ,
      d > 0 ? at(0.3, 0.2, 0.16) : ([0.3, 0.14, -0.1] as XYZ),
      at(0.2, 0.27 + 0.03 * d, -d * 0.1),
      [-0.2, 0.03, d * 0.29] as XYZ,
      d > 0 ? at(0.2, 0.2, 0.42) : ([0.31, 0.13, -0.09] as XYZ),
    ][sit]
    k.ball(coat, ...shoulder, 0.073)
    k.rod(coat, shoulder, elbow, 0.062, 9)
    k.ball(coat, ...elbow, 0.06)
    k.rod(coat, elbow, hand, 0.05, 9)
    k.ball(any([skin, coal, 0x4a3a30]), ...hand, 0.045, 0.036, 0.04)
  }
  const wrap = child || rand() < (lady ? 0.55 : 0.2)
  if (wrap) {
    // A steamer rug or shawl round the shoulders, with a fold in front.
    const rug = any([0x6d5a52, 0x5b6460, 0x6b4a45, 0x77705f, 0x4c5a6b, 0x8a8172])
    const [x, , z] = at(0.02, 0.27, 0)
    k.tube(rug, x, 0.27, z, 0.29, 0.4, 0.5, 18, 0, 0, -lean, 1.02)
    k.ball(rug, ...at(0.004, 0.45, 0), 0.135, 0.085, 0.212)
    k.rod(rug, at(0.1, 0.44, 0.09), at(0.2, 0.1, -0.05), 0.045, 8)
  } else if (rand() > 0.34) {
    // Slabs of cork sewn into canvas, tied under the arms.
    for (const d of sides)
      for (const w of sides) {
        const p = at(d * 0.152, 0.3, w * 0.082)
        k.box(cork, ...p, 0.058, 0.115, 0.136, 0, 0, -lean)
        k.box(cork, ...at(d * 0.158, 0.178, w * 0.082), 0.055, 0.112, 0.138, 0, 0, -lean)
        k.rod(cork, at(d * 0.13, 0.36, w * 0.09), at(0, 0.487, w * 0.1), 0.026, 6)
      }
    k.box(wood, ...at(0, 0.24, 0), 0.365, 0.02, 0.32, 0, 0, -lean)
  }
  // Every head turns its own way: to the ship, to a neighbour, or down.
  const turn = twist + (rand() - 0.5) * 1.9,
    down = sit === 1 ? 0.09 + 0.09 * rand() : 0.12 * rand() - 0.03
  const c = Math.cos(turn),
    w = Math.sin(turn)
  const neck = at(0.012, 0.52, 0),
    [hx, hy, hz] = [neck[0] + 0.022, neck[1] + 0.135 - down * 0.4, neck[2]]
  const on = (x: number, y: number, z: number): XYZ => [
    hx + x * c + z * w,
    hy + y - x * down * 2,
    hz - x * w + z * c,
  ]
  k.rod(skin, at(0, 0.44, 0), [hx - 0.01, hy - 0.05, hz], 0.05, 10)
  k.rod(any([coat, 0xb7ada0, 0x5e3b38]), at(0.004, 0.475, 0), at(0.012, 0.525, 0), 0.071, 12)
  k.ball(skin, ...on(0.008, 0.02, 0), 0.087, 0.098, 0.077)
  k.ball(skin, ...on(0.03, -0.052, 0), 0.058, 0.058, 0.05)
  k.ball(skin, ...on(0.094, -0.004, 0), 0.016, 0.026, 0.013)
  for (const d of sides) k.ball(skin, ...on(-0.004, 0, d * 0.079), 0.018, 0.027, 0.011)
  // Brow and sockets give the face its shadows, even at a few pixels.
  for (const d of sides) k.ball(0x2a1d18, ...on(0.077, 0.014, d * 0.031), 0.012, 0.009, 0.016)
  k.ball(hair, ...on(-0.022, 0.045, 0), 0.095, 0.09, 0.091)
  const kind = rand()
  if (lady || child) {
    k.ball(hair, ...on(-0.088, 0.01, 0), 0.05, 0.056, 0.058)
    if (kind < 0.62) {
      const straw = any([0x6d5747, 0x3b3230, 0x565a5f, 0x7b7164])
      const wide = 0.165 + 0.05 * rand()
      k.tube(straw, ...on(0, 0.082, 0), wide, 0.018, 0.94, 20, 0, 0.12 * (rand() - 0.5))
      k.tube(straw, ...on(-0.006, 0.12, 0), 0.098, 0.07, 0.86, 14)
      k.ball(any([0x5d3a3c, 0x44505a, 0x756a58]), ...on(-0.03, 0.12, 0.085), 0.045, 0.035, 0.03)
      // A veil tied down over the brim against the wind.
      if (kind < 0.2) k.ball(any([0x4a4546, 0x3b3a40]), ...on(-0.02, 0.03, 0), 0.105, 0.125, 0.1)
    } else {
      // A shawl over the head, falling on the shoulders and tied at the chin.
      // Lantern light turns warm greys to skin, so the cloth is dark and cool.
      const scarf = any([0x2f3d49, 0x33443c, 0x3a3d44, 0x4d5b63])
      k.ball(scarf, ...on(-0.028, 0.055, 0), 0.108, 0.106, 0.106)
      k.rod(scarf, on(-0.034, 0.06, 0), on(-0.07, -0.17, 0), 0.107, 12)
      k.ball(scarf, ...on(-0.06, -0.17, 0), 0.13, 0.07, 0.18)
      k.ball(hair, ...on(0.042, 0.082, 0), 0.05, 0.03, 0.062)
      k.ball(scarf, ...on(0.05, -0.12, 0), 0.036, 0.03, 0.036)
      for (const d of sides) k.rod(scarf, on(0.06, -0.12, 0), on(0.09, -0.24, d * 0.04), 0.017, 6)
    }
  } else if (kind < 0.42) {
    // Flat cap.
    const cap = any([0x3c3a38, 0x4b4640, 0x2c3036, 0x5a5245])
    k.ball(cap, ...on(-0.012, 0.09, 0), 0.122, 0.045, 0.112)
    k.ball(cap, ...on(0.085, 0.074, 0), 0.052, 0.011, 0.07)
  } else if (kind < 0.62) {
    // Bowler.
    k.tube(coal, ...on(0, 0.075, 0), 0.13, 0.014, 0.86, 20)
    k.ball(coal, ...on(-0.004, 0.09, 0), 0.096, 0.098, 0.089)
  } else if (kind < 0.8) {
    // Knitted cap pulled over the ears.
    const wool = any([0x35404a, 0x2e4238, 0x4c4f48])
    k.ball(wool, ...on(-0.016, 0.075, 0), 0.096, 0.1, 0.092)
    k.tube(0x23282c, ...on(-0.012, 0.062, 0), 0.107, 0.05, 0.95, 16, 0, 0.14)
  } else {
    // Sailor's round cap with its peakless band.
    k.tube(0x20262d, ...on(-0.006, 0.09, 0), 0.094, 0.045, 0.95, 18)
    k.tube(any([0x20262d, 0xb9b6ac]), ...on(-0.006, 0.12, 0), 0.118, 0.026, 0.95, 18)
  }
  if (!lady && !child && rand() < 0.6) k.ball(hair, ...on(0.074, -0.03, 0), 0.02, 0.01, 0.034)
  return k
}
export function passengers(crowd: T.Group, id: number) {
  const k = new Craft(),
    rand = rng(id * 110 + 12)
  const count = id === 1 ? 4 : id === 2 ? 5 : 7
  for (let i = 0; i < count; i++) {
    const x = ((i - Math.floor(count / 2)) * 4.57) / 4.5
    const row = Math.abs(x) < 2.3 && id !== 1 && id !== 7 ? [-1, 0, 1] : sides
    for (const s of row) {
      const z = s * (row.length > 2 ? 0.55 : 0.328) + (rand() - 0.5) * 0.07
      const seat = 0.75 + 0.32 * (x / 4.57) ** 2
      const aft = x > 2.34 || (x >= -2.34 && i === Math.floor(count / 2))
      const lady = rand() > 0.42,
        child = rand() < 0.09
      const yaw = (aft ? pi : 0) + (rand() - 0.5) * 0.62
      k.merge(
        rider(rand, lady, child),
        x + (rand() - 0.5) * 0.16,
        seat,
        z,
        yaw,
        child ? 0.68 : 0.95 + 0.1 * rand(),
      )
    }
  }
  bowLight(k)
  k.bake(crowd)
}
export function canvasBoat(r: T.Group, B: number, s: number, aft: boolean): Collapsible {
  const id = aft ? (s > 0 ? 'A' : 'B') : s > 0 ? 'C' : 'D'
  const x = aft ? 44 : 61,
    z = s * (aft ? 5.63 : 11.68),
    y = B + (aft ? 3.46 : 0.147)
  const g = group(r, x, y, z)
  const crowd = group(g)
  if (!aft) passengers(crowd, id === 'C' ? 17 : 18)
  crowd.visible = false
  const k = new Craft()
  shipBoat(k)
  k.bake(g)
  g.scale.set(0.836, aft ? 0.55 : 0.302, 0.791)
  return { g, x, s, r, id, y, z }
}
function cableKit(ship: T.Group) {
  const ropes = new T.InstancedMesh(
    new T.CylinderGeometry(0.026, 0.026, 1, 6),
    new T.MeshStandardMaterial({ color: 0xc9bb99, roughness: 0.7 }),
    18 * 4 * 4,
  )
  const pivot = new T.Object3D(),
    axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  ropes.frustumCulled = false
  ropes.visible = false
  ropes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  ship.add(ropes)
  return {
    ropes,
    attach(from: T.Vector3, to: T.Vector3) {
      dir.subVectors(to, from)
      const length = dir.length()
      pivot.position.lerpVectors(from, to, 0.5)
      pivot.scale.set(1, length, 1)
      pivot.quaternion.setFromUnitVectors(axis, dir.normalize())
      pivot.updateMatrix()
      ropes.setMatrixAt(ropes.count++, pivot.matrix)
    },
  }
}
// One fitting drawn many times over, each at a place of its own that may change.
function fleet(ship: T.Group, k: Craft, count: number) {
  const place = new T.Matrix4()
  const sets = [...k.bins.values()].map(({ geometry, material, transforms }) => {
    const mesh = new T.InstancedMesh(geometry, material, transforms.length * count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    ship.add(mesh)
    return { mesh, transforms }
  })
  return (i: number, at: T.Matrix4) => {
    for (const { mesh, transforms } of sets) {
      for (const [j, own] of transforms.entries())
        mesh.setMatrixAt(i * transforms.length + j, place.multiplyMatrices(at, own))
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
// The arm leans out on its quadrant until the boat hangs clear of the side. Out
// from the axle and up, for its head, and how far it has turned to get there.
const inboard = 1.79,
  above = 3.95 - axle
function lean(turn: number) {
  const out = T.MathUtils.lerp(inboard, 6.13, turn),
    up = T.MathUtils.lerp(above, 2.61, turn) + 0.9 * Math.sin(turn * pi)
  return {
    out,
    up,
    angle: Math.atan2(out, up) - Math.atan2(inboard, above),
    size: Math.hypot(out, up) / Math.hypot(inboard, above),
  }
}
// Numbers 1 and 2 hung swung out over the side for the whole voyage, ready for a
// man overboard. How far they are turned out while nobody needs them.
const ready = (id: string) => (id === '1' || id === '2' ? 0.74 : 0)
export function evacuation(ship: T.Group, B: number, boats: Lifeboat[], collapsibles: Collapsible[]) {
  const { ropes, attach } = cableKit(ship)
  const swingArm = fleet(ship, jib(), boats.length * 2),
    stowFalls = fleet(ship, falls(), boats.length * 2)
  const foot = new T.Object3D(),
    lost = new T.Matrix4().makeScale(0, 0, 0),
    settled: string[] = []
  function davit(i: number, { x, s, r }: Lifeboat, turn: number) {
    // Most of the time none of them moves.
    const key = turn + ':' + r.matrixWorld.elements.join()
    if (settled[i] === key) return
    settled[i] = key
    const { angle, size } = lean(turn)
    for (const [j, d] of sides.entries()) {
      foot.position.set(x + 4 * d, B + axle, s * 10.05)
      foot.rotation.set(0, s > 0 ? 0 : pi, 0)
      foot.scale.setScalar(1)
      foot.updateMatrix()
      foot.matrix.premultiply(r.matrixWorld)
      const upright = foot.matrix.clone()
      foot.position.set(0, 0, 0)
      foot.rotation.set(angle, 0, 0)
      foot.scale.set(1, size, size)
      foot.updateMatrix()
      swingArm(i * 2 + j, foot.matrix.premultiply(upright))
      stowFalls(i * 2 + j, turn > 0 ? lost : upright.multiply(place.makeTranslation(0, -axle, 0)))
    }
  }
  const place = new T.Matrix4()
  for (const [i, boat] of boats.entries()) davit(i, boat, ready(String(boatId(boat.x, boat.s))))
  const rolling = new T.Vector3(),
    anchor = new T.Vector3(),
    base = new T.Vector3(),
    tie = new T.Vector3(),
    hang = new T.Vector3(),
    from = new T.Vector3(),
    to = new T.Vector3()
  const all = [...boats, ...collapsibles]
  // Oars are instanced across boats and animated around staggered rowlocks.
  const blades = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ color: 0xb4946a }),
    18 * 8 * 2,
  )
  blades.frustumCulled = false
  blades.visible = false
  const row = new T.Object3D(),
    paddle = new T.Object3D()
  row.add(paddle)
  ship.add(blades)
  const aboard = survivors(ship)
  return (time: number | null) => {
    const t = time ?? 0
    ropes.count = blades.count = 0
    ropes.visible = true
    blades.visible = time !== null
    const close: { g: T.Object3D; stroke: number; index: number }[] = []
    for (const [i, boat] of all.entries()) {
      const { g, r, x, s } = boat
      const folded = 'id' in boat ? (boat as Collapsible) : null
      const id = folded?.id ?? String(boatId(x, s))
      const loose = id === 'A' || id === 'B'
      if (time === null) {
        if (g.parent !== r) r.add(g)
        const out = folded ? 0 : ready(id)
        g.position.set(
          x,
          folded?.y ?? B + 0.82 + Math.sin(out * pi) * 0.4,
          folded?.z ?? s * (11.68 + 4.673 * out),
        )
        g.rotation.set(0, 0, 0)
        if (folded) g.scale.y = loose ? 0.55 : 0.302
        g.children[0].visible = false
        if (g.userData.cover) g.userData.cover.visible = true
        r.updateWorldMatrix(true, false)
        if (!folded) davit(i, boat, out)
        if (out) {
          const head = lean(out)
          for (const d of sides)
            for (const h of sides) {
              anchor.set(x + 4 * d, B + axle + head.up, s * (10.05 + head.out + h * 0.041))
              tie.set(3.947 * d * g.scale.x, 0.992 * g.scale.y, h * 0.041).add(g.position)
              attach(r.localToWorld(anchor), r.localToWorld(tie))
            }
        }
        continue
      }
      if (g.parent !== ship) ship.add(g)
      const t0 = loose ? 48 : launch[id]
      const turn = folded
        ? fadeAt(t0, t0 + 1.44, t)
        : T.MathUtils.lerp(ready(id), 1, fadeAt(t0, t0 + 1.44, t))
      const drop = fadeAt(t0 + 1.31, t0 + (loose ? 3.02 : 5.04), t)
      const away = Math.max(0, t - t0 - (loose ? 2.66 : 4.99))
      const swing = fadeAt(t0 - 1.06, t0 + 0.06, t)
      g.children[0].visible = !loose && t > Math.max(21, t0 - 1.73)
      // Stripped off before the boat is swung out.
      if (g.userData.cover) g.userData.cover.visible = t < Math.max(20.4, t0 - 2.6)
      if (folded) g.scale.y = T.MathUtils.lerp(loose ? 0.55 : 0.302, 0.821, fadeAt(t0 - 1.31, t0 - 0.15, t))
      const height = folded ? T.MathUtils.lerp(folded.y, B + 0.816, swing) : B + 0.82
      const startZ = folded ? T.MathUtils.lerp(folded.z, s * 11.68, swing) : s * 11.68
      base.set(x, height + Math.sin(turn * pi) * 0.4, startZ + s * (loose ? 1.2 : 4.673) * turn)
      r.localToWorld(base)
      // Port and starboard tracks diverge in the water. Delay rowing until
      // falls are clear. Move independently of subsequent hull rotations.
      const u = away * fadeAt(0, 1.35, away)
      // Every crew found its own course and pace. Some pulled for the light on
      // the horizon, others lay within earshot.
      const dx = loose
        ? -1.14
        : 0.0052 * x + 0.36 * Math.sin(i * 8.3) + (id === '10' ? 0.5 : id === '11' ? -0.5 : 0)
      let xx = x + dx * u + (loose ? 3.1 : 0)
      const zz = s * (16.353 + u * (loose ? 1.18 : 0.62 + 0.94 * ((i * 0.618) % 1)))
      // The last shot looks past the place where the stern goes under. From that cut
      // on, the boats beyond it lie to either side and leave the view free.
      if (t >= 67 && zz < -18) {
        const gap = xx + 44 + 0.171 * (zz + 15)
        xx += (gap < 0 ? -1 : 1) * (Math.hypot(gap, 15) - Math.abs(gap))
      }
      rolling.set(xx, 0.054 + 0.053 * Math.sin(t * 1.862 + i) + oceanY(xx, zz, t) * 0.19, zz)
      g.position.copy(base).lerp(rolling, drop)
      // The waves of the falling funnels reach the nearest boats and rock them.
      let rock = 0
      for (const [start, wx, wz] of blows) {
        const far = Math.hypot(xx - wx, zz - wz),
          age = t - start - far / 9
        if (age > 0)
          rock += 0.24 * Math.exp(-far / 26 - age * 0.55) * Math.sin(age * 3.1) * fadeAt(0, 0.5, age)
      }
      rock *= drop
      const capsize = id === 'B' ? pi * fadeAt(47.682, 49.413, t) : 0
      g.rotation.set(
        (1 - drop) * r.parent!.rotation.x + 0.047 * Math.sin(t + i) * drop + rock + capsize,
        Math.sin(away * 0.16 + i) * 0.241 * drop,
        r.parent!.rotation.z * (1 - drop) + 0.016 * Math.sin(t * 1.36 + i * 2) * drop + rock * 0.3,
      )
      if (loose) continue
      if (!folded) davit(i, boat, turn)
      const head = lean(turn)
      // Unhooked, the falls swing back under the davits and hang there. They are
      // hauled up by the next shot.
      const freed = t - t0 - 5.04
      if ((t > t0 - 0.29 || (!folded && ready(id))) && (freed < 0 || cut(t) === cut(t0 + 5.04))) {
        for (const d of sides)
          for (const h of sides) {
            anchor.set(x + 4 * d, B + axle + head.up, s * (10.05 + head.out + h * 0.041))
            r.localToWorld(anchor)
            tie
              .set(3.947 * d * g.scale.x, 0.992 * g.scale.y, h * 0.041)
              .applyQuaternion(g.quaternion)
              .add(g.position)
            if (freed > 0) {
              const loose = 1 - Math.exp(-freed * 1.7)
              hang.set(anchor.x, anchor.y - (anchor.y - tie.y) * 0.9, anchor.z)
              tie.y += 0.7 * Math.sin(Math.min(1, freed * 1.4) * pi)
              tie.lerp(hang, loose)
              // Slack rope snakes, most of all towards its free end.
              from.copy(anchor)
              for (let j = 1; j <= 4; j++) {
                const u = j / 4,
                  sway =
                    1.5 * u * u * Math.exp(-freed * 0.25) * Math.sin(freed * 1.9 + d * 1.3 - u * 3.4) * loose
                to.lerpVectors(anchor, tie, u)
                to.x += sway + 0.12 * Math.sin(u * 9 + i + d) * u * loose
                to.z += sway * 0.5
                attach(from, to)
                from.copy(to)
              }
            } else attach(anchor, tie)
          }
      }
      if (away > 0) {
        // Untrained hands: strokes drift apart, some oars trail or rest.
        const rate = 1.75 + 0.8 * ((i * 0.37) % 1)
        const near = t >= 67 ? nearest.indexOf(id) : -1
        g.userData.manned = near >= 0
        if (near >= 0) {
          g.children[0].visible = false
          close[near] = { g, stroke: t * rate + i * 1.9, index: i }
        }
        for (const h of sides)
          for (let j = 0; j < 4; j++) {
            if (idle(i, j, h)) continue
            // Run out one after the other once the boat is clear.
            const out = fadeAt(0, 0.8, away - 0.5 - 0.42 * ((j * 2 + (h > 0 ? 3 : 0)) % 5))
            if (!out) continue
            const angle = t * rate + i * 1.9 + lag(i, j, h)
            row.position
              .set((j - 1.5) * 1.089, 0.886 * g.scale.y, h * g.scale.z * 1.201)
              .applyQuaternion(g.quaternion)
              .add(g.position)
            row.rotation.set(
              h * (0.322 * out + (near < 0 ? 0.171 : 0.1) * out * Math.sin(angle)),
              h * 0.521 * out * Math.cos(angle),
              0,
              'YXZ',
            )
            for (const blade of [false, true]) {
              paddle.position.set(0, 0.12 * (1 - out), h * ((blade ? 2.178 : 0.85) - 2.1 * (1 - out)))
              if (blade) paddle.scale.set(0.026, 0.15, 0.74)
              else paddle.scale.set(0.046, 0.046, 3.194)
              paddle.updateWorldMatrix(true, false)
              blades.setMatrixAt(blades.count++, paddle.matrixWorld)
            }
          }
      }
    }
    aboard(close.length ? close : null, t)
    ropes.instanceMatrix.needsUpdate = blades.instanceMatrix.needsUpdate = true
  }
}
