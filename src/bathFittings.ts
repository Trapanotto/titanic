import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, dark, cream, pi, half, sides, group, type Tick } from './craft.ts'
import { border } from './joinery.ts'
import { teak, jade, ivory, bronze, saffron, tiling } from './bathOrnament.ts'

const pad = new RoundedBoxGeometry(1, 1, 1, 3, 0.196)
const porcelain = 0xf8f2e7,
  bronzeRed = 0x9f592f,
  linen = '32',
  stone = '36'
export function towels(k: Craft, x: number, y: number, z: number, n = 3) {
  for (let i = 0; i < n; i++) {
    const dx = 0.011 * Math.sin(i * 3.48)
    k.put(pad, linen, [x + dx, y + 0.037 + 0.071 * i, z], [0.316, 0.081, 0.223], [0, dx * 2.62, 0])
    for (const s of sides)
      k.box(jade, x + dx + s * 0.116, y + 0.037 + 0.071 * i, z + 0.112, 0.009, 0.048, 0.006)
  }
}
export function flask(k: Craft, x: number, y: number, z: number, n: number) {
  const tint = [0x255951, 0xb97933, 0xbfd1cb][n % 3],
    h = 0.114 + (n % 3) * 0.031
  k.tube(tint, x, y + h / 2, z, 0.033, h, 1, 12)
  k.tube(cream, x, y + h * 0.496, z, 0.0335, 0.045, 1, 12)
  k.tube(tint, x, y + h + 0.014, z, 0.033, 0.028, 0.467, 12)
  k.tube(brass, x, y + h + 0.034, z, 0.017, 0.021)
  k.ball(porcelain, x, y + h + 0.051, z, 0.017, 0.015, 0.017)
}

export function dressingTable(k: Craft, x: number, z: number) {
  const a = new Craft()
  a.shade(0, 0.49, 2.369, 1.221)
  a.box(teak, 0, 0.674, 0.469, 1.711, 0.224, 0.557)
  a.box(stone, 0, 0.813, 0.472, 1.812, 0.064, 0.592)
  a.box(brass, 0, 0.776, 0.766, 1.82, 0.008, 0.021)
  for (const s of sides) {
    for (const q of sides) {
      a.tube(teak, s * 0.757, 0.309, 0.472 + q * 0.206, 0.029, 0.616, 1.59, 8)
      a.tube(brass, s * 0.757, 0.067, 0.472 + q * 0.206, 0.035, 0.092)
    }
    a.box('1', s * 0.422, 0.669, 0.751, 0.766, 0.159, 0.023)
    border(a, s * 0.422, 0.669, 0.768, 0.742, 0.132, brass, 0.008)
    a.ball(brass, s * 0.422, 0.673, 0.797, 0.022)
    a.box(teak, s * 0.674, 1.468, 0.223, 0.073, 1.311, 0.137)
    a.tube(brass, s * 0.674, 2.165, 0.213, 0.057, 0.135, 0.674)
    a.ball(brass, s * 0.674, 2.254, 0.213, 0.038)
  }
  a.box('1', 0, 1.623, 0.179, 1.327, 1.042, 0.134)
  border(a, 0, 1.623, 0.255, 1.187, 0.938, brass, 0.023)
  border(a, 0, 1.623, 0.25, 1.263, 1.002, teak, 0.036)
  a.glass(0, 1.623, 0.253, 1.185, 0.94)
  towels(a, -0.536, 0.846, 0.447, 2)
  for (let i = 0; i < 4; i++) flask(a, 0.33 + i * 0.092, 0.846, 0.402 + Math.sin(i) * 0.061, i)
  a.tube(porcelain, 0.021, 0.859, 0.513, 0.113, 0.028, 1.16, 28)
  a.ball(ivory, 0.013, 0.891, 0.511, 0.057, 0.026, 0.039)
  a.box(teak, -0.243, 0.854, 0.616, 0.177, 0.015, 0.044, 0.126)
  for (let i = 0; i < 26; i++) a.box(cream, -0.317 + i * 0.006, 0.868, 0.62 - i * 0.00074, 0.003, 0.019, 0.027)
  k.merge(a, x, 0, z)
}

