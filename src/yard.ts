import * as T from 'three'
import { Craft, dark, brass, light, coal, cream, half, pi, sides, type XYZ, type Finish } from './craft.ts'

const rope = 0xb1976a,
  wood = '20',
  iron = '24'
const signs = new Map<string, T.Material>()
export function enamel(text: string, pale = false) {
  const key = text + Number(pale)
  if (signs.has(key)) return signs.get(key)!
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 182
  const a = c.getContext('2d')!
  a.fillStyle = pale ? '#e4d8bd' : '#201f1d'
  a.fillRect(0, 0, c.width, c.height)
  a.fillStyle = a.strokeStyle = pale ? '#272930' : '#f3ce80'
  a.lineWidth = 5
  a.strokeRect(11, 11, 746, 160)
  a.lineWidth = 2
  a.strokeRect(19, 19, 730, 144)
  a.font = 'bold 74px Georgia'
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  a.fillText(text, 384, 96, 685)
  const map = new T.CanvasTexture(c)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshStandardMaterial({ map, metalness: 0.25, roughness: 0.45 })
  signs.set(key, material)
  return material
}
// Brass-rimmed glazing, weather sill, dogged hinges and a lit nameboard.
// Origin lies on the exterior face of the bulkhead, facing local +Z.
export function passageDoor(k: Craft, x: number, y: number, z: number, yaw: number, deck: string) {
  const door = new Craft()
  door.box('20', 0, 1.074, 0.042, 1.128, 2.148, 0.082)
  door.box('2', 0, 0.597, 0.094, 0.864, 0.838, 0.033)
  door.box('1', 0, 1.583, 0.095, 0.864, 0.897, 0.032)
  door.tube(dark, 0, 1.582, 0.13, 0.323, 0.045, 1, 36, 0, half)
  door.tube(0x38434d, 0, 1.582, 0.156, 0.289, 0.013, 1, 36, 0, half)
  door.ring(brass, 0, 1.582, 0.167, 0.313, 0.03)
  door.ring(brass, 0, 1.582, 0.174, 0.274, 0.01)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    door.ball(brass, 0.314 * Math.cos(a), 1.582 + 0.314 * Math.sin(a), 0.194, 0.012)
  }
  for (const s of sides) {
    door.box('20', s * 0.588, 1.09, 0.123, 0.106, 2.18, 0.226)
    door.box(brass, s * 0.556, 1.109, 0.242, 0.018, 2.189, 0.017)
    door.box(cream, s * 0.673, 1.101, 0.067, 0.051, 2.202, 0.131)
    door.box('1', s * 0.491, 1.04, 0.127, 0.046, 1.994, 0.058)
    for (const yy of [0.163, 1.051, 1.112, 2.041]) door.box('20', 0, yy, 0.124, 0.943, 0.041, 0.058)
  }
  for (const yy of [0.289, 0.963, 1.914]) {
    door.tube(brass, -0.527, yy, 0.176, 0.031, 0.166)
    door.box(brass, -0.459, yy, 0.161, 0.169, 0.061, 0.024)
  }
  door.box(brass, 0.387, 0.997, 0.161, 0.102, 0.274, 0.021)
  door.tube(brass, 0.387, 1.012, 0.201, 0.036, 0.092, 1, 14, 0, half)
  door.ball(brass, 0.387, 1.012, 0.259, 0.054)
  door.ball(coal, 0.387, 0.938, 0.177, 0.008, 0.017, 0.006)
  door.box('20', 0, 2.206, 0.114, 1.421, 0.133, 0.244)
  door.box(brass, 0, 2.36, 0.109, 1.302, 0.234, 0.083)
  door.box(enamel(deck + '  ·  PASSAGE'), 0, 2.36, 0.16, 1.265, 0.202, 0.026)
  door.box('20', 0, 2.539, 0.192, 1.484, 0.082, 0.398)
  door.box(brass, 0, 2.508, 0.384, 1.494, 0.038, 0.041)
  door.box('20', 0, 0.034, 0.132, 1.349, 0.068, 0.336)
  door.box(brass, 0, 0.068, 0.171, 1.097, 0.009, 0.188)
  hangingLamp(door, 0.863, 2.127, 0.236)
  door.box(brass, 0.863, 2.317, 0.12, 0.083, 0.056, 0.238)
  k.merge(door, x, y, z, yaw)
}
export function companion(k: Craft, x: number, y: number, direction: number) {
  const a = new Craft()
  a.box('16/2/1', 0, 1.232, -1.373, 3.243, 2.768, 2.746)
  a.box(cream, 0, 2.664, -1.349, 3.484, 0.135, 2.966)
  a.box('21/2/2', 0, 2.743, -1.349, 3.407, 0.056, 2.929)
  a.box(dark, 0, 0.142, -1.373, 3.27, 0.244, 2.761)
  for (const s of sides) {
    a.box(cream, s * 1.557, 1.302, 0.053, 0.118, 2.616, 0.126)
    a.tube(cream, s * 1.29, 1.29, 0.113, 0.053, 2.58)
    for (const h of [0.161, 1.232, 2.479]) a.tube(brass, s * 1.29, h, 0.113, 0.065, 0.043)
    a.rod('20', [s * 1.633, 1.107, -0.026], [s * 1.633, 1.107, -2.708], 0.034)
    for (let i = 0; i < 6; i++) {
      const v = s * (0.32 + 0.152 * i)
      a.box(0x65747a, v, 2.834, -1.377, 0.088, 0.109, 1.13)
    }
    a.box(cream, s * 0.831, 2.806, -1.377, 1.389, 0.118, 1.299)
  }
  passageDoor(a, 0, 0, 0, 0, 'B DECK')
  k.merge(a, x, y, 0, direction * half)
}
export function deckFittings(k: Craft, a: number, b: number, y: number, w: number) {
  for (const s of sides) {
    const wall = new Craft()
    for (let x = a + 2.2; x < b - 1; x += 4.4) {
      wall.box(cream, x, 1.53, 0.021, 0.05, 3.06, 0.062)
      for (let j = 0; j < 14; j++) wall.ball(0xe4decf, x, 0.13 + j * 0.211, 0.061, 0.017)
      wall.box(0x9b927d, x, 2.679, 0.143, 0.124, 0.19, 0.077)
      wall.tube(brass, x, 2.56, 0.196, 0.107, 0.072)
      wall.ball(light, x, 2.479, 0.196, 0.061, 0.094, 0.061)
      wall.ring(brass, x, 2.464, 0.196, 0.084, 0.012, half)
      for (const d of sides) wall.rod(brass, [x + d * 0.078, 2.565, 0.196], [x + d * 0.038, 2.38, 0.196], 0.007)
    }
    for (let x = a + 2.2; x < b - 1; x += 13.2) {
      wall.tube(cream, x, 1.48, 0.183, 0.072, 2.96)
      for (const h of [0.2, 1.29, 2.46]) wall.tube(0xb9ad96, x, h, 0.183, 0.09, 0.044)
    }
    wall.box(cream, (a + b) / 2, 2.715, 0.137, b - a, 0.046, 0.069)
    wall.box(0x88705d, (a + b) / 2, 0.19, 0.092, b - a, 0.022, 0.05)
    for (const bin of wall.bins.values()) for (const m of bin.transforms) if (s < 0) m.elements[12] *= -1
    k.merge(wall, 0, y, (s * w) / 2, s > 0 ? 0 : pi)
  }
}
export function buoy(k: Craft, x: number, y: number, z: number, s: number) {
  const a = new Craft()
  a.ring(0xe8dfc8, 0, 0, 0, 0.354, 0.086)
  a.ring(rope, 0, 0, 0, 0.493, 0.015)
  for (let i = 0; i < 4; i++) {
    const angle = (i + 0.5) * half,
      u = Math.cos(angle),
      v = Math.sin(angle)
    for (let j = -2; j <= 2; j++)
      a.rod(
        0xae542d,
        [u * 0.35 - v * (j - 1) * 0.029, v * 0.35 + u * (j - 1) * 0.029, 0],
        [u * 0.35 - v * j * 0.029, v * 0.35 + u * j * 0.029, 0],
        0.089,
        12,
      )
    a.rod(rope, [u * 0.36, v * 0.36, 0.075], [u * 0.493, v * 0.493, 0], 0.017)
  }
  for (const d of sides) {
    a.rod(brass, [d * 0.24, -0.31, -0.14], [d * 0.24, -0.31, 0.08], 0.029)
    a.rod(brass, [d * 0.24, -0.31, 0.08], [d * 0.24, -0.19, 0.106], 0.026)
  }
  k.merge(a, x, y, z, s > 0 ? pi : 0)
}
export function hoist(k: Craft, x: number, y: number, z: number, s: number) {
  const a = new Craft()
  a.tube(cream, 0, 0.151, 0, 0.264, 0.302)
  for (const h of [0.04, 0.29, 0.55, 1.83, 2.31, 2.48]) a.tube(0xc8c0b1, 0, h, 0, 0.186, 0.068)
  for (let i = 0; i < 10; i++)
    a.tube(dark, 0.22 * Math.sin(i * 0.628), 0.32, 0.22 * Math.cos(i * 0.628), 0.026, 0.061, 1, 6)
  for (const d of sides) {
    a.box(cream, d * 0.161, 1.35, 0, 0.042, 0.641, 0.401)
    a.rod(cream, [d * 0.16, 1.14, 0], [d * 0.16, 0.28, 0.264], 0.038)
    a.tube(dark, d * 0.207, 1.47, 0, 0.129, 0.077, 1, 20, 0, 0, half)
    a.ring(brass, d * 0.254, 1.47, 0, 0.084, 0.009, 0, half)
    a.ball(brass, d * 0.268, 1.47, 0, 0.042)
    a.rod(rope, [d * 0.072, 3.91, 1.719], [d * 0.072, 1.42, 1.72], 0.014)
    a.rod(rope, [d * 0.072, 3.75, 0.77], [d * 0.072, 1.39, 0.18], 0.016)
    a.rod(cream, [d * 0.125, 2.132, 0], [d * 0.125, 3.65, 0.881], 0.043)
  }
  a.rod(dark, [0.262, 1.47, 0], [0.295, 1.177, 0.135], 0.026)
  a.rod(wood, [0.293, 1.177, 0.135], [0.443, 1.177, 0.135], 0.039)
  for (const dy of [1.78, 3.71]) {
    a.tube(coal, 0, dy, 1.73, 0.126, 0.122, 1, 24, 0, 0, half)
    a.tube(rope, 0, dy, 1.73, 0.077, 0.154, 1, 24, 0, 0, half)
  }
  a.shade(0, 0, 1.04)
  k.merge(a, x, y, z, s > 0 ? 0 : pi)
}
export function shipBoat(k: Craft) {
  // Lapstrake shell defined by stations along the keel. Each strake has a lip.
  const steps = 36
  const point = (i: number, t: number, s: number): XYZ => {
    const u = (i / steps) * 2 - 1
    const flare = Math.pow(Math.max(0, 1 - u * u), 0.76)
    return [
      u * (4.21 + 0.36 * t),
      -0.339 + 1.158 * t + 0.32 * u * u,
      s * (0.028 + 1.326 * flare * Math.sqrt(t)),
    ]
  }
  const shell = new T.BufferGeometry(),
    vertices: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  for (const s of sides)
    for (let j = 0; j < 8; j++)
      for (let i = 0; i <= steps; i++) {
        const lower = point(i, j / 8, s),
          upper = point(i, (j + 1) / 8, s)
        lower[2] += 0.018 * s
        const n = vertices.length / 3
        vertices.push(...lower, ...upper)
        uv.push(i / 8, 0, i / 8, 1)
        if (i) indices.push(n - 2, n, n - 1, n - 1, n, n + 1)
        if (i > 0 && i % 3 === 0)
          k.rod(wood, [lower[0], lower[1], lower[2] * 0.95], [upper[0], upper[1], upper[2] * 0.95], 0.021)
      }
  shell.setIndex(indices)
  shell.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shell.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shell.computeVertexNormals()
  const hullPaint = new T.MeshStandardMaterial({ color: 0xe9e3cf, roughness: 0.5, side: T.DoubleSide })
  k.put(shell, hullPaint, [0, 0, 0])
  for (let i = 0; i < steps; i++) {
    const [x, y, w] = point(i, 1, 1)
    for (const s of sides) {
      k.rod(wood, point(i, 1, s), point(i + 1, 1, s), 0.053)
      k.rod(cream, point(i, 0.125, s), point(i + 1, 0.125, s), 0.024)
      const line = (i: number): XYZ => {
        const p = point(i, 1, s)
        p[2] += 0.077 * s
        p[1] -= 0.31 * Math.sin((i * pi) / 6) ** 2
        return p
      }
      k.rod(rope, line(i), line(i + 1), 0.018)
    }
    if (i % 4 === 2) k.box('0', x, y - 0.104, 0, 0.294, 0.073, w * 1.64)
    if (i % 3 === 1) k.box('0', x * 0.96, 0.143 + y * 0.09, 0, 0.27, 0.038, w * 0.76)
  }
  k.box(wood, 0, -0.31, 0, 6.52, 0.093, 0.106)
  for (const s of sides) k.rod(cream, [s * 4.185, -0.038, 0], [s * 4.59, 1.193, 0], 0.08)
}
export function windlass(k: Craft, x: number, y: number, z: number) {
  const a = new Craft()
  a.shade(0, 0, 2.84)
  a.tube(iron, 0, 0.097, 0, 0.938, 0.194, 1, 42)
  for (let j = 0; j < 16; j++) {
    const u = Math.sin((j * pi) / 8),
      v = Math.cos((j * pi) / 8)
    a.tube(dark, 0.828 * u, 0.214, 0.828 * v, 0.047, 0.091, 1, 6)
    a.box(dark, 0.54 * u, 0.795, 0.54 * v, 0.105, 0.896, 0.176, (j * pi) / 8)
  }
  a.tube(iron, 0, 0.783, 0, 0.563, 1.26, 1, 36)
  for (const h of [0.315, 0.434, 1.26, 1.42]) a.tube(coal, 0, h, 0, 0.776, 0.12, 1, 38)
  a.tube(iron, 0, 1.527, 0, 0.645, 0.127, 1, 36)
  a.tube(brass, 0, 1.62, 0, 0.127, 0.086, 1, 8)
  for (let j = 0; j < 6; j++) a.ring(rope, 0, 0.555 + j * 0.088, 0, 0.664, 0.046, half)
  k.merge(a, x, y, z)
}
export function winch(k: Craft, x: number, y: number, z: number) {
  const a = new Craft()
  a.shade(0, 0, 3.72, 3.8)
  a.box(iron, 0, 0.115, 0, 2.481, 0.231, 2.643)
  for (const s of sides) {
    a.box(0x433e36, 0, 0.554, s * 0.87, 1.67, 0.937, 0.194)
    a.tube(iron, 0, 1.04, s * 1.15, 0.549, 0.46, 1, 34, 0, half)
    for (const d of sides) a.ring(coal, 0, 1.04, s * (1.15 + d * 0.21), 0.568, 0.062)
    a.tube(brass, 0, 1.04, s * 1.412, 0.196, 0.143, 1, 12, 0, half)
    a.rod(dark, [0.74, 0.23, s * 0.865], [0, 1.56, s * 0.865], 0.106)
  }
  a.tube(dark, 0, 1.04, 0, 0.676, 1.524, 1, 38, 0, half)
  for (let i = 0; i < 19; i++) a.ring(rope, 0, 1.04, -0.712 + i * 0.079, 0.69, 0.041)
  k.merge(a, x, y, z)
}
export function cover(k: Craft, x: number, y: number, z: number) {
  const a = new Craft()
  a.box('16/2/1', 0, 0.29, 0, 4.41, 0.58, 3.327)
  a.box(0x726e57, 0, 0.655, 0, 4.52, 0.16, 3.51)
  for (let j = -3; j < 4; j++) a.box(0x4b4235, j * 0.688, 0.731, 0, 0.079, 0.043, 3.62)
  for (const s of sides) for (let j = -3; j < 4; j++) a.tube(brass, j * 0.681, 0.481, 1.712 * s, 0.037, 0.26)
  k.merge(a, x, y, z)
}
export function hangingLamp(k: Craft, x: number, y: number, z: number, mat: Finish = light) {
  k.ball(mat, x, y, z, 0.107, 0.148, 0.107)
  k.tube(brass, x, y + 0.164, z, 0.128, 0.072)
  for (let i = 0; i < 6; i++) {
    const u = Math.cos((i * pi) / 3),
      v = Math.sin((i * pi) / 3)
    k.rod(brass, [x + u * 0.115, y + 0.139, z + v * 0.115], [x + 0.096 * u, y - 0.123, z + 0.096 * v], 0.009)
  }
  k.ring(brass, x, y - 0.11, z, 0.102, 0.014, half)
}
