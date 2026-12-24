import * as T from 'three'
import { hingeDepth, leafModel } from './gateLeaf.ts'
import { Craft, dark, brass, light, coal, cream, half, pi, sides, type XYZ, type Finish } from './craft.ts'

const rope = 0xb1976a,
  wood = '20',
  iron = '24'
// Laid manila, bleached and grimy. The strands run aslant round the rope.
let manila: T.MeshStandardMaterial | undefined
export function hawser() {
  if (manila) return manila
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const a = c.getContext('2d')!
  a.fillStyle = '#8d8069'
  a.fillRect(0, 0, 64, 64)
  a.lineCap = 'round'
  for (let i = -3; i < 5; i++) {
    for (const [shift, width, tone] of [
      [0, 9, '#3f372b'],
      [7, 6, '#a89a7f'],
      [15, 3, '#77694f'],
    ] as const) {
      a.strokeStyle = tone
      a.lineWidth = width
      a.beginPath()
      a.moveTo(i * 32 + shift, 72)
      a.lineTo(i * 32 + shift + 40, -8)
      a.stroke()
    }
  }
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(30, 1)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return (manila = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.95 }))
}
// A mooring line faked down on deck, one turn beside and above the other.
export function coil(k: Craft, x: number, y: number, z: number, r: number, turns: number) {
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < turns - layer; i++) {
      const wide = r - (i + layer * 0.5) * 0.088
      k.ring(
        hawser(),
        x + 0.02 * Math.sin(i * 5.1),
        y + 0.045 + layer * 0.07,
        z + 0.02 * Math.cos(i * 3.7),
        wide,
        wide * 0.07,
        half,
      )
    }
  k.shade(x, z, r * 2.5, r * 2.5, y + 0.004)
}
const signs = new Map<string, T.Material>()
const hullPaint = new T.MeshStandardMaterial({ color: 0xe9e3cf, roughness: 0.5, side: T.DoubleSide })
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
  door.merge(leafModel('deck'), -0.55, 0, 0.332 - hingeDepth)
  for (const s of sides) door.box('20', s * 0.579, 1.02, 0.259, 0.057, 2.047, 0.145)
  for (const s of sides) {
    door.box('20', s * 0.588, 1.09, 0.123, 0.106, 2.18, 0.226)
    door.box(brass, s * 0.556, 1.109, 0.242, 0.018, 2.189, 0.017)
    door.box(cream, s * 0.673, 1.101, 0.067, 0.051, 2.202, 0.131)
  }
  door.box('20', 0, 2.081, 0.151, 1.114, 0.097, 0.087)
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
export function deckFittings(k: Craft, a: number, b: number, y: number, w: number, openings: number[] = []) {
  const clear = (x: number) => openings.every((v) => Math.abs(x - v) > 0.87)
  for (const s of sides) {
    const wall = new Craft()
    for (let x = a + 2.2; x < b - 1; x += 4.4) {
      if (!clear(x)) continue
      wall.box(cream, x, 1.53, 0.021, 0.05, 3.06, 0.062)
      for (let j = 0; j < 14; j++) wall.ball(0xe4decf, x, 0.13 + j * 0.211, 0.061, 0.017)
      wall.box(0x9b927d, x, 2.679, 0.143, 0.124, 0.19, 0.077)
      wall.tube(brass, x, 2.56, 0.196, 0.107, 0.072)
      wall.ball(light, x, 2.479, 0.196, 0.061, 0.094, 0.061)
      wall.ring(brass, x, 2.464, 0.196, 0.084, 0.012, half)
      for (const d of sides)
        wall.rod(brass, [x + d * 0.078, 2.565, 0.196], [x + d * 0.038, 2.38, 0.196], 0.007)
    }
    for (let x = a + 2.2; x < b - 1; x += 13.2) {
      if (!clear(x)) continue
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
// Parts of a quadrant davit. The arm is one casting which tapers to its head.
const once = new Map<string, T.BufferGeometry>()
function part(key: string, make: () => T.BufferGeometry) {
  if (!once.has(key)) once.set(key, make())
  return once.get(key)!
}
function swanNeck() {
  const path = new T.CatmullRomCurve3(
    [
      [0.62, 0],
      [1.35, -0.05],
      [2.25, -0.04],
      [3.05, 0.2],
      [3.63, 0.72],
      [3.9, 1.32],
      [3.95, 1.79],
    ].map(([y, z]) => new T.Vector3(0, y, z)),
  )
  const steps = 30,
    g = new T.TubeGeometry(path, steps, 1, 12)
  const at = g.getAttribute('position')
  for (let i = 0; i <= steps; i++) {
    const middle = path.getPointAt(i / steps),
      r = T.MathUtils.lerp(0.118, 0.056, i / steps)
    for (let j = 0; j <= 12; j++) {
      const n = i * 13 + j
      at.setXYZ(
        n,
        middle.x + (at.getX(n) - middle.x) * r * 0.82,
        middle.y + (at.getY(n) - middle.y) * r,
        middle.z + (at.getZ(n) - middle.z) * r,
      )
    }
  }
  g.computeVertexNormals()
  // The seam of the tube shares one normal.
  const n = g.getAttribute('normal')
  for (let i = 0; i <= steps; i++) {
    const v = new T.Vector3().fromBufferAttribute(n, i * 13)
    v.add(new T.Vector3().fromBufferAttribute(n, i * 13 + 12)).normalize()
    for (const j of [0, 12]) n.setXYZ(i * 13 + j, v.x, v.y, v.z)
  }
  return g
}
function slab(points: [number, number][], thick: number, hole?: [number, number][], bevel = 0.008) {
  const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(z, y)))
  if (hole) shape.holes.push(new T.Path(hole.map(([z, y]) => new T.Vector2(z, y))))
  const g = new T.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
  })
  // Profile in the plane of the swing, thickness along the ship.
  return g.translate(0, 0, -thick / 2).rotateY(-half)
}
const quadrant = () => {
  const rim: [number, number][] = [[0, 0.98]]
  for (let i = 0; i <= 44; i++) {
    const t = -pi * 0.79 + (i / 44) * pi * 0.58,
      r = i % 2 ? 0.63 : 0.585
    rim.push([Math.cos(t) * r, 0.98 + Math.sin(t) * r])
  }
  return slab(rim, 0.07, undefined, 0.004)
}
const cheek = () =>
  slab(
    [
      [-0.4, 0.07],
      [0.4, 0.07],
      [0.4, 0.2],
      [0.17, 1.17],
      [0.1, 1.27],
      [-0.1, 1.27],
      [-0.17, 1.17],
      [-0.4, 0.2],
    ],
    0.034,
    [
      [-0.24, 0.24],
      [-0.085, 0.8],
      [0.085, 0.8],
      [0.24, 0.24],
    ],
  )
