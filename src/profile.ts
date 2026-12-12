import * as T from 'three'
import { cast } from './cast.ts'
import { coiffure } from './barber.ts'
import { costumes, pi, sides } from './craft.ts'

// Faces, ears and the moving neckline have separate registrations. The ear
// texture follows the projected helix rather than extending along the jaw.
const reference = [
  [
    [74, 284, 25, 65],
    [447, 283, 21, 65],
  ],
  [
    [604, 295, 17, 45],
    [958, 296, 14, 45],
  ],
  [
    [1102, 285, 21, 62],
    [1480, 284, 18, 60],
  ],
  [
    [76, 780, 21, 68],
    [452, 779, 19, 63],
  ],
  [
    [574, 778, 22, 66],
    [986, 774, 16, 66],
  ],
  [
    [1084, 781, 12, 53],
    [1488, 779, 11, 53],
  ],
]
const skin = new T.MeshStandardMaterial({ map: costumes[2], roughness: 0.78, side: T.DoubleSide })
const parts = new Map<number, T.Group>()
const necks = new Map<number, T.Mesh>()
function shell(pos: number[], uv: number[], ind: number[], mat: T.Material) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ind)
  geo.computeVertexNormals()
  const o = new T.Mesh(geo, mat)
  o.castShadow = o.receiveShadow = true
  return o
}
function skinFor(identity: number) {
  const m = cast[identity]
  if (!m.complexion) return skin
  const surface = skin.clone()
  surface.color.setHex(m.complexion)
  return surface
}
function ear(identity: number, s: number) {
  const id = cast[identity].face
  const pos: number[] = [],
    uv: number[] = [],
    ind: number[] = []
  const [cx, cy, rx, ry] = reference[id][s > 0 ? 1 : 0]
  const n = 32
  // Concha, antihelix, triangular fossa, rounded outer helix and back.
  const shape = [
    [0, -0.001],
    [0.21, 0.001],
    [0.42, 0.0048],
    [0.51, 0.0064],
    [0.69, 0.0034],
    [0.8, 0.0055],
    [0.9, 0.0063],
    [0.98, 0.0049],
    [1, 0.001],
    [0.92, -0.002],
    [0.72, -0.005],
    [0.4, -0.005],
    [0, -0.003],
  ]
  const scale = id === 1 ? 0.917 : id === 5 ? 1.06 : 1
  for (const [i, [r, relief]] of shape.entries()) {
    for (let j = 0; j <= n; j++) {
      const a = (j * 2 * pi) / n,
        u = r * Math.sin(a),
        v = r * Math.cos(a)
      const p = pos.length / 3
      const ridge = relief * (0.85 + 0.18 * v) + 0.002 * Math.exp(-19 * ((u + 0.43) ** 2 + (v + 0.2) ** 2))
      const y = 0.099 + scale * 0.031 * v
      const z = 0.012 - scale * (0.016 * u * (1 + v * 0.173) + 0.004 * v) + ridge * 0.423
      const x = 0.0755 * scale + 0.0018 * v + 0.0073 * u + ridge
      pos.push(s * x, y, z)
      uv.push((cx + s * rx * (u + 0.13 * v)) / 1536, 1 - (cy - ry * v) / 1024)
      if (i && j) {
        if (s === 1) ind.push(p - n - 2, p - n - 1, p, p - n - 2, p, p - 1)
        else ind.push(p - n - 2, p, p - n - 1, p - n - 2, p - 1, p)
      }
    }
  }
  return shell(pos, uv, ind, skinFor(identity))
}

export function details(head: T.Group, id: number) {
  if (!parts.has(id)) {
    const g = new T.Group()
    g.add(coiffure(id))
    for (const s of sides) g.add(ear(id, s))
    parts.set(id, g)
  }
  head.add(parts.get(id)!.clone())
}

export function neck(base: T.Group, identity: number) {
  const id = cast[identity].face
  if (!necks.has(identity)) {
    const [cx, cy] = [
      [171, 489],
      [778, 493],
      [1291, 487],
      [154, 793],
      [780, 994],
      [1362, 801],
    ][id]
    const pos: number[] = [],
      uv: number[] = [],
      ind: number[] = []
    const slices = [
      [0.523, 0.078, 0.09, -0.011],
      [0.555, 0.066, 0.078, -0.009],
      [0.591, 0.057, 0.064, 0],
      [0.613, 0.052, 0.057, 0.006],
      [0.643, 0.053, 0.059, 0.008],
      [0.688, 0.059, 0.058, 0.009],
    ]
    for (const [i, [y, w, d, z]] of slices.entries()) {
      for (let j = 0; j <= 40; j++) {
        const a = (j * pi) / 20,
          c = Math.cos(a),
          u = Math.sin(a)
        const muscle = Math.exp(-((Math.abs(c) - 0.48 + (y - 0.61) * 3) ** 2) / 0.025) * 0.0025
        const width = id === 1 ? 0.91 : 1
        const p = pos.length / 3
        pos.push((w + muscle) * width * u, y, z + (d + muscle) * width * c)
        uv.push(
          (cx + u * (id >= 3 ? 15 : 30)) / 1536,
          1 - (cy + Math.sin(a * 1.5) * 4 + (y - 0.61) * 99) / 1024,
        )
        if (i && j) ind.push(p - 42, p - 41, p, p - 42, p, p - 1)
      }
    }
    necks.set(identity, shell(pos, uv, ind, skinFor(identity)))
  }
  base.add(necks.get(identity)!.clone())
}