const basinLip = new T.TorusGeometry(1, 0.021, 6, 44)
let bowl: T.LatheGeometry
const water = new T.MeshStandardMaterial({
  color: 0x88caca,
  transparent: true,
  opacity: 0.72,
  roughness: 0.085,
  metalness: 0.29,
})
export function fountain(k: Craft, root: T.Group, ticks: Tick[], x: number, z: number) {
  const a = new Craft()
  a.box(tiling('frieze', 1.5, 2.5), 0, 1.487, 0.114, 1.284, 1.994, 0.119)
  border(a, 0, 1.488, 0.189, 1.264, 1.987, brass, 0.019)
  a.box(stone, 0, 1.366, 0.198, 0.857, 1.423, 0.116)
  a.tube(stone, 0, 2.003, 0.201, 0.431, 0.113, 1, 40, 0, half)
  a.tube(brass, 0, 2.017, 0.263, 0.129, 0.026, 1, 16, 0, half)
  a.tube('23', 0, 2.019, 0.283, 0.107, 0.018, 1, 28, 0, half)
  a.box(stone, 0, 0.361, 0.288, 0.367, 0.698, 0.399)
  a.tube(stone, 0, 0.714, 0.402, 0.179, 0.311, 1.293, 16)
  a.tube(brass, 0, 0.594, 0.402, 0.184, 0.031)
  bowl ??= new T.LatheGeometry(
    [
      [0, 0],
      [0.117, 0],
      [0.213, 0.027],
      [0.318, 0.112],
      [0.331, 0.154],
      [0.326, 0.169],
      [0.293, 0.169],
      [0.278, 0.127],
      [0.214, 0.085],
      [0.13, 0.065],
      [0, 0.058],
    ].map(([u, v]) => new T.Vector2(u, v)),
    48,
  )
  a.put(bowl, stone, [0, 0.814, 0.504], [1.124, 1, 0.811])
  a.tube(water, 0, 0.924, 0.507, 0.245, 0.006, 1, 32, 0, 0, 0, 0.758)
  a.put(basinLip, brass, [0, 0.967, 0.504], [0.366, 0.268, 0.318], [half, 0, 0])
  a.tube(bronze, 0, 1.326, 0.268, 0.107, 0.038, 1, 20, 0, half)
  a.ring(brass, 0, 1.328, 0.287, 0.089, 0.009)
  a.rod(brass, [0, 1.327, 0.264], [0, 1.327, 0.534], 0.031, 18)
  a.ball(brass, 0, 1.326, 0.529, 0.042)
  a.tube(brass, 0, 1.289, 0.527, 0.031, 0.073)
  for (const s of sides) {
    a.tube(teak, s * 0.48, 1.489, 0.213, 0.038, 1.643, 1, 8)
    a.ball(brass, s * 0.48, 2.317, 0.213, 0.049)
    a.rod(brass, [s * 0.221, 1.199, 0.251], [s * 0.221, 1.199, 0.323], 0.018)
    a.ball(porcelain, s * 0.221, 1.199, 0.335, 0.032)
  }
  a.shade(0, 0.312, 1.144, 0.92)
  k.merge(a, x, 0, z, half)
  const mount = group(root, x, 0, z)
  mount.rotation.y = half
  const handle = group(mount, 0, 1.339, 0.392),
    wheel = new Craft()
  wheel.tube(brass, 0, 0.034, 0, 0.019, 0.068)
  for (let i = 0; i < 4; i++) {
    const dx = Math.sin(i * half) * 0.064,
      dz = Math.cos(i * half) * 0.064
    wheel.rod(brass, [0, 0.071, 0], [dx, 0.071, dz], 0.007)
    wheel.ball(brass, dx, 0.071, dz, 0.012)
  }
  wheel.ball(porcelain, 0, 0.077, 0, 0.018)
  wheel.bake(handle)
  const jet = group(mount, 0, 1.256, 0.528),
    stream = new Craft()
  stream.tube(water, 0, -0.165, 0, 0.009, 0.337, 1.666, 14)
  stream.tube(0xc6e9e2, 0.005, -0.165, 0.004, 0.002, 0.337, 1.11, 8)
  stream.bake(jet)
  const rings = Array.from({ length: 3 }, () => {
    const g = group(mount, 0, 0.929, 0.528),
      ripple = new Craft()
    ripple.ring(water, 0, 0, 0, 0.162, 0.004, half)
    ripple.bake(g)
    return g
  })
  root.userData.tap = false
  root.userData.fountain = () => {
    root.userData.tap = !root.userData.tap
  }
  let flow = 0
  ticks.push((t, dt) => {
    flow += (Number(root.userData.tap) - flow) * (1 - Math.exp(-13 * dt))
    handle.rotation.y = flow * 1.26
    jet.visible = flow > 0.012
    jet.scale.y = flow
    jet.scale.x = 1 + 0.095 * Math.sin(t * 43)
    rings.forEach((g, i) => {
      const r = (t * 1.08 + i / 3) % 1
      g.visible = flow > 0.826
      g.scale.set(r, 0.84 * (1 - r), r * 0.868)
    })
  })
}

