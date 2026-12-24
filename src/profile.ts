import * as T from 'three'
import { cast } from './cast.ts'
import { coiffure } from './barber.ts'
import { costumes, pi, sides } from './craft.ts'
import { flesh, lift } from './flesh.ts'

// Faces, ears and the moving neckline have separate registrations. The ear
// texture follows the projected helix rather than extending along the jaw.
const reference = [
  [
    [75, 282, 19, 54],
    [445, 282, 16, 54],
  ],
  [
    // This sitter's coiffure obscures both upper helices. Use a
    // complete pair from the same atlas and keep the wearer's tint.
    [1106, 286, 17, 53],
    [1473, 286, 15, 53],
  ],
  [
    [1106, 286, 17, 53],
    [1473, 286, 15, 53],
  ],
  [
    [70, 773, 12, 51],
    [462, 773, 12, 51],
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
  color: new T.Color().setScalar(lift),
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
  surface.color.setHex(m.complexion).multiplyScalar(lift)
  return surface
}
function ears(identity: number) {
  const id = cast[identity].face
  const pos: number[] = [],
    uv: number[] = [],
    ind: number[] = []
  const n = 32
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
        const fork = Math.exp(-21 * ((u + 0.04) ** 2 + (v - 0.47) ** 2))
        const hollow = Math.exp(-9 * (u * u + (v + 0.15) ** 2))
        const ridge = relief * (0.84 + 0.19 * v) + 0.00346 * tragus + 0.00143 * lobe + 0.00144 * fork
        const y = 0.1 + scale * (0.0305 * v - 0.00246 * lobe + 0.00104 * u)
        const z = 0.012 - scale * (0.0164 * u * (1 + v * 0.217) + 0.006 * v) + ridge * 0.423 + 0.002 * lobe
        // Recess the inner attachment into the temple, leaving the
        // helix and tragus clear of the surrounding skin.
        const root = T.MathUtils.smoothstep(-u, 0.46, 0.99) * 0.0046
        const attach = (id === 1 ? 0.0032 : 0.00055) * (0.85 + 0.15 * v) + 0.00074 * hollow
        const x = 0.077 * scale + 0.00261 * v + 0.00527 * u + ridge - 0.0018 * Math.max(0, -v) - root + attach
        pos.push(s * x, y, z)
        uv.push((cx + s * rx * (u + 0.16 * v + 0.07 * tragus)) / 1536, 1 - (cy - ry * (v - 0.097 * u)) / 1024)
        if (i && j) {
          if (s === 1) ind.push(p - n - 2, p - n - 1, p, p - n - 2, p, p - 1)
          else ind.push(p - n - 2, p, p - n - 1, p - n - 2, p - 1, p)
        }
      }
    }
  }
  const ears = shell(pos, uv, ind, skinFor(identity))
  const normal = ears.geometry.attributes.normal
  const average = new T.Vector3(),
    last = new T.Vector3()
  // The helix wraps back to the first point. Join the normals across
  // that UV seam and average the two concha poles.
  for (let i = 0; i < normal.count; i += n + 1) {
    const ring = (i / (n + 1)) % shape.length
    const step = ring === 0 || ring === shape.length - 1 ? 1 : n
    average.set(0, 0, 0)
    for (let j = 0; j <= n; j += step) average.add(last.fromBufferAttribute(normal, i + j))
    average.normalize()
    for (let j = 0; j <= n; j += step) normal.setXYZ(i + j, average.x, average.y, average.z)
  }
  return ears
}

