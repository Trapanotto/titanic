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

const facings = new Map<number, T.BufferGeometry>()
// Cut two separate lapels along the printed seams. Sample the actual jacket
// geometry at each stitch so the fold curls up from the cloth even over
// the convex chest and the turn of the collar.
export function lapels(
  parent: T.Object3D,
  coat: T.BufferGeometry,
  material: T.MeshStandardMaterial,
  id: number,
) {
  if (id === 4) return
  if (!facings.has(id)) {
    const g = new T.BufferGeometry()
    const pos: number[] = [],
      uv: number[] = [],
      index: number[] = []
    const offset = [0, 0, 9, 13, 9, 11][id]
    const centre = 256 + offset
    const at = projection(coat, id)
    const lady = id === 1,
      uniform = id === 2 || id === 3
    // Source y, inside edge and outside edge at the roll line.
    const profile = lady
      ? [
          [29, 33, 36],
          [48, 30, 42],
          [61, 26, 58],
          [81, 23, 65],
          [88, 22, 54],
          [102, 19, 71],
          [121, 16, 33],
          [149, 11, 17],
          [164, 8, 10],
        ]
      : uniform
        ? [
            [30, 31, 39],
            [57, 44, 62],
            [71, 41, 89],
            [75, 40, 65],
            [84, 37, 102],
            [99, 30, 89],
            [123, 18, 65],
            [143, 10, 45],
            [158, 2, 22],
            [169, 1, 3],
          ]
        : [
            [27, 35, 38],
            [46, 42, 56],
            [60, 45, 73],
            [71, 48, 95],
            [77, 50, 78],
            [85, 50, 104],
            [111, 51, 95],
            [155, 51, 83],
            [202, 51, 69],
            [240, 51, 57],
            [249, 51, 52],
          ]
    for (const s of [-1, 1]) {
      let row = 0
      for (let i = 1; i < profile.length; i++) {
        const a = profile[i - 1],
          b = profile[i]
        const count = Math.ceil((b[0] - a[0]) / 7)
        for (let j = i === 1 ? 0 : 1; j <= count; j++) {
          const t = j / count
          const y = a[0] + (b[0] - a[0]) * t
          const lo = a[1] + (b[1] - a[1]) * t
          const hi = a[2] + (b[2] - a[2]) * t
          for (let h = 0; h <= 10; h++) {
            const x = h / 10
            const u = centre + s * (lo + (hi - lo) * x)
            const rise = 0.0027 + 0.0038 * Math.sin(x * pi) + 0.0031 * x
            const p = at(u, y, rise),
              v = pos.length / 3
            pos.push(p.x, p.y, p.z)
            uv.push(2 + ((id % 3) * 512 + u) / 1536, 1 - (Math.floor(id / 3) * 512 + y) / 1024)
            if (row && h) {
              if (s < 0) index.push(v - 12, v - 11, v, v - 12, v, v - 1)
              else index.push(v - 12, v, v - 11, v - 12, v - 1, v)
            }
          }
          row++
        }
      }
    }
    if (id === 2)
      for (const s of [-1, 1])
        for (let row = 0; row <= 9; row++) {
          const v = (row / 9) * 2 - 1
          for (let col = 0; col <= 10; col++) {
            const x = col / 10
            const u = 265 + s * x * 36
            const y = 38 + v * (8 + 11 * x)
            const fold = (0.008 + 0.006 * Math.cos(v * 3 * pi) * x + 0.003 * x) * (1 - 0.18 * x ** 4)
            const p = at(u, y, fold)
            const i = pos.length / 3
            pos.push(p.x, p.y, p.z)
            uv.push(2 + (1024 + u) / 1536, 1 - y / 1024)
            if (row && col) {
              if (s < 0) index.push(i - 12, i - 11, i, i - 12, i, i - 1)
              else index.push(i - 12, i, i - 11, i - 12, i - 1, i)
            }
          }
        }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    facings.set(id, g)
  }
  const mesh = new T.Mesh(facings.get(id)!, material)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
}