export function hoist(k: Craft, x: number, y: number, z: number, s: number) {
  const a = new Craft()
  a.box(cream, 0, 0.035, 0, 0.62, 0.07, 1.02)
  for (const d of sides) {
    for (const t of [-0.43, -0.15, 0.15, 0.43]) a.tube(dark, d * 0.255, 0.085, t, 0.024, 0.036, 1, 6)
    a.put(part('cheek', cheek), cream, [d * 0.135, 0, 0])
    a.tube(cream, d * 0.166, 0.98, 0, 0.098, 0.05, 1, 20, 0, 0, half)
    a.tube(dark, d * 0.197, 0.98, 0, 0.055, 0.036, 1, 6, 0, 0, half)
  }
  // A screw spindle turns the quadrant, worked with a crank from the deck.
  a.rod(iron, [0, 0.31, -0.62], [0, 0.31, 0.42], 0.038, 12)
  for (const t of [-0.42, 0.4]) a.box(cream, 0, 0.27, t, 0.25, 0.22, 0.05)
  a.tube(brass, 0, 0.31, -0.462, 0.06, 0.034, 1, 16, 0, half)
  a.rod(dark, [0, 0.31, -0.6], [0.2, 0.52, -0.6], 0.019)
  a.rod(wood, [0.2, 0.52, -0.6], [0.2, 0.52, -0.76], 0.026)
  a.rod(iron, [0.13, 1.42, -0.1], [0.13, 1.42, 0.11], 0.019)
  a.rod(iron, [0.05, 1.42, 0], [0.13, 1.42, 0], 0.024)
  for (let i = 0; i < 3; i++) a.ring(rope, 0.135 + i * 0.008, 1.42, 0, 0.1 + i * 0.012, 0.012, 0, half)
  a.shade(0, 0, 1.3)
  k.merge(a, x, y, z, s > 0 ? 0 : pi)
}
// What turns out with the boat: the arm on its toothed quadrant. Its axle is the origin.
export const axle = 0.98
export function jib() {
  const a = new Craft()
  a.put(part('quadrant', quadrant), iron, [0, -axle, 0])
  a.put(part('arm', swanNeck), cream, [0, -axle, 0])
  a.box(cream, 0, 0.99 - axle, -0.01, 0.17, 0.34, 0.25)
  a.tube(cream, 0, 3.95 - axle, 1.79, 0.098, 0.12, 1, 16, 0, 0, half)
  return a
}
// Falls: two blocks with three parts between them. The hauling part returns
// along the arm and is turned up on a cleat.
export function falls() {
  const a = new Craft()
  a.rod(dark, [0, 3.93, 1.78], [0, 3.72, 1.78], 0.019)
  for (const dy of [1.93, 3.6]) {
    for (const d of sides) a.ball(wood, d * 0.045, dy, 1.78, 0.026, 0.135, 0.092)
    a.tube(iron, 0, dy, 1.78, 0.072, 0.062, 1, 16, 0, 0, half)
    a.ring(iron, 0, dy, 1.78, 0.1, 0.014, 0, half)
  }
  for (const [u, v] of [
    [-0.02, -0.07],
    [0.02, 0.07],
    [0.03, -0.055],
  ])
    a.rod(rope, [u, 3.6, 1.78 + v], [u, 1.93, 1.78 + v], 0.013, 6)
  a.rod(iron, [0, 1.83, 1.78], [0, 1.72, 1.77], 0.017)
  a.ring(iron, 0, 1.66, 1.76, 0.055, 0.014, 0, half)
  a.rod(rope, [0.03, 3.62, 1.71], [0.1, 3.2, 0.31], 0.012, 6)
  a.rod(rope, [0.1, 3.2, 0.31], [0.135, 1.6, 0.02], 0.012, 6)
  return a
}
// Boats rest in a pair of chocks cut to the shape of their planking.
export function chock(k: Craft, x: number, y: number, z: number) {
  const cup: [number, number][] = [0.27, 0.18, 0.1, 0.045, 0.012].map((t) => [
    0.045 + 0.894 * Math.sqrt(t),
    0.578 + 1.158 * t,
  ])
  const right: [number, number][] = [[0.78, 0], [0.78, 0.15], [0.6, 0.85], [0.535, 0.89], ...cup, [0.05, 0.5]]
  const left = right.map(([u, v]): [number, number] => [-u, v]).reverse()
  const saddle = part('chock', () =>
    slab([...right, ...left], 0.13, [
      [-0.47, 0.17],
      [0.47, 0.17],
      [0.4, 0.38],
      [-0.4, 0.38],
    ]),
  )
  k.put(saddle, wood, [x, y, z])
  k.box(iron, x, y + 0.012, z, 0.25, 0.024, 1.72)
  for (const d of sides) k.tube(dark, x + 0.092, y + 0.035, z + d * 0.7, 0.021, 0.03, 1, 6)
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
        // Each strake laps over the one below, so no daylight shows between them.
        const lower = point(i, Math.max(0, j / 8 - 0.026), s),
          upper = point(i, (j + 1) / 8, s)
        lower[2] += 0.018 * s
        const n = vertices.length / 3
        vertices.push(...lower, ...upper)
        uv.push(i / 8, 0, i / 8, 1)
        if (i) indices.push(n - 2, n, n - 1, n - 1, n, n + 1)
        if (i > 0 && i % 3 === 0)
          k.rod(
            wood,
            [lower[0], lower[1], s * Math.max(0, Math.abs(lower[2]) * 0.95 - 0.045)],
            [upper[0], upper[1], s * Math.max(0, Math.abs(upper[2]) * 0.95 - 0.03)],
            0.021,
          )
      }
  shell.setIndex(indices)
  shell.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shell.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shell.computeVertexNormals()
  k.put(shell, hullPaint, [0, 0, 0])
  for (let i = 0; i < steps; i++) {
    const [x, y, w] = point(i, 1, 1)
    for (const s of sides) {
      k.rod(wood, point(i, 1, s), point(i + 1, 1, s), 0.053)
      k.rod(cream, point(i, 0.125, s), point(i + 1, 0.125, s), 0.024)
      const line = (i: number): XYZ => {
        const p = point(i, 1, s)
        p[2] += 0.032 * s
        p[1] -= 0.068 + 0.23 * Math.sin((i * pi) / 6) ** 2
        return p
      }
      for (let j = 0; j < 3; j++) k.rod(rope, line(i + j / 3), line(i + (j + 1) / 3), 0.014, 6)
    }
    if (i % 4 === 2) k.box('0', x, y - 0.104, 0, 0.294, 0.073, w * 1.64)
    if (i % 3 === 1) k.box('0', x * 0.96, 0.143 + y * 0.09, 0, 0.27, 0.038, w * 0.76)
  }
  // The keel follows the rocker of the shell instead of hanging below it.
  for (let i = 3; i < steps - 3; i++) {
    const a = point(i, 0, 1),
      b = point(i + 1, 0, 1)
    k.rod(wood, [a[0], a[1] - 0.012, 0], [b[0], b[1] - 0.012, 0], 0.058, 6)
  }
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
  a.tube(iron, 0, 1.62, 0, 0.127, 0.086, 1, 16)
  // Turns laid by hand: none lies quite level, and the end hangs down to the deck.
  for (let j = 0; j < 6; j++)
    a.ring(
      hawser(),
      0.008 * Math.sin(j * 2.7 + x),
      0.555 + j * 0.088,
      0.008 * Math.cos(j * 4.1 + z),
      0.662 + 0.005 * Math.sin(j * 1.9 + x),
      0.046,
      half + 0.016 * Math.sin(j * 3.3 + z),
    )
  const turn = -x * 1.7 - z,
    out = (r: number, h: number, t: number): [number, number, number] => [
      r * Math.cos(t - turn),
      h,
      r * Math.sin(t - turn),
    ]
  capstanTail ??= tail(
    [-0.35, -0.12, 0.08, 0.2, 0.32, 0.5, 0.72, 0.95, 1.12].map((t, i) => {
      const r = [0.664, 0.68, 0.74, 0.86, 1.0, 1.12, 1.18, 1.22, 1.28][i],
        h = [0.56, 0.555, 0.5, 0.36, 0.16, 0.055, 0.045, 0.045, 0.05][i]
      return [r * Math.cos(t), h, r * Math.sin(t)]
    }),
  )
  a.put(capstanTail, hawser(), [0, 0, 0], [1, 1, 1], [0, turn, 0])
  for (let j = 0; j < 3; j++) {
    const [u, , w] = out(1.42, 0, 1.12)
    a.ring(
      hawser(),
      u + 0.03 * Math.sin(j * 5),
      0.048 + j * 0.07,
      w + 0.03 * Math.cos(j * 3),
      0.27 - j * 0.035,
      0.042,
      half,
    )
  }
  k.merge(a, x, y, z)
}
let capstanTail: T.BufferGeometry | undefined, winchTail: T.BufferGeometry | undefined
// A loose end, with the lay of the rope as tight as on the turns beside it.
function tail(points: number[][]) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))),
    g = new T.TubeGeometry(curve, 36, 0.043, 7),
    uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * curve.getLength()) / 4.2)
  return g
}
export function winch(k: Craft, x: number, y: number, z: number) {
  const a = new Craft()
  a.shade(0, 0, 3.72, 3.8)
  a.box(iron, 0, 0.115, 0, 2.481, 0.231, 2.643)
  for (const s of sides) {
    a.box(0x433e36, 0, 0.554, s * 0.87, 1.67, 0.937, 0.194)
    a.tube(iron, 0, 1.04, s * 1.15, 0.549, 0.46, 1, 34, 0, half)
    for (const d of sides) a.ring(coal, 0, 1.04, s * (1.15 + d * 0.21), 0.568, 0.062)
    a.tube(iron, 0, 1.04, s * 1.412, 0.196, 0.143, 1, 20, 0, half)
    a.rod(dark, [0.74, 0.23, s * 0.865], [0, 1.56, s * 0.865], 0.106)
  }
  a.tube(dark, 0, 1.04, 0, 0.676, 1.524, 1, 38, 0, half)
  // The first layer is full. The second was wound on in a hurry and ends half way.
  const slack = (i: number) => 0.5 + 0.5 * Math.sin(i * 12.9 + x * 3.1 + z)
  for (let i = 0; i < 19; i++)
    a.ring(
      hawser(),
      0.006 * slack(i),
      1.04 - 0.006 * slack(i + 4),
      -0.712 + i * 0.079,
      0.687 + 0.007 * slack(i + 9),
      0.041,
      0.012 * (slack(i + 2) - 0.5),
    )
  for (let i = 0; i < 11; i++)
    a.ring(
      hawser(),
      0,
      1.035 - 0.012 * slack(i + 7),
      -0.672 + i * (0.08 + 0.006 * slack(i)),
      0.755 + 0.012 * slack(i + 1),
      0.041,
      0.05 * (slack(i + 5) - 0.5),
      0.05 * (slack(i + 3) - 0.5),
    )
  // The bight hangs off the barrel.
  winchTail ??= tail([
    [0.3, 1.73, 0.2],
    [0.62, 1.47, 0.21],
    [0.76, 1.1, 0.22],
    [0.79, 0.75, 0.25],
    [0.86, 0.45, 0.32],
    [1.0, 0.29, 0.45],
    [1.08, 0.275, 0.72],
    [0.98, 0.275, 0.9],
  ])
  a.put(winchTail, hawser(), [0, 0, 0])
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
