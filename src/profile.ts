import * as T from 'three'
import { cast } from './cast.ts'
import { coiffure } from './barber.ts'
import { costumes, pi, sides } from './craft.ts'

// Faces, ears and the moving neckline have separate registrations. The ear
// texture follows the projected helix rather than extending along the jaw.
const reference = [
  [
    [75, 282, 19, 54],
    [445, 282, 16, 54],
  ],
  [
    [612, 306, 12, 31],
    [952, 304, 11, 32],
  ],
  [
    [1106, 286, 17, 53],
    [1473, 286, 15, 53],
  ],
  [
    [75, 777, 16, 54],
    [460, 777, 14, 54],
  ],
  [
    [576, 777, 19, 56],
    [977, 774, 15, 53],
  ],
  [
    [1083, 774, 9, 48],
    [1492, 774, 9, 48],
  ],
]
const skin = new T.MeshStandardMaterial({
  map: costumes[2],
  roughness: 0.78,
  side: T.DoubleSide,
})
const workSkin = new T.MeshStandardMaterial({
  map: costumes[3],
  vertexColors: true,
  roughness: 0.71,
  side: T.DoubleSide,
})
const parts = new Map<number, T.Group>()
const necks = new Map<number, T.BufferGeometry>()
const throat = new T.MeshStandardMaterial({
  map: costumes[2],
  vertexColors: true,
  roughness: 0.73,
  side: T.DoubleSide,
})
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
function ears(identity: number) {
  const id = cast[identity].face
  const pos: number[] = [],
    uv: number[] = [],
    ind: number[] = []
  const n = 24
  // Concha, antihelix, triangular fossa, rounded outer helix and back.
  const shape = [
    [0, 0.0028],
    [0.21, 0.0036],
    [0.38, 0.0048],
    [0.5, 0.0068],
    [0.69, 0.0034],
    [0.8, 0.0061],
    [0.9, 0.0071],
    [0.98, 0.0057],
    [1, 0.0033],
    [0.97, 0],
    [0.83, -0.003],
    [0.64, -0.0056],
    [0, -0.008],
  ]
  const scale = id === 1 ? 0.917 : id === 5 ? 1.06 : 1
  for (const s of sides) {
    const [cx, cy, rx, ry] = reference[id][s > 0 ? 1 : 0]
    for (const [i, [r, relief]] of shape.entries()) {
      for (let j = 0; j <= n; j++) {
        const a = (j * 2 * pi) / n,
          u = r * Math.sin(a),
          v = r * Math.cos(a)
        const p = pos.length / 3
        const tragus = Math.exp(-15 * ((u + 0.47) ** 2 + (v + 0.17) ** 2))
        const lobe = Math.exp(-8 * ((u + 0.09) ** 2 + (v + 0.82) ** 2))
        const ridge = relief * (0.84 + 0.19 * v) + 0.00346 * tragus + 0.00143 * lobe
        const y = 0.1 + scale * (0.0305 * v - 0.00246 * lobe + 0.00104 * u)
        const z = 0.012 - scale * (0.0164 * u * (1 + v * 0.217) + 0.006 * v) + ridge * 0.423 + 0.002 * lobe
        // Recess the inner attachment into the temple, leaving the
        // helix and tragus clear of the surrounding skin.
        const root = T.MathUtils.smoothstep(-u, 0.46, 0.99) * 0.0046
        const x = 0.077 * scale + 0.0032 * v + 0.006 * u + ridge - 0.0018 * Math.max(0, -v) - root
        pos.push(s * x, y, z)
        uv.push((cx + s * rx * (u + 0.13 * v)) / 1536, 1 - (cy - ry * v) / 1024)
        if (i && j) {
          if (s === 1) ind.push(p - n - 2, p - n - 1, p, p - n - 2, p, p - 1)
          else ind.push(p - n - 2, p, p - n - 1, p - n - 2, p - 1, p)
        }
      }
    }
  }
  return shell(pos, uv, ind, skinFor(identity))
}

export function details(head: T.Group, id: number) {
  if (!parts.has(id)) {
    const g = new T.Group()
    g.add(coiffure(id))
    g.add(ears(id))
    parts.set(id, g)
  }
  head.add(parts.get(id)!.clone())
}

export function neck(base: T.Group, head: T.Group, identity: number) {
  const id = cast[identity].face
  const worker = cast[identity].coat === 4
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
      [0.501, 0.084, 0.102, -0.01],
      [0.534, 0.074, 0.087, -0.009],
      [0.563, 0.063, 0.076, -0.005],
      [0.59, 0.055, 0.066, 0],
      [0.608, 0.05, 0.057, 0.004],
      [0.624, 0.05, 0.055, 0.007],
      [0.638, 0.053, 0.054, 0.008],
      [0.651, 0.056, 0.054, 0.01],
      [0.664, 0.057, 0.052, 0.013],
      [0.676, 0.055, 0.051, 0.013],
      [0.694, 0.042, 0.044, 0.017],
      [0.708, 0.001, 0.001, 0.017],
    ]
    const rgb: number[] = [],
      indices: number[] = [],
      weights: number[] = []
    const tint = new T.Color(cast[identity].complexion ?? 0xfff9f4)
    for (const [i, [y, w, d, z]] of slices.entries()) {
      for (let j = 0; j <= 40; j++) {
        const a = (j * pi) / 20,
          c = Math.cos(a),
          u = Math.sin(a)
        const muscle = Math.exp(-((c - 0.46 + (y - 0.61) * 5.1) ** 2) / 0.034) * 0.0038
        const larynx =
          Math.exp(-((u / 0.24) ** 2 + ((y - 0.603) / 0.017) ** 2)) *
          Math.max(c, 0) *
          (id === 1 ? 0.001 : 0.0035)
        const ao = 1 - (0.24 + 0.18 * Math.max(c, 0)) * T.MathUtils.smoothstep(y, 0.61, 0.664)
        const blend = T.MathUtils.smoothstep(y, 0.603, 0.692)
        rgb.push(tint.r * ao, tint.g * ao, tint.b * ao)
        indices.push(0, 1, 0, 0)
        weights.push(1 - blend, blend, 0, 0)
        const width = id === 1 ? 0.91 : 1
        const p = pos.length / 3
        pos.push((w + muscle) * width * u, y, z + (d + muscle + larynx) * width * c)
        if (worker) {
          // The work shirt is open. Continue the skin from the very same
          // garment atlas, leaving the registration fixed at the collar.
          const t = T.MathUtils.smoothstep(y, 0.565, 0.689)
          uv.push((772 + u * (44 - 23 * t)) / 1536, 1 - (519 + t * 33 + 3 * Math.sin(4 * a + 4 * t)) / 1024)
        } else
          uv.push(
            (cx + u * (id >= 3 ? 15 : 30)) / 1536,
            1 - (cy + Math.sin(a * 2) * 4 + (y - 0.61) * 99) / 1024,
          )
        if (i && j) ind.push(p - 42, p - 41, p, p - 42, p, p - 1)
      }
    }
    const g = shell(pos, uv, ind, throat).geometry
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    necks.set(identity, g)
  }
  // The lower ring is sewn into the collar. Upper rings move with the
  // cranium. Bind in this character's *actual* rest frame on the ship.
  const low = new T.Bone(),
    high = new T.Bone()
  base.add(low)
  head.add(high)
  const mesh = new T.SkinnedMesh(necks.get(identity)!, worker ? workSkin : throat)
  mesh.receiveShadow = mesh.castShadow = true
  base.add(mesh)
  base.updateWorldMatrix(true, true)
  mesh.bind(new T.Skeleton([low, high]))
}
