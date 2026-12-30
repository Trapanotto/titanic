import * as T from 'three'
import { Craft, brass, pi, type Finish } from './craft.ts'

// Recover the actual garment surface from the UV triangle containing each
// fastening. This keeps three-dimensional accessories seated on curved cloth.
const registered = new Map<number, T.BufferGeometry>()
function projection(g: T.BufferGeometry, id: number) {
  const p = g.attributes.position,
    uv = g.attributes.uv.array,
    idx = g.getIndex()!.array
  const target = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    q = new T.Vector3()
  let previous = NaN
  const row: number[] = []
  return (u: number, v: number, raise = 0.002) => {
    target.set(2 + ((id % 3) * 512 + u) / 1536, 1 - (Math.floor(id / 3) * 512 + v) / 1024, 0)
    // Nearly all triangles miss the stitch. Reject them before computing
    // barycentric weights, leaving room for the tolerance at shared edges.
    const x = target.x,
      y = target.y,
      margin = 0.00002
    // Stitches run in horizontal rows. Preserve triangle order where the
    // print overlaps so a shared edge still selects the same surface.
    if (previous !== y) {
      previous = y
      row.length = 0
      for (let i = 0; i < idx.length; i += 3) {
        const ay = uv[2 * idx[i] + 1],
          by = uv[2 * idx[i + 1] + 1],
          cy = uv[2 * idx[i + 2] + 1]
        if (y >= Math.min(ay, by, cy) - margin && y <= Math.max(ay, by, cy) + margin) row.push(i)
      }
    }
    for (const i of row) {
      const ia = idx[i],
        ib = idx[i + 1],
        ic = idx[i + 2]
      const ax = uv[2 * ia],
        bx = uv[2 * ib],
        cx = uv[2 * ic]
      if (x < Math.min(ax, bx, cx) - margin || x > Math.max(ax, bx, cx) + margin) continue
      a.set(ax, uv[2 * ia + 1], 0)
      b.set(bx, uv[2 * ib + 1], 0)
      c.set(cx, uv[2 * ic + 1], 0)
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
const pearl = new T.MeshStandardMaterial({
  color: 0xe6d7b8,
  roughness: 0.31,
  metalness: 0.1,
})
const horn = new T.MeshStandardMaterial({ color: 0x332622, roughness: 0.29 })
const buttonTop = new T.SphereGeometry(1, 12, 7)
const buttonEdge = new T.TorusGeometry(1, 0.112, 4, 12)
const link = new T.TorusGeometry(1, 0.255, 4, 10)
const linen = new T.MeshStandardMaterial({ color: 0xfff4e2 })
const trim = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.39,
  metalness: 0.24,
})

// All the fittings on one coat share a rigid transform. Bake their small
// meshes into one indexed batch per pattern, reused by every passenger.
function fittings(craft: Craft) {
  const pos: number[] = [],
    rgb: number[] = [],
    indices: number[] = []
  const v = new T.Vector3()
  for (const { geometry, transforms, material } of craft.bins.values()) {
    const tint = (material as T.MeshStandardMaterial).color
    const points = geometry.attributes.position
    for (const m of transforms) {
      const start = pos.length / 3
      for (let i = 0; i < points.count; i++) {
        v.fromBufferAttribute(points, i).applyMatrix4(m)
        pos.push(v.x, v.y, v.z)
        rgb.push(tint.r, tint.g, tint.b)
      }
      for (const i of geometry.index!.array) indices.push(start + i)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function fasten(parent: T.Object3D, g: T.BufferGeometry, id: number) {
  if (!registered.has(id)) {
    const k = new Craft(),
      at = projection(g, id)
    const button = (u: number, v: number, r: number, mat: Finish) => {
      const { x, y, z } = at(u, v)
      const tilt = Math.atan2(x * 0.7, z)
      k.put(buttonTop, mat, [x, y, z], [r, r, r * 0.47], [0, tilt, 0])
      k.put(buttonEdge, mat, [x, y, z + r * 0.293], [r * 0.811, r * 0.811, r * 0.811], [0, tilt, 0])
    }
    if (id === 0 || id === 5) {
      const old = id === 5
      for (const h of old ? [143, 179, 215, 256, 293, 333] : [172, 217, 264, 317, 369])
        button(old ? 275 : 264, h, 0.0089, horn)
      // Free-hanging Albert chain. Alternate the orientation of adjacent links.
      const start = old ? 277 : 273
      for (let j = 0; j < 41; j++) {
        const q = j / 40
        const p = at(start + (old ? 54 : 48) * q ** 1.435, (old ? 256 : 260) + 73 * q + 17 * Math.sin(q * pi))
        k.put(
          link,
          brass,
          [p.x, p.y, p.z + 0.005 * Math.sin(q * pi)],
          [0.00356, 0.00356, 0.00356],
          [0, j % 2 ? 1.111 : -0.091, 0],
        )
      }
      // Folded handkerchief. The linen is tucked into the actual breast
      // pocket and rises in two overlapping peaks towards the sleeve.
      const u0 = old ? 351 : 340
      for (let i = 0; i < 2; i++) {
        const corners = [
          at(u0 + i * 9, 172 + i * 4, 0.003 + i * 0.004),
          at(u0 + 18 + i * 7, 150 + i * 7, 0.012 + i * 0.003),
          at(u0 + 28 + i * 5, 165 + i * 5, 0.005 + i * 0.004),
          at(u0 + 16 + i * 5, 164 + i * 4, 0.016 + i * 0.004),
        ]
        const peak = new T.BufferGeometry()
        peak.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            corners.flatMap((v) => v.toArray()),
            3,
          ),
        )
        peak.setIndex([0, 3, 1, 1, 3, 2, 2, 3, 0])
        k.put(peak, linen, [0, 0, 0])
      }
    }
    if (id === 1) {
      for (const v of [92, 111, 134, 158, 182, 207, 232, 256, 279, 302, 322]) button(261, v, 0.0055, pearl)
      const { x, y, z } = at(259, 51, 0.006)
      const tilt = 0.716
      for (let j = 0; j < 22; j++) {
        const a = (j * 2 * pi) / 22
        k.put(
          buttonTop,
          brass,
          [x + 0.021 * Math.cos(a), y + 0.015 * Math.sin(a), z - tilt * 0.015 * Math.sin(a)],
          [0.0027, 0.0027, 0.0027],
        )
      }
      k.ball(0x6a341b, x, y, z, 0.019, 0.015, 0.009)
      k.ball(pearl, x + 0.001, y + 0.003, z + 0.008, 0.006, 0.007, 0.003)
      k.ball(pearl, x, y - 0.004, z + 0.0115, 0.01, 0.004, 0.002)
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
      // Rectangular slides lying on the actual curved shoulder straps.
      for (const u of [153, 373]) {
        for (const v of [161, 295]) {
          const c = u + (v === 161 ? 0 : u === 153 ? 13 : -6)
          const tip = (x: number, y: number): [number, number, number] => {
            const p = at(c + x, v + y, 0.0095)
            return [p.x, p.y, p.z]
          }
          for (const end of [-1, 1]) {
            k.rod(brass, tip(-14, 6 * end), tip(14, 6 * end), 0.0016, 9)
            k.rod(brass, tip(14 * end, -6), tip(14 * end, 6), 0.0013, 9)
          }
          k.rod(brass, tip(-15, 0), tip(15, 0), 0.0029, 10)
        }
      }
      for (const v of [115, 164, 213]) button(265, v, 0.0065, pearl)
      for (const u of [146, 195, 340, 382]) button(u, 368, 0.008, horn)
    }
    registered.set(id, fittings(k))
  }
  const piece = new T.Mesh(registered.get(id)!, trim)
  piece.name = 'Fastenings'
  piece.receiveShadow = true
  parent.add(piece)
}

const facings = new Map<number, T.BufferGeometry>()
// Cut two separate lapels along the printed seams. Sample the actual jacket
// geometry at each stitch so the fold curls up from the cloth even over
// the convex chest and the turn of the collar.
export function lapels(coat: T.BufferGeometry, id: number) {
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
    const profile =
      id === 4
        ? [
            [7, 43, 50],
            [21, 40, 54],
            [46, 32, 56],
            [55, 25, 52],
            [68, 20, 36],
            [87, 11, 21],
            [109, 2, 8],
            [115, 1, 3],
          ]
        : lady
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
    // Follow each suspender over the chest with a convex woven strap
    // and two narrow leather ends that meet the trouser buttons.
    if (id === 4) {
      const strap = (points: number[][]) => {
        let row = 0
        for (let j = 1; j < points.length; j++) {
          const [v0, u0, b0] = points[j - 1],
            [v1, u1, b1] = points[j]
          const rows = Math.ceil((v1 - v0) / 6)
          for (let i = j === 1 ? 0 : 1; i <= rows; i++) {
            const t = i / rows
            const y = v0 + (v1 - v0) * t
            for (let h = 0; h <= 8; h++) {
              const v = h / 4 - 1
              const u = u0 + (u1 - u0) * t + (b0 + (b1 - b0) * t) * v
              const p = at(u, y, 0.002 + 0.005 * (1 - v ** 6))
              const start = pos.length / 3
              pos.push(p.x, p.y, p.z)
              uv.push((512 + u) / 1536 + 2, 1 - (512 + y) / 1024)
              if (row && h) index.push(start - 10, start, start - 9, start - 10, start - 1, start)
            }
            row++
          }
        }
      }
      strap([
        [46, 184, 7],
        [61, 174, 11],
        [96, 160, 12],
        [161, 153, 13],
        [256, 163, 13],
        [294, 167, 13],
        [305, 167, 11],
      ])
      strap([
        [43, 338, 7],
        [61, 347, 11],
        [96, 361, 12],
        [161, 371, 13],
        [256, 367, 13],
        [294, 364, 13],
        [305, 364, 11],
      ])
      for (const [from, to] of [
        [167, 146],
        [167, 195],
        [364, 340],
        [364, 382],
      ]) {
        strap([
          [303, from, 7],
          [317, from + (to - from) * 0.24, 4],
          [367, to, 5],
          [373, to, 3],
        ])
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
  return facings.get(id)!
}