export function divan(k: Craft, x: number, z: number, side: number, n: number) {
  const a = new Craft()
  a.shade(0, 0, 2.981, 1.547)
  a.box(teak, 0, 0.261, 0, 1.914, 0.126, 0.756)
  a.box('22/3/.25', 0, 0.268, 0.379, 1.864, 0.087, 0.012)
  a.put(pad, n % 2 ? '26/3/1' : '26/4/1', [0, 0.397, 0], [1.902, 0.201, 0.743])
  for (const s of sides) {
    for (const q of sides) {
      a.tube(teak, s * 0.841, 0.123, q * 0.309, 0.043, 0.241, 1.43, 8)
      a.tube(brass, s * 0.841, 0.066, q * 0.309, 0.048, 0.042)
    }
    a.box(brass, 0, 0.324, s * 0.376, 1.903, 0.011, 0.013)
  }
  a.tube('30/2/1', -0.744, 0.578, 0, 0.108, 0.669, 1, 28, 0, half)
  for (const s of sides) {
    a.ring(brass, -0.744, 0.578, s * 0.313, 0.109, 0.005)
    a.tube(saffron, -0.744, 0.578, s * 0.339, 0.031, 0.018, 1, 12, 0, half)
  }
  if (n % 2 === 0) towels(a, 0.689, 0.493, -0.013, 2)
  a.seats.push({ x: 0.084, z: 0.068, yaw: -pi, pitch: -0.174 })
  k.merge(a, x, 0, z, side * half)
}
export function damascus(k: Craft, x: number, z: number, n: number) {
  k.shade(x, z, 0.928)
  k.tube(teak, x, 0.278, z, 0.226, 0.534, 0.948, 8, pi / 8)
  k.tube('31', x, 0.559, z, 0.306, 0.047, 1, 8, pi / 8)
  for (const y of [0.071, 0.493, 0.581]) k.tube(brass, x, y, z, y > 0.5 ? 0.306 : 0.234, 0.013, 1, 8, pi / 8)
  k.tube(tiling('star', 0.25, 0.25), x, 0.591, z, 0.26, 0.007, 1, 8, pi / 8)
  for (let j = 0; j < 8; j++) {
    const u = Math.sin((j * pi) / 4),
      v = Math.cos((j * pi) / 4)
    k.rod(saffron, [x + 0.215 * u, 0.094, z + 0.215 * v], [x + 0.204 * u, 0.48, z + 0.204 * v], 0.009, 6)
  }
  if (n % 2) {
    k.box('1', x, 0.613, z, 0.204, 0.033, 0.156, 0.314)
    k.box(cream, x, 0.614, z, 0.207, 0.024, 0.154, 0.314)
    k.box(jade, x, 0.632, z, 0.209, 0.009, 0.157, 0.314)
    k.box(brass, x, 0.64, z, 0.125, 0.005, 0.031, 0.314)
  } else {
    k.tube(cream, x, 0.608, z, 0.073, 0.021, 1.12)
    k.tube(porcelain, x, 0.655, z, 0.028, 0.069, 1.565)
    k.tube(0x462310, x, 0.691, z, 0.039, 0.003)
    k.ring(brass, x, 0.691, z, 0.044, 0.003, half)
    k.ring(porcelain, x + 0.043, 0.659, z, 0.019, 0.004)
  }
}

