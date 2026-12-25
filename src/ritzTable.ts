import * as T from 'three'
import { Craft, brass, cream, group, half, pi, sides, type Tick } from './craft.ts'
import type { Floor, Seat } from './walk.ts'

export const gilt = new T.MeshStandardMaterial({ color: 0xe3b364, metalness: 0.66, roughness: 0.27 })
const silver = new T.MeshStandardMaterial({ color: 0xe4ded4, metalness: 0.85, roughness: 0.22 })
const china = new T.MeshStandardMaterial({ color: 0xfffcef, roughness: 0.22 })
const rose = new T.MeshStandardMaterial({ color: 0xe9a394, emissive: 0xbc6055, side: T.DoubleSide })
const crystal = new T.MeshStandardMaterial({
  color: 0xdcefff,
  transparent: true,
  depthWrite: false,
  opacity: 0.28,
  roughness: 0.125,
  side: T.DoubleSide,
})
const teal = 0x2e777d,
  mahogany = 0x784421
const profiles = new Map<string, T.BufferGeometry>()
function turn(coords: number[], steps = 16) {
  const id = steps + ':' + coords.join()
  if (!profiles.has(id)) {
    const outline: T.Vector2[] = []
    for (let i = 0; i < coords.length; i += 2) outline.push(new T.Vector2(coords[i], coords[i + 1]))
    profiles.set(id, new T.LatheGeometry(outline, steps))
  }
  return profiles.get(id)!
}
function pleats(shade: boolean) {
  const g = new T.BufferGeometry(),
    coords: number[] = [],
    faces: number[] = [],
    uv: number[] = []
  const n = shade ? 72 : 128
  const layers = shade
    ? [
        [1, 0, 0.04],
        [0.96, 0.09, 0.04],
        [0.61, 1, 0.03],
      ]
    : [
        [1.058, 0, 0.071],
        [1.049, 0.37, 0.042],
        [1.018, 0.92, 0.019],
        [1, 1, 0],
        [0.91, 1.018, 0],
        [0, 1.018, 0],
      ]
  for (const [j, [r, h, a]] of layers.entries())
    for (let i = 0; i <= n; i++) {
      const t = (2 * pi * i) / n
      const rho =
        r + a * (shade ? i % 2 : Math.cos(24 * t + 0.4 * Math.sin(7 * t + h)) + 0.35 * Math.cos(11 * t))
      coords.push(rho * Math.sin(t), h + (shade ? 0 : a * 0.32 * Math.sin(t * 12)), rho * Math.cos(t))
      uv.push(j > 3 ? 0.5 + Math.sin(t) * 0.4 * r : 0.1 + (i / n) * 3, h)
      const l = j * (n + 1) + i
      if (i < n && j < layers.length - 1) faces.push(l, l + 1, l + n + 1, l + 1, l + n + 2, l + n + 1)
    }
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const silk = pleats(true),
  cloth = pleats(false)
let fabric: T.Material | undefined, carpet: T.Material | undefined
// Repeating diamond lattice interlaced with leaves, roses and a dotted border.
export function trellis(floor = false) {
  const cached = floor ? carpet : fabric
  if (cached) return cached
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const a = c.getContext('2d')!
  a.fillStyle = floor ? '#c98f8a' : '#d7b48e'
  a.fillRect(0, 0, 512, 512)
  // Old rose, tone on tone: the pattern of the carpet stays close to its ground.
  const soft = (colour: string, share = 0.24) =>
    floor ? '#' + new T.Color('#c98f8a').lerp(new T.Color(colour), share).getHexString() : colour
  function oval(x: number, y: number, w: number, h: number, angle: number, colour: string) {
    a.fillStyle = soft(colour)
    a.beginPath()
    a.ellipse(x, y, w, h, angle, 0, pi * 2)
    a.fill()
  }
  for (let j = -1; j <= 5; j++)
    for (let i = -1; i <= 5; i++) {
      const x = 128 * i,
        y = 128 * j
      if ((i + j) % 2 === 0) {
        for (const s of sides)
          for (const [colour, width] of [
            ['#7e503b', 10],
            ['#efd197', 6],
            ['#b88259', 2],
          ] as const) {
            a.strokeStyle = soft(colour, 0.16)
            a.lineWidth = width
            a.beginPath()
            a.moveTo(x, y)
            a.lineTo(x + 128 * s, y + 128)
            a.stroke()
          }
        for (let m = 0; m < 8; m++)
          oval(
            x + 18 * Math.cos((m * pi) / 4),
            y + 18 * Math.sin((m * pi) / 4),
            14,
            6,
            (m * pi) / 4,
            '#f5d5a4',
          )
        oval(x, y, 11, 11, 0, '#ac6649')
      }
    }
  for (let j = -1; j <= 5; j++)
    for (let i = -1; i <= 5; i++)
      if ((i + j) % 2 !== 0) {
        const x = i * 128,
          y = j * 128
        for (let m = 0; m < 16; m++) {
          const u = (pi * m) / 8,
            l = m % 2 === 0 ? 56 : 41
          oval(x + l * Math.cos(u), y + l * Math.sin(u), 25, 10, u + 0.42, m % 2 ? '#52644a' : '#838354')
        }
        for (let m = 0; m < 5; m++) {
          const u = (m * pi) / 2,
            dx = x + (m === 4 ? 0 : 43 * Math.cos(u)),
            dy = y + (m === 4 ? 0 : 43 * Math.sin(u))
          for (let k = 0; k < 23; k++) {
            const r = (23 - k) * (m === 4 ? 1.15 : 0.72)
            oval(
              dx + r * Math.cos(k * 2.4),
              dy + r * Math.sin(k * 2.4),
              r * 0.36 + 2,
              r * 0.53 + 1,
              k * 2.4,
              ['#7e2830', '#bd464a', '#e99787', '#fae2bf', '#eb937e'][Math.floor(k / 5)],
            )
          }
        }
      }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.setScalar(floor ? 13 : 1)
  map.anisotropy = 8
  const mat = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.008, roughness: 0.91 })
  if (floor) carpet = mat
  else fabric = mat
  return mat
}

