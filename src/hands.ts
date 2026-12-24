import * as T from 'three'
import { clamp, pi, costumes } from './craft.ts'
import { flesh as fleshOf, lift } from './flesh.ts'

// The reference images end at the cuff. Sculpt the wrist and fingers in
// centimetre-scale rings instead of stretching sleeve pixels across the palm.
type Section = [length: number, x: number, z: number, radius: number, depth: number, light: number]
const known = new Map<string, T.BufferGeometry>()
const skin = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.73,
})
const work = new T.MeshStandardMaterial({
  color: new T.Color().setScalar(lift),
  map: costumes[3],
  vertexColors: true,
  roughness: 0.77,
})
const gloves = new Map<number, T.Material>()
function skinOf(identity: number) {
  if (!gloves.has(identity)) {
    const surface = skin.clone()
    surface.color.copy(fleshOf(identity))
    gloves.set(identity, surface)
  }
  return gloves.get(identity)!
}
function handShape(id: number, side: number, distant: boolean, worker: boolean) {
  const key = [id, side, distant, worker].join('/')
  if (known.has(key)) return known.get(key)!
  const pos: number[] = [],
    index: number[] = [],
    rgb: number[] = []
  const flesh = new T.Color(worker ? 0xfff9f5 : 0xffffff)
  const uv: number[] = []
  const relaxed: number[] = []
  const gesture: number[] = []
  let fingerNumber = -1
  const lengths = [0.063, 0.079, 0.085, 0.079]
  // Use the same three phalanges to place the open, resting and flexed
  // surfaces. Each phalange keeps its length as the hand closes.
  function articulated(t: number, curl: number) {
    const i = fingerNumber
    const extent = lengths[i]
    let x = 0.0045,
      y = 0.094
    for (const [start, end, bend] of [
      [0, 0.48, 0.29],
      [0.48, 0.77, 0.91],
      [0.77, 1, 1.43],
    ]) {
      const angle = (bend + 0.065 * (2 - i)) * curl
      const length = extent * Math.max(0, Math.min(end, t) - start)
      x -= length * Math.sin(angle)
      y += length * Math.cos(angle)
    }
    return { x, y }
  }
  function rings(rows: Section[], count: number, finger = false) {
    for (let i = 0; i < rows.length; i++) {
      const [y, x, z, w, d, value] = rows[i]
      const prev = rows[Math.max(0, i - 1)],
        next = rows[Math.min(rows.length - 1, i + 1)]
      const turn = Math.atan2(next[1] - prev[1], next[0] - prev[0])
      const cos = Math.cos(turn),
        sin = Math.sin(turn)
      const digit = finger && fingerNumber < 4
      const progress = digit ? clamp((y - 0.094) / lengths[fingerNumber]) : 0
      const open = digit ? articulated(progress, 0.11) : undefined
      const rest = digit ? articulated(progress, 0.49) : undefined
      const flexed = digit ? articulated(progress, 1.55) : undefined
      for (let j = 0; j < count; j++) {
        const a = (j * 2 * pi) / count,
          u = Math.sin(a),
          v = Math.cos(a)
        const dorsal = clamp(u)
        const tendon = !finger
          ? -Math.cos(4.23 * pi * v + 0.32) * 0.079 * Math.exp(-(((y - 0.077) / 0.035) ** 2)) * dorsal
          : 0
        const knuckle = finger
          ? i === 5 || i === 8 || i === 1
            ? 1
            : 0.05
          : Math.exp(-(((y - 0.09) / 0.016) ** 2)) * dorsal
        const nail = finger && i >= rows.length - 5 && i <= rows.length - 2 && Math.abs(v) < 0.61 && u > 0.5
        const r = w * u * (1 + tendon + 0.062 * knuckle) + (nail ? 0.00055 : 0)
        const p = pos.length / 3
        pos.push(side * (x + cos * r), -y + sin * r, z + v * d)
        if (!distant) {
          const thumb = fingerNumber === 4
          const t = finger ? clamp((y - (thumb ? 0.044 : 0.097)) / (thumb ? 0.086 : 0.075)) : 0
          if (open && flexed && rest) {
            const spread = fingerNumber - 1.5
            relaxed.push(side * (flexed.x - rest.x), rest.y - flexed.y, -spread * 0.002 * t)
            gesture.push(side * (open.x - rest.x), rest.y - open.y, spread * 0.007 * t)
          } else {
            relaxed.push(-side * 0.016 * t, 0.012 * t, -0.025 * t)
            gesture.push(side * 0.012 * t, -0.004 * t, 0.008 * t)
          }
        }
        if (worker) {
          // Register the back of the hand to the rolled-sleeve portrait.
          // Keep nail beds slightly pinker and darken the palm creases.
          uv.push(
            ((side < 0 ? 537 : 994) + (z + v * d) * 247 + 3 * u) / 1536,
            1 - (984 - y * 471 + u * 6) / 1024,
          )
        }
        const recess = digit ? (0.38 - 0.33 * progress) * Math.abs(v) ** 3 : 0
        const vein = !finger ? Math.exp(-(((v - 0.13 * Math.cos(y * 105) + 0.19) / 0.088) ** 2)) * dorsal : 0
        const ridge = finger && (i === 6 || i === 9) ? 0.12 : 0
        const marrow = knuckle + (finger ? clamp((i - 8) / 6) : 0)
        const shade =
          (worker ? 0.16 + 0.87 * value : value) * (1 - 0.11 * clamp(-u) - recess - ridge + tendon)
        rgb.push(
          flesh.r * shade * (nail ? 1.17 : 1 + 0.043 * marrow - 0.14 * vein),
          flesh.g * shade * (nail ? 1.24 : 1 - 0.122 * marrow),
          flesh.b * shade * (nail ? 1.41 : 1 - 0.11 * marrow + 0.09 * vein),
        )
        if (!i) continue
        const a1 = p,
          b1 = j === 0 ? p + count - 1 : p - 1,
          c1 = b1 - count,
          d1 = a1 - count
        if (side > 0) index.push(c1, a1, d1, c1, b1, a1)
        else index.push(c1, d1, a1, c1, a1, b1)
      }
    }
  }
  const palm: Section[] = [
    [-0.041, 0, 0, 0.029, 0.034, 0.67],
    [-0.009, 0, 0, 0.024, 0.032, 0.77],
    [0.012, 0, 0, 0.021, 0.031, 0.87],
    [0.024, -0.001, 0.002, 0.021, 0.031, 1],
    [0.036, -0.001, 0.005, 0.022, 0.034, 0.93],
    [0.061, -0.003, 0.005, 0.023, 0.041, 1],
    [0.083, -0.002, 0.002, 0.021, 0.043, 0.962],
    [0.097, 0, 0.001, 0.017, 0.041, 0.987],
    [0.104, 0.001, 0, 0.013, 0.037, 0.9],
    [0.11, -0.001, 0.001, 0.006, 0.027, 0.79],
    [0.111, -0.002, 0, 0.0001, 0.0001, 0.65],
  ]
  if (distant) {
    palm.splice(
      7,
      4,
      [0.115, -0.002, 0, 0.018, 0.037, 0.936],
      [0.172, -0.018, 0.005, 0.007, 0.027, 0.893],
      [0.18, -0.02, 0, 0, 0, 0.87],
    )
  }
  rings(palm, distant ? 8 : 32)
  if (!distant) {
    for (let i = 0; i < 4; i++) {
      fingerNumber = i
      const z = (i - 1.5) * 0.0192
      const radius = [0.0086, 0.0094, 0.0098, 0.0095][i]
      const rows: Section[] = []
      for (const [t, r, v] of [
        [0, 1, 0.752],
        [0.124, 1.086, 1.021],
        [0.195, 1.02, 0.966],
        [0.324, 0.912, 0.913],
        [0.447, 0.971, 0.92],
        [0.505, 1, 0.964],
        [0.539, 0.937, 0.85],
        [0.649, 0.831, 0.897],
        [0.742, 0.868, 0.943],
        [0.786, 0.826, 0.874],
        [0.821, 0.824, 0.91],
        [0.909, 0.822, 0.967],
        [0.968, 0.652, 0.935],
        [0.997, 0.31, 0.963],
        [1, 0, 0.96],
      ]) {
        const { x, y } = articulated(t, 0.49)
        rows.push([y, x, z * (1 + 0.102 * t) + 0.002 * t * t, r * radius, r * radius * 0.981, v])
      }
      rings(rows, 16, true)
    }
    fingerNumber = 4
    rings(
      [
        [0.031, -0.003, 0.018, 0.012, 0.013, 0.886],
        [0.046, -0.008, 0.026, 0.016, 0.014, 0.974],
        [0.057, -0.013, 0.032, 0.014, 0.013, 1],
        [0.071, -0.02, 0.038, 0.012, 0.012, 0.958],
        [0.085, -0.026, 0.044, 0.011, 0.012, 0.974],
        [0.096, -0.029, 0.047, 0.011, 0.011, 0.917],
        [0.104, -0.033, 0.048, 0.01, 0.01, 0.886],
        [0.112, -0.036, 0.048, 0.009, 0.01, 0.967],
        [0.122, -0.041, 0.048, 0.008, 0.009, 0.952],
        [0.128, -0.043, 0.048, 0.006, 0.006, 0.915],
        [0.13, -0.043, 0.048, 0, 0, 0.916],
      ],
      16,
      true,
    )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  if (worker) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  if (!distant) {
    g.morphTargetsRelative = true
    g.morphAttributes.position = [
      new T.Float32BufferAttribute(relaxed, 3),
      new T.Float32BufferAttribute(gesture, 3),
    ]
  }
  known.set(key, g)
  return g
}

const enamel = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.51,
})
const cuffs = new Map<number, T.BufferGeometry>()
function frenchCuff(id: number, side: number) {
  const key = (id + 1) * side
  if (cuffs.has(key)) return cuffs.get(key)!
  // An overlapping turnover, a narrow piping line and a single stud
  // registered on the outer fold. Do not mirror the linked stud inwards.
  const pos: number[] = [],
    colors: number[] = [],
    idx: number[] = []
  const linen = new T.Color(id === 1 ? 0xf1dcc1 : 0xf4eddb)
  const n = 26
  const size = id === 1 ? 0.9 : 1
  const rings = [
    [0.022, 0.034, 0.55],
    [0.009, 0.035, 0.76],
    [-0.008, 0.035, 1],
    [-0.009, 0.035, 0.77],
    [-0.011, 0.035, 0.98],
    [-0.014, 0.035, 1],
    [-0.015, 0.033, 0.81],
    [-0.015, 0.025, 0.42],
  ]
  for (const [i, [y, r, light]] of rings.entries()) {
    for (let j = 0; j <= n; j++) {
      const a = pi * 0.5 - 0.24 + (j / n) * (pi * 2 + 0.48)
      const overlap = clamp((j / n - 0.91) / 0.08)
      const radius = r * size + 0.0016 * overlap
      const v = pos.length / 3
      const edge = id === 1 ? 0.0016 * Math.sin(a * 12) : 0
      pos.push(side * Math.sin(a) * radius, y + edge - 0.001 * overlap, Math.cos(a) * radius * 1.09)
      colors.push(linen.r * light, linen.g * light, linen.b * light)
      if (i && j) {
        if (side > 0) idx.push(v - n - 2, v, v - n - 1, v - n - 2, v - 1, v)
        else idx.push(v - n - 2, v - n - 1, v, v - n - 2, v, v - 1)
      }
    }
  }
  const stud = new T.SphereGeometry(0.0056, 10, 7)
  const offset = pos.length / 3
  const point = new T.Vector3()
  for (let j = 0; j < stud.attributes.position.count; j++) {
    point.fromBufferAttribute(stud.attributes.position, j)
    pos.push(side * (0.035 * size + 0.002) + point.x * 0.66, point.y - 0.005, point.z)
    colors.push(0.69, 0.38, 0.105)
  }
  for (const i of stud.index!.array) idx.push(offset + i)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  cuffs.set(key, g)
  return g
}
export function hand(elbow: T.Bone, id: number, s: number, distant: boolean, identity = id) {
  const wrist = new T.Mesh(handShape(id, s, distant, id === 4), id === 4 ? work : skinOf(identity))
  wrist.name = 'Hand'
  wrist.position.set(s * 0.014, -0.247, -0.004)
  if (id === 1) wrist.scale.setScalar(0.898)
  wrist.castShadow = wrist.receiveShadow = true
  elbow.add(wrist)
  if (!distant && id !== 4) {
    const cuffMesh = new T.Mesh(frenchCuff(id, s), enamel)
    cuffMesh.name = 'Cuff'
    cuffMesh.position.set(s * 0.014, -0.247, -0.004)
    cuffMesh.receiveShadow = true
    elbow.add(cuffMesh)
  }
  return wrist
}
