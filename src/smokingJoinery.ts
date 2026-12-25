import * as T from 'three'
import { Craft, half, pi, sides, light, group, clamp, type Tick, type Finish, type XYZ } from './craft.ts'
import { fabrics } from './smokingMaterials.ts'

const archCache = new Map<number, T.ShapeGeometry>()
const spring = 2.59,
  sill = 1.05
function arch(w: number) {
  if (archCache.has(w)) return archCache.get(w)!
  const shape = new T.Shape()
  shape.moveTo(-w / 2, sill)
  shape.lineTo(w / 2, sill)
  shape.lineTo(w / 2, spring)
  shape.absarc(0, spring, w / 2, 0, pi, false)
  shape.closePath()
  const g = new T.ShapeGeometry(shape, 20),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    g.attributes.uv.setXY(i, 0.5 + p.getX(i) / w, (p.getY(i) - sill) / (spring - sill + w / 2))
  archCache.set(w, g)
  return g
}
const curves = new Map<string, T.BufferGeometry>()
export function mould(k: Craft, mat: Finish, points: XYZ[], r: number, x = 0, y = 0, z = 0, yaw = 0, n = 20) {
  const key = JSON.stringify([r, points, n])
  let geo = curves.get(key)
  if (!geo) {
    geo = new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), n, r, 7)
    curves.set(key, geo)
  }
  k.put(geo, mat, [x, y, z], [1, 1, 1], [0, yaw, 0])
}
export function frame(
  k: Craft,
  mat: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  t = 0.026,
  d = t * 1.2,
) {
  for (const s of sides) {
    k.box(mat, x + (s * (w - t)) / 2, y, z, t, h, d)
    k.box(mat, x, y + (s * (h - t)) / 2, z, w - 2 * t, t, d)
  }
}
function sconce(k: Craft, x: number, y: number, z: number) {
  const { bronze: b, pearl } = fabrics()
  k.ball(b, x, y, z, 0.066, 0.139, 0.045)
  k.rod(b, [x, y - 0.188, z + 0.05], [x, y + 0.028, z + 0.107], 0.017)
  k.ball(b, x, y - 0.183, z + 0.05, 0.027, 0.039, 0.027)
  for (const i of [-1, 0, 1]) {
    const h = y + (i ? 0 : 0.1)
    const a = x + i * 0.128
    mould(
      k,
      b,
      [
        [0, 0, 0],
        [i * 0.085, -0.054, 0.054],
        [i * 0.124, i ? -0.031 : 0.05, 0.1],
        [i * 0.128, i ? 0.02 : 0.12, 0.133],
      ],
      0.012,
      x,
      y,
      z + 0.084,
      0,
      8,
    )
    k.tube(b, a, h + 0.031, z + 0.217, 0.043, 0.026, 1, 12)
    k.tube(pearl, a, h + 0.093, z + 0.217, 0.021, 0.108, 1, 12)
    k.ball(light, a, h + 0.191, z + 0.217, 0.031, 0.052, 0.031)
  }
}
export function pilaster(k: Craft, x: number, y: number, z: number, height: number, r: number) {
  const { polished: wood, edge, bronze: b } = fabrics()
  k.tube(wood, x, y + height / 2, z, r, height, 1, 20)
  for (let i = 0; i < 10; i++) {
    const a = i * 0.62832
    k.tube(edge, x + r * Math.cos(a), y + height / 2, z + r * Math.sin(a), r * 0.119, height - 0.18, 1, 6)
  }
  for (const a of [0, 0.058, height - 0.106, height - 0.047]) {
    k.tube(wood, x, y + a + 0.02, z, r * 1.33, 0.043, 1, 16)
    k.tube(b, x, y + a + 0.045, z, r * 1.21, 0.009, 1, 16)
  }
  k.box(wood, x, y + height + 0.014, z, r * 3.04, 0.035, r * 3.04)
  for (const s of sides) {
    k.ring(edge, x + r * 0.936 * s, y + height - 0.051, z + r, r * 0.493, r * 0.16)
    k.ball(b, x + r * 0.936 * s, y + height - 0.051, z + r, r * 0.18)
  }
}
// The outward-facing side of every workshop panel points down local +z.
export function panel(
  k: Craft,
  x: number,
  z: number,
  yaw: number,
  w: number,
  h: number,
  which: 'wood' | 'glass' | 'light' | 'mirror',
  seed = 0,
) {
  const a = new Craft()
  const { polished, edge, walnut, recess, strip, run, pearl, panes } = fabrics()
  a.box(walnut, 0, h / 2, -0.057, w + 0.003, h, 0.114)
  a.box(recess, 0, 0.447, 0.014, w - 0.207, 0.472, 0.032)
  frame(a, polished, 0, 0.447, 0.037, w - 0.161, 0.56, 0.048, 0.056)
  frame(a, edge, 0, 0.447, 0.059, w - 0.237, 0.484, 0.013)
  for (const [y, t, d] of [
    [0.065, 0.13, 0.088],
    [0.142, 0.032, 0.109],
    [0.76, 0.107, 0.097],
    [0.834, 0.029, 0.127],
    [0.996, 0.038, 0.102],
    [h - 0.47, 0.039, 0.074],
    [h - 0.162, 0.065, 0.108],
    [h - 0.09, 0.059, 0.165],
    [h - 0.038, 0.07, 0.239],
  ]) {
    a.box(y === 0.142 || y === 0.834 ? edge : polished, 0, y, d * 0.5, w + 0.002, t, d)
  }
  a.box(strip, 0, h - 0.313, 0.021, w - 0.115, 0.222, 0.025)
  a.box(strip, 0, 0.917, 0.024, w - 0.13, 0.121, 0.018)
  for (const side of sides) {
    a.box(polished, side * (w / 2 - 0.035), 1.667, 0.034, 0.065, 3.199, 0.073)
    a.box(run, side * (w / 2 - 0.151), 2.118, 0.061, 0.154, 2.044, 0.027)
    a.box(edge, side * (w / 2 - 0.062), 2.123, 0.079, 0.012, 2.123, 0.023)
  }
  if (which === 'glass' || which === 'mirror') {
    const clear = Math.min(1.233, w - 0.556)
    if (which === 'glass') {
      a.put(arch(clear), panes[seed % panes.length], [0, 0, 0.065])
      // Saddle bars and glazing beads hold the hand-painted panels.
      for (const v of [1.181, 1.808, 2.52]) a.box(0x473728, 0, v, 0.081, clear, 0.012, 0.015)
      a.box(0x473728, 0, spring, 0.08, clear, 0.03, 0.022)
      a.box(0x473728, 0, (spring + sill) * 0.5, 0.075, 0.008, spring - sill, 0.012)
    } else {
      a.glass(0, (sill + spring) * 0.5 + 0.001, 0.077, clear, spring - sill)
      // A carved shell above the mirror fills the arch.
      for (let i = -7; i <= 7; i++) {
        const u = (i * pi) / 15
        a.rod(
          edge,
          [0, spring, 0.094],
          [Math.sin(u) * clear * 0.47, spring + Math.cos(u) * clear * 0.47, 0.094],
          0.018,
        )
      }
      a.ball(pearl, 0, spring, 0.127, 0.096, 0.065, 0.019)
      a.box(polished, 0, spring, 0.102, clear, 0.041, 0.074)
    }
    const points: XYZ[] = Array.from({ length: 17 }, (_, i) => [
      Math.cos((i * pi) / 16) * clear * 0.5,
      Math.sin((i * pi) / 16) * clear * 0.5,
      0,
    ])
    mould(a, polished, points, 0.056, 0, spring, 0.093)
    mould(a, edge, points, 0.026, 0, spring, 0.149)
    for (let i = 1; i <= 23; i++) {
      const angle = (i * pi) / 24
      a.box(
        pearl,
        Math.cos(angle) * clear * 0.5,
        spring + Math.sin(angle) * clear * 0.5,
        0.176,
        0.017,
        0.035,
        0.009,
        0,
        0,
        angle - half,
      )
    }
    for (const d of sides) pilaster(a, d * (clear / 2 + 0.056), 1.032, 0.112, spring - 1.071, 0.046)
    a.box(polished, 0, 1.019, 0.106, clear + 0.263, 0.074, 0.203)
    a.box(edge, 0, 1.052, 0.121, clear + 0.29, 0.018, 0.235)
  } else {
    const b = w - 0.517
    a.box(recess, 0, 2.125, 0.037, b, 2.021, 0.053)
    for (const [j, mat] of [polished, edge, walnut].entries())
      frame(a, mat, 0, 2.13, 0.069 + j * 0.016, b - j * 0.058, 2.08 - j * 0.061, 0.031)
    if (which === 'light') {
      a.box(run, 0, 2.091, 0.078, Math.min(0.53, b - 0.192), 1.774, 0.015)
      sconce(a, 0, 2.131, 0.12)
    }
  }
  k.merge(a, x, 0, z, yaw)
}