export function canvasChair(k: Craft, x: number, z: number, yaw: number) {
  const a = new Craft()
  for (const s of sides) {
    const dx = s * 0.289
    for (const q of sides) a.rod(teak, [dx, 0.021, 0.309 * q], [dx, 0.49, -0.231 * q], 0.023)
    a.rod(teak, [dx, 0.465, -0.182], [dx, 0.869, -0.407], 0.024)
    a.rod(teak, [dx, 0.293, 0.026], [dx, 0.546, 0.148], 0.019)
    a.box(teak, dx, 0.55, -0.034, 0.074, 0.037, 0.512)
    a.tube(brass, s * 0.317, 0.294, 0, 0.023, 0.023, 1, 12, 0, 0, half)
    a.rod(teak, [-dx, 0.117, s * 0.218], [dx, 0.117, s * 0.218], 0.016)
  }
  a.rod(teak, [-0.294, 0.851, -0.391], [0.294, 0.851, -0.391], 0.018)
  a.box('32', 0, 0.417, 0.014, 0.561, 0.037, 0.454)
  a.box('32', 0, 0.636, -0.279, 0.553, 0.478, 0.035, 0, -0.465)
  for (const s of sides) a.box(jade, 0.223 * s, 0.635, -0.255, 0.033, 0.48, 0.009, 0, -0.465)
  a.shade(0, 0, 1.038, 1.102)
  a.seats.push({ x: 0, z: 0, yaw: -pi, pitch: -0.211 })
  k.merge(a, x, 0, z, yaw)
}

export function washSlab(k: Craft, x: number, z: number) {
  k.shade(x, z, 2.971, 1.589)
  for (const s of sides) {
    k.box(stone, x + s * 0.663, 0.341, z, 0.248, 0.683, 0.598)
    k.box(stone, x + s * 0.663, 0.061, z, 0.324, 0.119, 0.655)
    k.box(stone, x + s * 0.663, 0.639, z, 0.333, 0.095, 0.679)
    k.tube(brass, x + s * 0.896, 0.926, z, 0.016, 0.506)
    k.rod(brass, [x + s * 0.896, 1.172, z], [x + s * 0.784, 1.361, z], 0.017)
    k.ball(brass, x + s * 0.786, 1.361, z, 0.026)
  }
  k.box(stone, x, 0.724, z, 2.025, 0.128, 0.812)
  k.box(jade, x, 0.698, z + 0.409, 1.968, 0.026, 0.014)
  k.rod(brass, [x - 0.79, 1.363, z], [x + 0.79, 1.363, z], 0.017)
  for (let i = -3; i <= 3; i++) {
    k.tube(brass, x + i * 0.209, 1.321, z, 0.027, 0.082)
    k.tube(bronze, x + i * 0.209, 1.27, z, 0.051, 0.042, 0.458)
    k.tube(dark, x + i * 0.209, 1.244, z, 0.041, 0.009)
    k.rod(brass, [x + i * 0.209, 1.314, z], [x + i * 0.209 + 0.028, 1.314, z + 0.074], 0.009)
  }
  towels(k, x - 0.658, 0.794, z, 2)
  k.put(pad, linen, [x + 0.648, 0.854, z], [0.303, 0.136, 0.524])
}