export function details(head: T.Group, id: number, skin: T.BufferGeometry) {
  if (!parts.has(id)) {
    const g = new T.Group()
    g.add(coiffure(id, skin))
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
      [0.624, 0.049, 0.054, 0.007],
      [0.638, 0.05, 0.054, 0.008],
      [0.651, 0.052, 0.055, 0.01],
      [0.664, 0.055, 0.057, 0.013],
      [0.676, 0.059, 0.058, 0.015],
      [0.694, 0.042, 0.044, 0.017],
      [0.708, 0.001, 0.001, 0.017],
    ]
    const clipped = cast[identity].coat !== 1
    const pinned = !clipped && cast[identity].hat === 'bare'
    const stubble = new T.Color(cast[identity].hair).multiplyScalar(0.6)
    const rgb: number[] = [],
      indices: number[] = [],
      weights: number[] = []
    const tint = worker
      ? new T.Color(cast[identity].complexion ?? 0xfff9f4).multiplyScalar(lift)
      : flesh(identity)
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
        const ao = 1 - (0.29 + 0.22 * Math.max(c, 0)) * T.MathUtils.smoothstep(y, 0.603, 0.653)
        const blend = T.MathUtils.smoothstep(y, 0.603, 0.692)
        // Clipped hair fades out down the nape instead of ending at the skull.
        // Under hair that is pinned up only a soft shade is left of it.
        const clip =
          clipped || pinned
            ? (pinned ? 0.8 : 0.2) *
              T.MathUtils.smoothstep(-c + 0.09 * Math.sin(9 * a), pinned ? 0.18 : 0.02, pinned ? 0.72 : 0.5) *
              T.MathUtils.smoothstep(
                y + 0.003 * Math.sin(17 * a) + 0.002 * Math.sin(29 * a),
                pinned ? 0.642 : 0.612,
                pinned ? 0.682 : 0.676,
              )
            : 0
        rgb.push(
          T.MathUtils.lerp(tint.r, stubble.r, clip) * ao,
          T.MathUtils.lerp(tint.g, stubble.g, clip) * ao,
          T.MathUtils.lerp(tint.b, stubble.b, clip) * ao,
        )
        indices.push(0, 1, 0, 0)
        weights.push(1 - blend, blend, 0, 0)
        const width = id === 1 ? 0.91 : 1
        const p = pos.length / 3
        // Continue the back of the neck up into the occipital curve.
        // The front and the collar retain their original attachments.
        const nape = T.MathUtils.smoothstep(-c, 0, 0.85) * T.MathUtils.smoothstep(y, 0.6, 0.672)
        // Short hair leaves less room at the back than a chignon or a hat.
        const sweep =
          (pinned ? 0.011 : cast[identity].hat === 'bare' && id !== 1 ? 0.022 : 0.027) *
          T.MathUtils.smoothstep(y, 0.612, 0.69)
        const rear = -0.047 - sweep + (1 + c) * (0.055 + sweep * 0.9)
        // The trapezius widens towards the skull. Without it the head sits on the
        // neck like a lid.
        const flare = clipped
          ? 0.013 * T.MathUtils.smoothstep(-c, -0.25, 0.45) * T.MathUtils.smoothstep(y, 0.618, 0.672)
          : 0
        // The open work shirt lies lower at the back than a stiff collar.
        const tucked = worker && c < 0 ? 0.016 * -c * (1 - T.MathUtils.smoothstep(y, 0.555, 0.592)) : 0
        pos.push(
          (w + muscle + flare) * width * u,
          y,
          T.MathUtils.lerp(z + (d + muscle + larynx) * width * c, rear, nape) + tucked,
        )
        if (worker) {
          // The work shirt is open. Continue the skin from the very same
          // garment atlas, leaving the registration fixed at the collar.
          const t = T.MathUtils.smoothstep(y, 0.565, 0.689)
          uv.push((772 + u * (44 - 23 * t)) / 1536, 1 - (519 + t * 33 + 3 * Math.sin(4 * a + 4 * t)) / 1024)
        } else {
          // Cross the swatch on the bias, including along the side of
          // the neck where a cylindrical frontal projection collapses.
          const t = (y - 0.603) * 36
          const h = id === 3 || id === 5 ? 14 : 9
          uv.push(
            (cx + Math.sin(a * 3 + t) * (id >= 3 ? 16 : 25) + 6 * Math.sin(3 * a - t)) / 1536,
            1 - (cy + Math.cos(a * 5 - t * 1.5) * h) / 1024,
          )
        }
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