export function entrance(k: Craft, x: number, z: number, h: number, w: number, d: number) {
  const { walnut, polished, edge, strip, run, bronze } = fabrics()
  k.box(walnut, x, h - (h - d) * 0.5, z, w, h - d, 0.175)
  for (const s of sides) {
    const sx = x + (w / 2 + 0.076) * s
    k.box(walnut, sx, d / 2, z, 0.146, d, 0.234)
    k.box(polished, sx, d / 2, z - 0.128, 0.113, d, 0.05)
    k.box(run, sx, d / 2, z - 0.156, 0.089, d - 0.11, 0.011)
    k.box(bronze, sx - s * 0.061, d / 2, z - 0.14, 0.013, d, 0.03)
  }
  k.box(polished, x, d + 0.081, z - 0.103, w + 0.327, 0.162, 0.114)
  k.box(strip, x, d + 0.081, z - 0.166, w + 0.294, 0.128, 0.014)
  k.box(walnut, x, d + 0.23, z - 0.101, w + 0.428, 0.135, 0.209)
  k.box(edge, x, d + 0.316, z - 0.102, w + 0.462, 0.038, 0.211)
  k.box(strip, x, h - 0.313, z - 0.107, w, 0.207, 0.021)
  frame(k, edge, x, d + 0.668, z - 0.109, w - 0.171, 0.548)
}

