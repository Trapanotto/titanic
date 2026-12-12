import * as T from 'three'
import { Craft, brass, light, coal, dark, group, pi, sides, rng } from './craft.ts'
import { fadeAt } from './sequence.ts'
import { oceanY } from './waterView.ts'
import { shipBoat } from './yard.ts'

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
  5: 21.96,
  3: 25.22,
  1: 28.09,
  9: 34.9,
  11: 36.4,
  13: 37.87,
  15: 38.55,
  8: 26.81,
  6: 29.57,
  16: 32.19,
  14: 33.51,
  12: 34.9,
  2: 38.15,
  10: 39.31,
  4: 39.61,
  C: 42.16,
  D: 44.15,
}
export type Lifeboat = { g: T.Group; x: number; s: number; r: T.Group }
export type Collapsible = Lifeboat & { id: string; y: number; z: number }
const wood = 0x705340
// Riders are distant silhouettes rather than counted survivors. Heads lean
// in different directions above pale cork lifejackets.
export function passengers(crowd: T.Group, id: number) {
  const k = new Craft(),
    rand = rng(id * 110 + 12)
  const count = id === 1 ? 4 : id === 2 ? 5 : 7
  for (let i = 0; i < count; i++) {
    const x = ((i - Math.floor(count / 2)) * 4.57) / 4.5
    const row = Math.abs(x) < 2.3 && id !== 1 && id !== 7 ? [-1, 0, 1] : sides
    for (const s of row) {
      const z = s * (row.length > 2 ? 0.55 : 0.328) + (rand() - 0.5) * 0.051
      const seat = 0.75 + 0.32 * (x / 4.57) ** 2
      const h = seat + 0.294 + 0.063 * rand()
      const coat = [0x594d48, dark, 0x4b5258, 0x3d3a3b][Math.floor(rand() * 4)]
      const hair = [0x413137, 0x422923, 0x705337, 0x221c1b][Math.floor(rand() * 4)]
      const skin = [0xc59375, 0xaa7a5e, 0xdbad8b][Math.floor(rand() * 3)]
      const face = x > 2.34 ? -1 : x < -2.34 ? 1 : i === Math.floor(count / 2) ? -1 : 1
      const skirt = rand() > 0.48
      if (skirt) k.ball(coat, x + face * 0.228, seat - 0.014, z, 0.405, 0.206, 0.244)
      for (const q of sides) {
        const knee = z + q * 0.105
        k.rod(coat, [x, seat + 0.071, knee], [x + face * 0.419, seat + 0.044, knee], 0.094, 8)
        k.rod(
          coat,
          [x + face * 0.419, seat + 0.044, knee],
          [x + face * 0.456, seat - 0.333, knee],
          skirt ? 0.116 : 0.072,
          8,
        )
        k.ball(coal, x + face * 0.532, seat - 0.352, knee, 0.144, 0.064, 0.075)
      }
      k.ball(coat, x, h, z, 0.173, 0.322, 0.225)
      for (const d of sides) {
        k.rod(coat, [x, h + 0.124, z + d * 0.19], [x + 0.04 * face, h - 0.129, z + d * 0.228], 0.071, 7)
        k.rod(
          coat,
          [x + 0.04 * face, h - 0.129, z + d * 0.228],
          [x + 0.229 * face, h - 0.171, z + d * 0.168],
          0.06,
          7,
        )
        k.ball(skin, x + 0.229 * face, h - 0.166, z + d * 0.168, 0.051)
      }
      if (rand() > 0.156) {
        for (const d of sides) {
          k.box(0xc5b79f, x + d * 0.174, h + 0.018, z, 0.057, 0.251, 0.341)
          k.box(0xc5b79f, x, h + 0.154, z + d * 0.116, 0.359, 0.044, 0.101)
        }
        k.box(wood, x, h - 0.048, z, 0.407, 0.024, 0.348)
      }
      const dx = x + 0.027 * face,
        dy = h + 0.351 + rand() * 0.054
      k.tube(skin, x, h + 0.217, z, 0.07, 0.158, 1, 8)
      k.ball(skin, dx, dy, z, 0.102, 0.133, 0.094)
      k.ball(hair, dx - face * 0.039, dy + 0.034, z, 0.095, 0.105, 0.101)
      k.ball(skin, dx + face * 0.094, dy - 0.015, z, 0.023, 0.033, 0.021)
      if (skirt) {
        k.ball(hair, dx - 0.119 * face, dy + 0.004, z, 0.066, 0.072, 0.071)
        k.tube(0x8c6c54, dx, dy + 0.097, z, 0.195, 0.024, 1, 16)
        k.tube(hair, dx, dy + 0.142, z, 0.111, 0.073, 0.88, 12)
      }
      if (!skirt && rand() < 0.73) {
        k.tube(coat, dx, dy + 0.122, z, 0.126, 0.091, 0.91, 12)
        k.tube(coat, dx + 0.03 * face, dy + 0.085, z, 0.128 + rand() * 0.049, 0.016, 1, 16)
      }
    }
  }
  k.tube(wood, 3.337, 1.419, 0, 0.016, 0.782, 1, 6)
  k.tube(brass, 3.337, 1.782, 0, 0.092, 0.045, 1, 10)
  k.ball(light, 3.337, 1.88, 0, 0.058, 0.091, 0.058)
  k.tube(brass, 3.337, 1.974, 0, 0.077, 0.063, 0.57, 9)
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
    18 * 4,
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
export function evacuation(ship: T.Group, B: number, boats: Lifeboat[], collapsibles: Collapsible[]) {
  const { ropes, attach } = cableKit(ship)
  const rolling = new T.Vector3(),
    anchor = new T.Vector3(),
    base = new T.Vector3(),
    tie = new T.Vector3()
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
  return (time: number | null) => {
    const t = time ?? 0
    ropes.count = blades.count = 0
    ropes.visible = blades.visible = time !== null
    for (const [i, boat] of all.entries()) {
      const { g, r, x, s } = boat
      const folded = 'id' in boat ? (boat as Collapsible) : null
      const id = folded?.id ?? String(boatId(x, s))
      const loose = id === 'A' || id === 'B'
      if (time === null) {
        if (g.parent !== r) r.add(g)
        g.position.set(x, folded?.y ?? B + 0.82, folded?.z ?? s * 11.68)
        g.rotation.set(0, 0, 0)
        if (folded) g.scale.y = loose ? 0.55 : 0.302
        g.children[0].visible = false
        continue
      }
      if (g.parent !== ship) ship.add(g)
      const t0 = loose ? 49 : launch[id]
      const turn = fadeAt(t0, t0 + 1.44, t)
      const drop = fadeAt(t0 + 1.31, t0 + (loose ? 3.02 : 5.04), t)
      const away = Math.max(0, t - t0 - (loose ? 2.66 : 4.99))
      const swing = fadeAt(t0 - 1.06, t0 + 0.06, t)
      g.children[0].visible = !loose && t > t0 - 1.73
      if (folded) g.scale.y = T.MathUtils.lerp(loose ? 0.55 : 0.302, 0.821, fadeAt(t0 - 1.31, t0 - 0.15, t))
      const height = folded ? T.MathUtils.lerp(folded.y, B + 0.816, swing) : B + 0.82
      const startZ = folded ? T.MathUtils.lerp(folded.z, s * 11.68, swing) : s * 11.68
      base.set(x, height + Math.sin(turn * pi) * 0.4, startZ + s * (loose ? 1.2 : 4.673) * turn)
      r.localToWorld(base)
      // Port and starboard tracks diverge in the water. Delay rowing until
      // falls are clear. Move independently of subsequent hull rotations.
      const u = away * fadeAt(0, 1.35, away)
      const dx = loose ? -1.14 : -0.262 + 0.168 * Math.sin(i * 8)
      const xx = x + dx * u + (loose ? 3.1 : 0)
      const zz = s * (16.353 + u * (loose ? 1.18 : 0.747 + 0.211 * (i % 3)))
      rolling.set(xx, 0.054 + 0.053 * Math.sin(t * 1.862 + i) + oceanY(xx, zz, t) * 0.19, zz)
      g.position.copy(base).lerp(rolling, drop)
      const capsize = id === 'B' ? pi * fadeAt(48.682, 50.413, t) : 0
      g.rotation.set(
        (1 - drop) * r.parent!.rotation.x + 0.047 * Math.sin(t + i) * drop + capsize,
        Math.sin(away * 0.16 + i) * 0.241 * drop,
        r.parent!.rotation.z * (1 - drop) + 0.016 * Math.sin(t * 1.36 + i * 2) * drop,
      )
      if (loose) continue
      if (t > t0 - 0.29 && drop < 1) {
        for (const d of sides)
          for (const h of sides) {
            anchor.set(x + 4 * d, B + 3.94, s * (11.78 + h * 0.041))
            r.localToWorld(anchor)
            tie
              .set(3.947 * d * g.scale.x, 0.992 * g.scale.y, h * 0.041)
              .applyQuaternion(g.quaternion)
              .add(g.position)
            attach(anchor, tie)
          }
      }
      if (away > 0) {
        for (const h of sides)
          for (let j = 0; j < 4; j++) {
            const angle = t * 2.8 + i + j * 0.107
            row.position
              .set((j - 1.5) * 1.089, 0.886 * g.scale.y, h * g.scale.z * 1.201)
              .applyQuaternion(g.quaternion)
              .add(g.position)
            row.rotation.set(h * (0.322 + 0.171 * Math.sin(angle)), h * 0.521 * Math.cos(angle), 0, 'YXZ')
            for (const blade of [false, true]) {
              paddle.position.set(0, 0, h * (blade ? 2.178 : 0.85))
              if (blade) paddle.scale.set(0.091, 0.197, 0.709)
              else paddle.scale.set(0.054, 0.054, 3.194)
              paddle.updateWorldMatrix(true, false)
              blades.setMatrixAt(blades.count++, paddle.matrixWorld)
            }
          }
      }
    }
    ropes.instanceMatrix.needsUpdate = blades.instanceMatrix.needsUpdate = true
  }
}
