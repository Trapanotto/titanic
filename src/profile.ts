import * as T from 'three'
import { costumes, pi, sides, tiles } from './craft.ts'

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
function ear(id: number, s: number) {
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
  return shell(pos, uv, ind, skin)
}

function tresses(id: number) {
  const lady = id === 1,
    old = id === 5
  const mat = new T.MeshStandardMaterial({
    map: tiles[27],
    color: [0xd19562, 0xe7be9a, 0x997264, 0xb08c7a, 0xb67b4c, 0xfff1d9][id],
    roughness: 0.58,
    side: T.DoubleSide,
  })
  // The same strands are grey on the older passenger and auburn on the others.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    vec3 locks=texture2D(map,vMapUv).rgb;
    float l=dot(locks,vec3(.42,.46,.12));
    diffuseColor.rgb*=mix(vec3(.024),vec3(.245),smoothstep(.009,.155,l));`,
    )
  }
  if (old) {
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      float l=dot(texture2D(map,vMapUv).rgb,vec3(.42,.46,.12));
      diffuseColor.rgb*=mix(vec3(.308),vec3(.79),smoothstep(.008,.119,l));`,
      )
    }
  }
  const pos: number[] = [],
    uv: number[] = [],
    ind: number[] = []
  const n = 136,
    layers = 30
  for (let i = 0; i <= layers; i++) {
    const v = i / layers
    for (let j = 0; j <= n; j++) {
      const a = (j * 2 * pi) / n,
        u = Math.sin(a),
        c = Math.cos(a)
      const back = (1 - c) / 2
      const waves =
        0.5 * Math.cos(9 * a - 7 * v) + 0.31 * Math.sin(13 * a + 6 * v) + 0.19 * Math.sin(23 * a + 4 * v)
      const ridge = waves * (lady ? 0.006 : 0.0021) + Math.sin(62 * a + 6 * v) * 0.00049
      const atTemple = Math.max(0, 1.0 - Math.abs(c - 0.386) * 5)
      const low = 0.116 + 0.059 * c - 0.014 * back ** 1.5 - 0.024 * atTemple + 0.004 * waves
      const height = id === 2 ? 0.234 : id === 4 ? 0.208 : 0.219
      const y = low + (height - low) * Math.sin((v * pi) / 2) + ridge
      const lift = Math.min(1, (y - 0.123) / 0.113)
      const width =
        (0.084 + ridge + (lady ? 0.013 : 0.001) + (id === 5 ? 0.004 : 0)) *
        Math.sqrt(Math.max(0.001, 1 - Math.max(0, lift) ** 2))
      const atNape = 1 - (0.22 * Math.max(0, 0.094 - y)) / 0.063
      const taper = Math.min(1, 0.829 + 8 * v)
      const r = width * atNape * taper * Math.min(1, (1 - v) * 8)
      const x = r * u + 0.015 * Math.sin(1.38 + 2 * v) * v
      const z = -0.018 + c * r * (c > 0 ? 1.316 : 1.142)
      const p = pos.length / 3
      pos.push(x, y, z)
      uv.push(
        (j / n) * 4 + v * 0.332 + 0.035 * Math.sin(3 * a + v * 2.12),
        1.58 * v + 0.1 * Math.cos(6 * a - 5 * v),
      )
      if (i && j) ind.push(p - n - 2, p - n - 1, p, p - n - 2, p, p - 1)
    }
  }
  return shell(pos, uv, ind, mat)
}
export function details(head: T.Group, id: number) {
  if (!parts.has(id)) {
    const g = new T.Group()
    g.add(tresses(id))
    for (const s of sides) g.add(ear(id, s))
    parts.set(id, g)
  }
  head.add(parts.get(id)!.clone())
}

export function neck(base: T.Group, id: number) {
  if (!necks.has(id)) {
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
    necks.set(id, shell(pos, uv, ind, skin))
  }
  base.add(necks.get(id)!.clone())
}