const rotationGlass = new T.MeshStandardMaterial({
  color: 0x8db9c4,
  transparent: true,
  depthWrite: false,
  opacity: 0.21,
  roughness: 0.14,
  metalness: 0.24,
})
export function revolving(k: Craft, root: T.Group, ticks: Tick[], x: number, z: number, h: number) {
  const { bronze: b, polished: p, strip, walnut } = fabrics()
  k.box(walnut, x, (2.45 + h) / 2, z + 0.063, 2.117, h - 2.45, 0.184)
  k.box(strip, x, h - 0.314, z + 0.167, 2.02, 0.217, 0.021)
  frame(k, p, x, 2.888, z + 0.18, 1.864, 0.571, 0.032)
  k.tube(p, x, 2.408, z, 1.127, 0.221, 1, 48)
  for (const y of [2.331, 2.475, 0.011]) k.ring(b, x, y, z, 1.09, 0.015, half)
  for (const side of sides) {
    const arc = new Craft()
    for (let j = -5; j <= 5; j++) {
      const u = j * 0.116
      arc.box(rotationGlass, Math.cos(u) * 1.067, 1.155, Math.sin(u) * 1.067, 0.015, 2.306, 0.125, -u)
      for (const y of [0.15, 2.169])
        arc.box(p, Math.cos(u) * 1.067, y, Math.sin(u) * 1.067, 0.063, 0.272, 0.133, -u)
      if (j === -5 || j === 5 || j === 0)
        arc.tube(b, Math.cos(u) * 1.063, 1.15, Math.sin(u) * 1.063, 0.034, 2.29)
    }
    k.merge(arc, x, 0, z, side > 0 ? 0 : pi)
  }
  // The two opposing leaves rotate into side pockets to maintain a continuous
  // clear lane for a freely moving visitor, including the return crossing.
  const rotors: T.Group[] = []
  for (const s of sides) {
    const a = new Craft()
    a.box(rotationGlass, s * 0.509, 1.225, 0, 0.938, 1.81, 0.029)
    a.box(p, s * 0.515, 0.169, 0, 1.023, 0.314, 0.048)
    a.box(p, s * 0.515, 2.212, 0, 1.023, 0.158, 0.051)
    for (const i of [0.041, 1.012]) a.box(p, s * i, 1.147, 0, 0.057, 2.291, 0.053)
    for (const y of [0.342, 1.007, 2.128]) a.box(b, s * 0.509, y, 0, 0.936, 0.046, 0.055)
    for (const d of sides) {
      a.rod(b, [s * 0.26, 0.999, d * 0.085], [s * 0.834, 0.999, d * 0.085], 0.016)
      for (const r of [0.26, 0.834]) a.rod(b, [s * r, 1, d * 0.085], [s * r, 1, d * 0.022], 0.016)
    }
    const rotor = group(root, x + s * 1.025, 0, z)
    a.bake(group(rotor, -s * 1.025))
    rotors.push(rotor)
  }
  let amount = 0
  ticks.push((_, dt) => {
    const v = root.userData.tourView
    const open = v && Math.abs(v.x - x) < 2.46 && Math.abs(v.z - z) < 2.9
    amount = clamp(amount + (open ? 1 : -1) * dt * 1.38)
    root.userData.ajar = amount
    const target = amount * amount * (3 - 2 * amount) * half
    for (const rotor of rotors) rotor.rotation.y = target
  })
}

