import * as T from 'three'
import { Craft, brass, pi, type Finish } from './craft.ts'

// Recover the actual garment surface from the UV triangle containing each
// fastening. This keeps three-dimensional accessories seated on curved cloth.
const registered = new Map<number, T.Group>()
function projection(g: T.BufferGeometry, id: number) {
  const p = g.attributes.position,
    uv = g.attributes.uv,
    idx = g.getIndex()!
  const target = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    q = new T.Vector3()
  return (u: number, v: number, raise = 0.002) => {
    target.set(2 + ((id % 3) * 512 + u) / 1536, 1 - (Math.floor(id / 3) * 512 + v) / 1024, 0)
    for (let i = 0; i < idx.count; i += 3) {
      const ia = idx.getX(i),
        ib = idx.getX(i + 1),
        ic = idx.getX(i + 2)
      a.set(uv.getX(ia), uv.getY(ia), 0)
      b.set(uv.getX(ib), uv.getY(ib), 0)
      c.set(uv.getX(ic), uv.getY(ic), 0)
      if (!T.Triangle.getBarycoord(target, a, b, c, q) || Math.min(q.x, q.y, q.z) < -0.00001) continue
      const point = a
        .fromBufferAttribute(p, ia)
        .multiplyScalar(q.x)
        .addScaledVector(b.fromBufferAttribute(p, ib), q.y)
        .addScaledVector(c.fromBufferAttribute(p, ic), q.z)
      point.z += raise
      return point
    }
    throw Error('Unmapped garment accessory ' + [id, u, v])
  }
}
const pearl = new T.MeshStandardMaterial({ color: 0xe6d7b8, roughness: 0.31, metalness: 0.1 })
const horn = new T.MeshStandardMaterial({ color: 0x332622, roughness: 0.29 })
export function fasten(parent: T.Object3D, g: T.BufferGeometry, id: number) {
  if (!registered.has(id)) {
    const k = new Craft(),
      at = projection(g, id)
    const button = (u: number, v: number, r: number, mat: Finish) => {
      const { x, y, z } = at(u, v)
      k.ball(mat, x, y, z, r, r, r * 0.47)
      k.ring(mat, x, y, z + r * 0.293, r * 0.811, r * 0.092)
    }
    if (id === 0 || id === 5) {
      const old = id === 5
      for (const h of old ? [143, 179, 215, 256, 293, 333] : [172, 217, 264, 317, 369])
        button(old ? 275 : 264, h, 0.0089, horn)
      // Free-hanging Albert chain. Alternate the orientation of adjacent links.
      const start = old ? 274 : 268
      for (let j = 0; j < 41; j++) {
        const q = j / 40
        const p = at(start + (old ? 58 : 53) * q ** 1.435, (old ? 258 : 262) + 73 * q + 32 * Math.sin(q * pi))
        k.ring(brass, p.x, p.y, p.z + 0.009 * Math.sin(q * pi), 0.00356, 0.00092, 0, j % 2 ? 1.111 : -0.091)
      }
    }
    if (id === 1) {
      for (const v of [92, 111, 134, 158, 182, 207, 232, 256, 279, 302, 322]) button(261, v, 0.0055, pearl)
      const { x, y, z } = at(259, 51, 0.003)
      for (let j = 0; j < 22; j++) {
        const a = (j * 2 * pi) / 22
        k.ball(brass, x + 0.021 * Math.cos(a), y + 0.015 * Math.sin(a), z, 0.0027)
      }
      k.ball(0x6a341b, x, y, z, 0.019, 0.014, 0.004)
      k.ball(pearl, x + 0.001, y + 0.002, z + 0.004, 0.006, 0.007, 0.003)
      k.ball(pearl, x, y - 0.005, z + 0.004, 0.01, 0.004, 0.002)
    }
    if (id === 2 || id === 3) {
      const navy = id === 3
      for (const u of navy ? [227, 325] : [222, 314])
        for (const v of navy ? [188, 257, 323, 392] : [206, 275, 345, 420]) {
          button(u, v, 0.0127, brass)
          const { x, y, z } = at(u, v, 0.0084)
          k.box(brass, x, y, z, 0.0019, 0.012, 0.002)
          k.box(brass, x, y + 0.003, z, 0.007, 0.0017, 0.002)
        }
    }
    if (id === 4) {
      for (const u of [153, 365]) {
        const { x, y, z } = at(u, 165)
        k.box(brass, x, y, z, 0.042, 0.009, 0.006, u === 153 ? -0.92 : 0.96)
      }
    }
    const root = new T.Group()
    k.bake(root)
    registered.set(id, root)
  }
  parent.add(registered.get(id)!.clone())
}
