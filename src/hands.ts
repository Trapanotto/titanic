import * as T from 'three'
import { clamp, pi, costumes } from './craft.ts'

// The reference images end at the cuff. Sculpt the wrist and fingers in
// centimetre-scale rings instead of stretching sleeve pixels across the palm.
type Section = [length: number, x: number, z: number, radius: number, depth: number, light: number]
const known = new Map<string, T.BufferGeometry>()
const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })
const work = new T.MeshStandardMaterial({ map: costumes[3], vertexColors: true, roughness: 0.77 })
const colours = [0xd2987d, 0xe3b29b, 0xd59c85, 0xc18d73, 0xa96f57, 0xce987e]
function handShape(id: number, side: number, distant: boolean, worker: boolean) {
  const key = [id, side, distant, worker].join('/')
  if (known.has(key)) return known.get(key)!
  const pos: number[] = [],
    index: number[] = [],
    rgb: number[] = []
  const flesh = new T.Color(worker ? 0xfff9f5 : colours[id])
  const uv: number[] = []
  const relaxed: number[] = []
  const gesture: number[] = []
  let fingerNumber = -1
  function rings(rows: Section[], count: number, finger = false) {
    for (let i = 0; i < rows.length; i++) {
      const [y, x, z, w, d, value] = rows[i]
      const prev = rows[Math.max(0, i - 1)],
        next = rows[Math.min(rows.length - 1, i + 1)]
      const turn = Math.atan2(next[1] - prev[1], next[0] - prev[0])
      const cos = Math.cos(turn),
        sin = Math.sin(turn)
      for (let j = 0; j < count; j++) {
        const a = (j * 2 * pi) / count,
          u = Math.sin(a),
          v = Math.cos(a)
        const tendon = !finger
          ? Math.cos(4 * pi * v) * 0.031 * Math.exp(-(((y - 0.069) / 0.03) ** 2)) * Math.max(0, u)
          : 0
        const r = w * u * (1 + tendon)
        const p = pos.length / 3
        pos.push(side * (x + cos * r), -y + sin * r, z + v * d)
        if (!distant) {
          const thumb = fingerNumber === 4
          const t = finger ? clamp((y - (thumb ? 0.044 : 0.097)) / (thumb ? 0.086 : 0.075)) : 0
          const fold = (0.036 - 0.003 * fingerNumber) * t
          // Independent flexion from the knuckles to the fingertips.
          // A relaxed palm cups, an explanatory gesture opens the hand.
          relaxed.push(-side * fold * (1 - 0.24 * t), fold * t, thumb ? -0.026 * t : -0.001 * t)
          gesture.push(
            side * t * (thumb ? 0.013 : 0.022),
            -0.004 * t,
            thumb ? 0.007 * t : (fingerNumber - 1.5) * 0.006 * t,
          )
        }
        if (worker) {
          // Register the back of the hand to the rolled-sleeve portrait.
          // Keep nail beds slightly pinker and darken the palm creases.
          uv.push(
            ((side < 0 ? 537 : 994) + (z + v * d) * 247 + 3 * u) / 1536,
            1 - (984 - y * 471 + u * 6) / 1024,
          )
        }
        const nail = finger && i > rows.length - 6 && Math.abs(v) < 0.601 && u > 0.5
        const shade = (worker ? 0.16 + 0.87 * value : value) * (1 - 0.16 * clamp(-u)) * (nail ? 1.24 : 1)
        rgb.push(flesh.r * shade, flesh.g * shade * (nail ? 1.06 : 1), flesh.b * shade * (nail ? 1.16 : 1))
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
      const l = [0.066, 0.08, 0.087, 0.081][i]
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
        const curl = 0.0315 - i * 0.0037
        const u = t ** 2 * curl
        rows.push([
          0.094 + t * l - u * 0.246,
          0.0045 - u,
          z * (1 + 0.143 * t) + 0.0015 * t * t,
          r * radius,
          r * radius * 0.981,
          v,
        ])
      }
      fingerNumber = i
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

const cuff = new T.CylinderGeometry(0.036, 0.034, 0.027, 24)
const enamel = new T.MeshStandardMaterial({ color: 0xf2e9d9, roughness: 0.61 })
const link = new T.SphereGeometry(0.005, 10, 8)
const gold = new T.MeshStandardMaterial({ color: 0xb68647, roughness: 0.31, metalness: 0.55 })
export function hand(elbow: T.Bone, id: number, s: number, distant: boolean, face = id) {
  const wrist = new T.Mesh(handShape(face, s, distant, id === 4), id === 4 ? work : skin)
  wrist.name = 'Hand'
  wrist.position.set(s * 0.014, -0.247, -0.004)
  if (id === 1) wrist.scale.setScalar(0.898)
  wrist.castShadow = wrist.receiveShadow = true
  elbow.add(wrist)
  if (!distant && id !== 4) {
    const cuffMesh = new T.Mesh(cuff, enamel)
    cuffMesh.name = 'Cuff'
    cuffMesh.position.set(s * 0.014, -0.247, -0.004)
    cuffMesh.scale.z = 1.065
    const stud = new T.Mesh(link, gold)
    stud.position.set(s * 0.036, -0.008, 0.002)
    cuffMesh.add(stud)
    elbow.add(cuffMesh)
  }
  return wrist
}