export function chandelier(k: Craft, x: number, y: number, z: number, n: number) {
  const { bronze: b, pearl } = fabrics()
  const a = new Craft()
  a.tube(b, 0, -0.027, 0, 0.113, 0.052, 1, 16)
  a.ball(b, 0, -0.076, 0, 0.083, 0.063, 0.083)
  a.tube(b, 0, -0.15, 0, 0.031, 0.165)
  a.ball(b, 0, -0.226, 0, 0.061)
  a.ball(pearl, 0, -0.293, 0, 0.031, 0.057, 0.031)
  for (let i = 0; i < n; i++) {
    const t = (2 * pi * i) / n
    mould(
      a,
      b,
      [
        [0, -0.156, 0],
        [0.142, -0.134, 0],
        [0.224, -0.045, 0],
        [0.304, -0.079, 0],
        [0.324, -0.139, 0],
      ],
      0.013,
      0,
      0,
      0,
      t,
      10,
    )
    mould(
      a,
      b,
      [
        [0, -0.213, 0],
        [0.101, -0.225, 0],
        [0.153, -0.174, 0],
        [0.125, -0.146, 0],
      ],
      0.009,
      0,
      0,
      0,
      t,
      7,
    )
    const X = 0.325 * Math.cos(t),
      Z = -0.325 * Math.sin(t)
    a.tube(b, X, -0.155, Z, 0.06, 0.038, 1, 12)
    a.tube(pearl, X, -0.184, Z, 0.066, 0.018, 1, 12)
    a.ball(light, X, -0.27, Z, 0.071, 0.115, 0.071)
  }
  k.merge(a, x, y, z, 0, n > 4 ? 1.064 : 0.788)
}

const plaster = 0xe2d5bd
export function rose(k: Craft, x: number, y: number, z: number, r: number) {
  const corners: XYZ[] = [
    [0, 0, 1],
    [0.236, 0, 0.965],
    [0.473, 0, 0.892],
    [0.498, 0, 0.722],
    [0.707, 0, 0.707],
    [0.722, 0, 0.498],
    [0.89, 0, 0.473],
    [0.964, 0, 0.236],
    [1, 0, 0],
  ]
  for (let j = 0; j < 4; j++) {
    for (const off of [0, 0.071])
      mould(
        k,
        plaster,
        corners.map(([u, v, w]) => [u * (r - off), v, w * (r - off)]),
        off ? 0.017 : 0.035,
        x,
        y - 0.018,
        z,
        j * half,
        28,
      )
  }
}