function chair() {
  const k = new Craft()
  const leg = turn(
    [0.015, 0, 0.015, 0.042, 0.012, 0.059, 0.022, 0.28, 0.027, 0.31, 0.019, 0.33, 0.029, 0.347, 0.029, 0.39],
    10,
  )
  for (const s of sides) {
    for (const v of sides) {
      k.put(leg, mahogany, [s * 0.166, 0, v * 0.157])
      k.tube(gilt, s * 0.166, 0.052, v * 0.157, 0.016, 0.015, 1, 10)
      k.tube(gilt, s * 0.166, 0.309, v * 0.157, 0.027, 0.014, 1, 10)
    }
    k.rod(mahogany, [s * 0.15, 0.4, 0.16], [s * 0.128, 0.65, 0.216], 0.017)
    k.rod(gilt, [s * 0.15, 0.4, 0.148], [s * 0.128, 0.65, 0.204], 0.005)
  }
  k.tube(mahogany, 0, 0.408, 0, 0.215, 0.064, 1, 24, 0, 0, 0, 0.9)
  k.tube(gilt, 0, 0.423, 0, 0.218, 0.009, 1, 24, 0, 0, 0, 0.9)
  k.ball(trellis(), 0, 0.451, 0, 0.226, 0.047, 0.217)
  k.ball(trellis(), 0, 0.773, 0.223, 0.189, 0.212, 0.043)
  for (const [r, t, z, mat] of [
    [0.196, 0.022, 0.224, mahogany],
    [0.183, 0.006, 0.204, gilt],
    [0.183, 0.005, 0.243, gilt],
  ] as const)
    k.put(
      turn([r - t, -t, r + t, -t, r + t, t, r - t, t, r - t, -t], 36),
      mat,
      [0, 0.773, z],
      [1, 1, 1.156],
      [half - 0.081, 0, 0],
    )
  k.ball(gilt, 0, 1.005, 0.244, 0.043, 0.018, 0.016)
  k.shade(0, 0, 0.76, 0.78)
  return k
}

