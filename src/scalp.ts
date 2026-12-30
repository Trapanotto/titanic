import * as T from 'three'
import { cast } from './cast.ts'
import { pi } from './craft.ts'

export interface Root {
  x: number
  y: number
  z: number
  u: number
  v: number
}

// Follow the temples, top of the ear and mastoid instead of intersecting
// a generic sphere with every portrait. Measurements are in millimetres.
export function scalp(geometry: T.BufferGeometry, identity: number, count: number) {
  const { position: p, uv, secondary } = geometry.attributes
  const index = geometry.index!.array
  const bands = 24
  const zones: number[][] = Array.from({ length: bands * 4 }, () => [])
  // A radial plane crosses two opposite sectors. A triangle entirely on
  // the same side of both boundary planes cannot intersect any ray between.
  const side = (a: number, b: number, c: number) =>
    a < 0 && b < 0 && c < 0 ? -1 : a > 0 && b > 0 && c > 0 ? 1 : 0
  // Short horizontal bands limit the number of triangle tests during
  // construction. Neither the ray tests nor the root tables run per frame.
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (secondary.getZ(a) < 0) continue
    const ya = p.getY(a) * 100,
      yb = p.getY(b) * 100,
      yc = p.getY(c) * 100
    const lo = Math.max(0, Math.floor(Math.min(ya, yb, yc)))
    const hi = Math.min(bands - 1, Math.floor(Math.max(ya, yb, yc)))
    const xa = p.getX(a),
      xb = p.getX(b),
      xc = p.getX(c)
    const za = p.getZ(a) + 0.005,
      zb = p.getZ(b) + 0.005,
      zc = p.getZ(c) + 0.005
    // Signs of x cos(angle) - z sin(angle) at 45-degree intervals.
    // At 180 degrees the first plane returns with the opposite sign.
    const d0 = side(xa, xb, xc)
    const d45 = side(xa - za, xb - zb, xc - zc)
    const d90 = -side(za, zb, zc)
    const d135 = -side(xa + za, xb + zb, xc + zc)
    for (let k = lo; k <= hi; k++) {
      if (!d0 || d0 !== d45) zones[k].push(i)
      if (!d45 || d45 !== d90) zones[k + bands].push(i)
      if (!d90 || d90 !== d135) zones[k + 2 * bands].push(i)
      if (!d135 || d135 !== -d0) zones[k + 3 * bands].push(i)
    }
  }
  const member = cast[identity]
  const high = member.face === 5 ? 2 : member.face === 1 ? -6 : -3
  const shape = identity * 0.826
  // Without a hat the whole hairline shows: a taller forehead that recedes at
  // the temples, and sideburns down to the middle of the ear.
  const cropped = member.hat === 'bare' && member.coat !== 1 ? 1 : 0
  const upswept = member.hat === 'bare' && member.coat === 1 ? 1 : 0
  function sample(j: number, height?: number, edge = false): Root {
    const a = (2 * pi * j) / count - pi,
      cs = Math.cos(a),
      sn = Math.sin(a)
    const bump = (c: number, w: number) => Math.exp(-(((cs - c) / w) ** 2))
    const hairline =
      height ??
      105 +
        59 * cs +
        10 * cs * cs +
        high * bump(0.87, 0.26) +
        5.1 * bump(0.74, 0.143) -
        (15.8 + 17 * cropped) * bump(0.357, cropped ? 0.105 : 0.139) +
        21 * bump(0.116, 0.179) +
        upswept * 15 * bump(1, 0.42) +
        cropped * (8 * bump(1, 0.24) + 14 * bump(0.71, 0.13)) -
        // Round the ear and down behind it, not straight across to the nape.
        cropped * 17 * bump(-0.44, 0.27) +
        1.29 * Math.cos(12 * a - shape) +
        0.71 * Math.sin(18 * a + 0.527) +
        3.1 * Math.sin(4 * a + shape) * cs
    const y = hairline * 0.001
    const sx = sn * 0.08,
      sz = cs * (cs > 0 ? 0.109 : 0.101)
    const root = { x: 0, y: hairline, z: 0, u: 0, v: 0 }
    let furthest = -Infinity
    const steep = Math.abs(sx) > Math.abs(sz)
    const sector = sx * sz >= 0 ? (steep ? 1 : 0) : steep ? 2 : 3
    for (const i of zones[Math.floor(100 * y) + sector * bands]) {
      // Signed distances to the horizontal and radial planes. Their
      // crossing gives barycentric coordinates on the triangle.
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2]
      const da = p.getX(a) * sz - (p.getZ(a) + 0.005) * sx
      const db = p.getX(b) * sz - (p.getZ(b) + 0.005) * sx
      const dc = p.getX(c) * sz - (p.getZ(c) + 0.005) * sx
      if ((da < 0 && db < 0 && dc < 0) || (da > 0 && db > 0 && dc > 0)) continue
      const ya = p.getY(a) - y,
        yb = p.getY(b) - y,
        yc = p.getY(c) - y
      const den = (yb - ya) * (dc - da) - (yc - ya) * (db - da)
      if (Math.abs(den) < 1e-13) continue
      const u = (yb * dc - yc * db) / den,
        v = (yc * da - ya * dc) / den,
        w = 1 - u - v
      if (Math.min(u, v, w) < -1e-6) continue
      const x = p.getX(a) * u + p.getX(b) * v + p.getX(c) * w
      const z = p.getZ(a) * u + p.getZ(b) * v + p.getZ(c) * w
      const r = x * sx + z * sz
      if (r <= furthest) continue
      furthest = r
      root.x = x * 1000
      root.z = z * 1000
      root.u = uv.getX(a) * u + uv.getX(b) * v + uv.getX(c) * w
      root.v = uv.getY(a) * u + uv.getY(b) * v + uv.getY(c) * w
    }
    // The skin ends just below this height on a low forehead. Start on its edge.
    if (furthest === -Infinity && height === undefined) return sample(j, hairline - 0.6, true)
    if (furthest === -Infinity && edge && hairline > 100) return sample(j, hairline - 0.6, true)
    return root
  }
  return { roots: Array.from({ length: count }, (_, j) => sample(j)), sample }
}