export function shower(k: Craft, x: number, z: number) {
  k.box(stone, x - 0.505, 0.029, z, 1.022, 0.061, 1.081)
  k.tube(bronze, x - 0.501, 0.068, z, 0.083, 0.011)
  for (let j = -3; j <= 3; j++)
    k.box(dark, x - 0.501 + j * 0.018, 0.075, z, 0.009, 0.005, 0.144 - 0.01 * Math.abs(j))
  k.rod(brass, [x - 0.165, 0.156, z], [x - 0.165, 2.128, z], 0.017)
  k.rod(brass, [x - 0.165, 2.128, z], [x - 0.519, 2.128, z], 0.017)
  k.rod(brass, [x - 0.519, 2.128, z], [x - 0.519, 2.028, z], 0.017)
  k.tube(brass, x - 0.519, 1.998, z, 0.104, 0.086, 0.371)
  k.tube(dark, x - 0.519, 1.952, z, 0.087, 0.007)
  for (let i = 0; i < 16; i++)
    k.tube(
      cream,
      x - 0.519 + 0.066 * Math.sin((i * pi) / 8),
      1.943,
      z + 0.066 * Math.cos((i * pi) / 8),
      0.004,
      0.006,
      1,
      5,
    )
  for (const s of sides) {
    const v = z + 0.164 * s
    k.rod(brass, [x - 0.165, 1.153, z], [x - 0.165, 1.153, v], 0.025)
    k.rod(brass, [x - 0.072, 1.153, v], [x - 0.239, 1.153, v], 0.021)
    k.ring(brass, x - 0.241, 1.153, v, 0.046, 0.006, 0, half)
    k.ball(s === 1 ? jade : bronzeRed, x - 0.252, 1.154, v, 0.019)
  }
}

export function lightCabinet(k: Craft, x: number, z: number) {
  // The hinged lamp cabinet is shown open, as on Fig. 132 in The Shipbuilder.
  const a = new Craft()
  a.shade(0, 0, 3.345, 1.617)
  a.box(teak, 0, 0.59, 0, 2.063, 0.363, 0.749)
  a.box(brass, 0, 0.768, 0, 2.09, 0.026, 0.767)
  a.put(pad, ivory, [0, 0.809, 0], [2.061, 0.084, 0.735])
  a.put(pad, '26', [-0.839, 0.925, 0], [0.365, 0.149, 0.651], [0, 0, -0.233])
  a.box(0x69412f, -1.033, 0.928, 0, 0.066, 0.376, 0.712, 0, 0, 0.551)
  for (const s of sides) {
    for (const q of sides) {
      a.box('1', s * 0.948, 0.243, q * 0.311, 0.083, 0.431, 0.075)
      a.box(brass, s * 0.948, 0.064, q * 0.311, 0.099, 0.039, 0.089)
      border(a, s * 0.474, 0.576, q * 0.389, 0.843, 0.241, '1', 0.033)
      border(a, s * 0.474, 0.576, q * 0.404, 0.798, 0.198, brass, 0.008)
    }
    a.box(teak, 0, 0.153, s * 0.312, 1.89, 0.043, 0.032)
    a.box(brass, s * 0.533, 0.763, -0.387, 0.181, 0.052, 0.052)
  }
  a.box(bronze, 0.171, 1.153, -0.467, 1.694, 0.798, 0.097, 0, -0.221)
  a.box(porcelain, 0.171, 1.161, -0.407, 1.631, 0.722, 0.039, 0, -0.221)
  a.box(bronze, 0.169, 1.556, -0.364, 1.703, 0.056, 0.348)
  a.box(porcelain, 0.169, 1.522, -0.374, 1.599, 0.029, 0.304)
  for (const s of sides) {
    a.box(bronze, 0.171 + s * 0.819, 1.152, -0.305, 0.063, 0.781, 0.311)
    a.box(porcelain, 0.171 + s * 0.774, 1.157, -0.291, 0.039, 0.709, 0.289)
  }
  for (let j = -2; j <= 2; j++)
    for (let n = -1; n <= 1; n++) {
      const u = 0.167 + j * 0.289,
        y = 1.175 + n * 0.222,
        v = -0.363 - n * 0.048
      a.tube(brass, u, y, v, 0.029, 0.067, 1, 12, 0, half)
      a.tube(porcelain, u, y, v + 0.043, 0.021, 0.027, 1, 12, 0, half)
      a.ball(0xffde9f, u, y, v + 0.073, 0.038, 0.038, 0.054)
      a.rod(bronze, [u, y, v + 0.11], [u + 0.01, y - 0.022, v + 0.112], 0.002)
    }
  for (let j = 0; j < 4; j++) {
    const u = 0.236 + j * 0.199
    a.tube(dark, u, 0.535, 0.437, 0.076, 0.065, 1, 20, 0, half)
    a.tube('23', u, 0.535, 0.477, 0.064, 0.019, 1, 20, 0, half)
    a.tube(brass, u, 0.522, 0.5, 0.013, 0.051, 1, 12, 0, half)
  }
  a.box(bronze, 0.123, 0.596, 0.415, 0.063, 0.142, 0.067)
  a.rod(dark, [0.122, 0.574, 0.412], [0.088, 0.344, 0.486], 0.012)
  a.rod(dark, [0.088, 0.344, 0.486], [0.037, 0.192, 0.261], 0.012)
  a.rod(dark, [0.037, 0.192, 0.261], [0.057, 0.214, -0.962], 0.012)
  k.merge(a, x, 0, z)
}