function setting() {
  const k = new Craft()
  k.put(
    turn([0.053, 0, 0.085, 0.004, 0.129, 0.019, 0.131, 0.023, 0.119, 0.024, 0.084, 0.012, 0, 0.011], 32),
    china,
    [0, 0.752, 0],
  )
  for (const [r, h, w, m] of [
    [0.128, 0.776, 0.002, gilt],
    [0.112, 0.775, 0.006, teal],
    [0.105, 0.773, 0.0015, gilt],
    [0.09, 0.768, 0.001, gilt],
  ] as const)
    k.ring(m, 0, h, 0, r, w, half)
  for (let i = 0; i < 16; i++)
    k.tube(gilt, 0.112 * Math.sin((i * pi) / 8), 0.781, 0.112 * Math.cos((i * pi) / 8), 0.003, 0.001, 1, 5)
  for (const s of sides) {
    const x = s * 0.156
    k.tube(silver, x, 0.758, 0.024, 0.006, 0.164, 0.63, 8, 0, half)
    k.ball(silver, x, 0.758, 0.097, 0.009, 0.006, 0.025)
    if (s < 0) {
      k.box(silver, x, 0.759, -0.059, 0.026, 0.006, 0.033)
      for (let m = 0; m < 4; m++)
        k.box(silver, x + 0.0068 * (m - 1.5), 0.762, -0.094, 0.003, 0.003, 0.045, 0, 0.09)
    } else k.box(silver, x - 0.005, 0.759, -0.073, 0.017, 0.005, 0.091)
  }
  for (const s of sides) {
    const x = s * 0.048 + 0.096,
      z = -0.16
    k.put(
      turn(
        [
          0, 0, 0.036, 0.001, 0.036, 0.004, 0.005, 0.007, 0.004, 0.069, 0.028, 0.079, 0.04, 0.103, 0.033,
          0.154, 0.03, 0.154, 0.036, 0.105, 0.022, 0.087, 0, 0.082,
        ],
        16,
      ),
      crystal,
      [x, 0.754, z],
    )
    k.ring(silver, x, 0.908, z, 0.032, 0.00095, half)
    if (s > 0)
      k.put(turn([0, 0, 0.024, 0.006, 0.036, 0.023, 0.034, 0.043, 0, 0.044]), 0x702734, [x, 0.838, z])
  }
  return k
}
function lamp() {
  const k = new Craft()
  k.put(
    turn([
      0.074, 0, 0.074, 0.011, 0.05, 0.02, 0.027, 0.026, 0.021, 0.056, 0.035, 0.074, 0.015, 0.092, 0.009,
      0.237, 0.021, 0.248, 0.021, 0.26, 0.037, 0.278, 0.004, 0.281,
    ]),
    gilt,
    [0, 0.752, 0],
  )
  k.put(silk, rose, [0, 1.006, 0], [0.118, 0.148, 0.118])
  for (const [r, h] of [
    [0.12, 1.006],
    [0.074, 1.154],
  ])
    k.ring(gilt, 0, h, 0, r, 0.003, half)
  for (let i = 0; i < 36; i++) {
    const a = (i * pi) / 18
    k.tube(
      i % 3 ? 0xffd3b1 : gilt,
      0.118 * Math.sin(a),
      0.992,
      0.118 * Math.cos(a),
      0.0039,
      0.022 + 0.012 * (i % 2),
      0.6,
      5,
    )
  }
  k.ball(gilt, 0, 1.163, 0, 0.011)
  k.tube(0xffdbac, 0, 1.15, 0, 0.071, 0.004)
  return k
}
export function posy(k: Craft, x: number, y: number, z: number) {
  k.put(turn([0.042, 0, 0.021, 0.011, 0.035, 0.057, 0.024, 0.092, 0.03, 0.106]), silver, [x, y, z])
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      u = x + 0.055 * Math.sin(a),
      v = z + 0.055 * Math.cos(a),
      h = y + 0.132 + i * 0.009
    k.rod(0x49583a, [x, y + 0.086, z], [u, h, v], 0.003, 5)
    k.ball(0x5c703f, u, h - 0.028, v, 0.027, 0.009, 0.013)
    for (let j = 0; j < 5; j++) {
      const t = j * pi * 0.4
      k.tube(
        i % 2 ? cream : 0xc84c56,
        u + 0.015 * Math.sin(t),
        h,
        v + 0.015 * Math.cos(t),
        0.012,
        0.02,
        1.4,
        6,
        t,
        0.42,
      )
    }
    k.tube(i % 2 ? brass : 0x902733, u, h + 0.008, v, 0.011, 0.022, 1.18, 9)
  }
}