export function bench(k: Craft, x: number, z: number, yaw: number, n: number, marble = false) {
  const a = new Craft()
  const w = 0.623 * n
  a.shade(0, 0, w * 1.32, 0.873)
  a.box(tiling('plain', n * 0.5, 0.39), 0, 0.184, 0, w - 0.1, 0.358, 0.409)
  a.box(jade, 0, 0.105, 0, w - 0.064, 0.029, 0.419)
  if (marble) a.box(stone, 0, 0.402, 0, w, 0.088, 0.52)
  else {
    for (let i = 0; i < 7; i++) {
      const dz = (i - 3) * 0.073
      a.box(teak, 0, 0.401, dz, w, 0.057, 0.066)
      for (const s of sides) a.tube(brass, s * (w / 2 - 0.054), 0.432, dz, 0.004, 0.004, 1, 6)
    }
    for (const y of [0.661, 0.745, 0.829]) a.box(teak, 0, y, -0.252, w, 0.069, 0.033)
    for (const s of sides) a.box(teak, s * (w / 2 - 0.071), 0.638, -0.268, 0.049, 0.47, 0.044)
  }
  for (let j = 0; j < n; j++) a.seats.push({ x: (j - (n - 1) / 2) * 0.623, z: 0, yaw: -pi, pitch: -0.184 })
  k.merge(a, x, 0, z, yaw)
}
const haze = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  uniforms: { time: { value: 0 } },
  vertexShader: `varying vec2 p; varying float seed;
 void main(){
 p=uv; seed=instanceMatrix[3].z*1.32;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
  fragmentShader: `uniform float time;varying vec2 p;varying float seed;
 void main(){
 float y=p.y*7.1-time*.961+seed;
 float x=p.x*5.82+sin(y*.82)+.46*sin(y*2.1-time*.31);
 float value=.69+.19*sin(y+cos(1.64*x))+.1*sin(y*2.43+sin(x*4.64));
 vec2 rim=smoothstep(vec2(.0),vec2(.19,.22),min(p,1.-p));
 gl_FragColor=vec4(.832,.902,.945,value*rim.x*rim.y*.091);
 #include <colorspace_fragment>
 }`,
})
const sheet = new T.PlaneGeometry()
export function vapour(k: Craft, ticks: Tick[], x: number, z: number) {
  for (let i = 0; i < 8; i++) {
    k.put(sheet, haze, [x, 1.346, z + (i - 3.5) * 0.487], [2.115, 2.69, 1], [0, 0.25 * Math.sin(2.5 * i), 0])
  }
  for (let j = -1; j <= 1; j++) {
    k.put(sheet, haze, [x + j * 0.542, 1.314, z], [3.71, 2.641, 1], [0, half, 0])
  }
  ticks.push((t) => {
    haze.uniforms.time.value = t
  })
}