export function ritzTables(k: Craft, f: Floor, root: T.Group, ticks: Tick[]) {
  const seat = chair(),
    plate = setting(),
    shade = lamp()
  const offsets = new Map<Seat, number>()
  function table(x: number, z: number, n: number) {
    const r = n === 8 ? 0.796 : n === 6 ? 0.651 : n === 4 ? 0.49 : n === 3 ? 0.448 : 0.395
    const angle = n === 2 ? (x < 0 && Math.abs(z) > 6 ? 0 : half) : n === 4 ? pi / 4 : n === 3 ? pi : pi / n
    k.shade(x, z, r * 3.9)
    k.tube(mahogany, x, 0.36, z, 0.102, 0.72)
    // Inside the pleats of the cloth, which draw in below the edge.
    k.tube(mahogany, x, 0.707, z, r * 0.96, 0.053)
    k.put(cloth, 0xf5e9d9, [x, 0.175, z], [r, 0.566, r])
    k.merge(shade, x, 0.0, z)
    posy(k, x + (n === 2 ? 0 : 0.146), 0.752, z + (n === 2 ? 0.137 : 0))
    let w = r * 1.08,
      d = w
    for (let i = 0; i < n; i++) {
      const pushed = Math.sin(x * 7.1 + z * 3.7 + i * 2.3),
        a = angle + (2 * pi * i) / n + 0.05 * pushed,
        u = Math.sin(a),
        v = Math.cos(a),
        l = r + 0.196 + 0.05 * Math.max(0, pushed)
      w = Math.max(w, Math.abs(l * u) + 0.221)
      d = Math.max(d, Math.abs(l * v) + 0.221)
      k.merge(seat, x + l * u, 0, z + l * v, a + 0.14 * Math.sin(pushed * 9))
      k.merge(plate, x + (r - 0.151) * u, 0, z + (r - 0.151) * v, a)
      const person = { x: x + l * u, z: z + l * v, yaw: a, pitch: -0.639 }
      k.seats.push(person)
      offsets.set(person, l - r + 0.151)
    }
    f.add(x, z, 2 * w, 2 * d)
  }
  // Leave the entire transverse aisle through to the sliding doors clear.
  for (const s of sides) {
    for (const x of [-5.387, -3.219, -1.332]) {
      table(x, s * 1.364, 2)
      table(x, s * 3.87, x < -4 ? 4 : 2)
      table(x < -4 ? -4.841 : x < -2 ? -2.693 : x, s * 6.675, x < -4 ? (s > 0 ? 6 : 8) : 2)
    }
    for (let i = 0; i < 4; i++) {
      const z = s * (1.062 + i * 2.124)
      table(9.37, z, 4)
      table(6.229, z, i === 2 ? 4 : 2)
      table(3.74, z, 2)
    }
  }
  for (let i = -3; i <= 3; i++) table(1.435, i * 2.248, i === 0 ? 4 : i % 2 === 0 || i === -3 ? 3 : 2)
  const meal = group(root),
    dish = new Craft()
  dish.ball(0xe89956, 0, 0.024, 0.004, 0.063, 0.012, 0.043)
  for (let j = 0; j < 5; j++) dish.box(0xffbd86, 0, 0.034, 0.004 + (j - 2) * 0.013, 0.091, 0.005, 0.003, 0.11)
  for (let i = 0; i < 3; i++)
    dish.rod(0x728032, [-0.061, 0.032, -0.031 + i * 0.009], [0.04, 0.041, 0.043 + i * 0.006], 0.004)
  dish.tube(0xffdc74, 0.039, 0.04, -0.038, 0.022, 0.005, 1, 14)
  dish.tube(0xfff1c5, 0.039, 0.043, -0.038, 0.019, 0.002, 1, 14)
  dish.bake(meal)
  meal.visible = false
  let lift = 0
  root.userData.dine = (s?: Seat) => {
    meal.visible = !!s && offsets.has(s)
    if (!s || !meal.visible) return
    const t = offsets.get(s)!
    meal.position.set(s.x - Math.sin(s.yaw) * t, 0.762, s.z - Math.cos(s.yaw) * t)
    meal.rotation.y = s.yaw
    lift = 0.08
  }
  ticks.push((_, dt) => {
    if (meal.visible) {
      lift *= Math.exp(-5 * dt)
      meal.position.y = 0.762 + lift
    }
  })
}
