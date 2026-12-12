import * as T from 'three'
import { catwalks } from './catwalk.ts'
import { Craft, cream, dark, brass, red, coal, sides, half, pi, group, lit, type Tick } from './craft.ts'
import { enamel, hangingLamp } from './yard.ts'
import type { Floor } from './walk.ts'

export function helm(k: Craft, x: number, y: number, z: number, r: number, finish: number | string = '0') {
  k.ring(finish, x, y, z, r, r * 0.068)
  k.ring(brass, x, y, z, r * 0.815, 0.014)
  for (let i = 0; i < 10; i++) {
    const a = (i * 2 * pi) / 10
    k.rod(finish, [x, y, z], [x + Math.sin(a) * r * 1.21, y + Math.cos(a) * r * 1.21, z], r * 0.042)
  }
  k.tube(brass, x, y, z, 0.176 * r, 0.134, 1, 22, 0, half)
}

// The outboard face of each double-ended boiler becomes visible from the
// new side passage. Model its three furnaces, riveted end plate and stays.
function boilerEnd(k: Craft, s: number, z: number, glow: T.Material) {
  const a = new Craft()
  a.tube('24', 0, 2.63, 0, 2.013, 0.118, 1, 56, 0, half)
  a.ring(0x576269, 0, 2.63, 0.063, 1.956, 0.069)
  a.ring(dark, 0, 2.63, 0.086, 1.825, 0.018)
  for (let i = 0; i < 48; i++) {
    const theta = (i * pi) / 24
    a.ball(0x81878a, 1.899 * Math.sin(theta), 2.63 + 1.899 * Math.cos(theta), 0.099, 0.041, 0.041, 0.033)
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * 1.011
    a.tube(coal, x, 1.812, 0.124, 0.444, 0.183, 1, 40, 0, half)
    a.ring(0x4d4943, x, 1.812, 0.216, 0.41, 0.032)
    a.box('24', x, 1.812, 0.212, 0.639, 0.549, 0.093)
    a.box(glow, x, 1.812, 0.267, 0.509, 0.36, 0.031)
    for (let i = -2; i <= 2; i++) a.box(dark, x + i * 0.099, 1.812, 0.291, 0.061, 0.379, 0.038)
    a.box(0x453b33, x, 1.451, 0.249, 0.723, 0.072, 0.393)
    for (const q of sides) {
      a.tube(brass, x - 0.31, 1.812 + q * 0.175, 0.293, 0.029, 0.112)
      a.tube(dark, x, 2.159 + q * 0.362, 0.172, 0.038, 0.143, 1, 10, 0, half)
    }
    a.rod(brass, [x + 0.214, 1.844, 0.332], [x + 0.401, 1.844, 0.332], 0.021)
    a.ball(0x362522, x + 0.411, 1.844, 0.332, 0.036)
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 5; j++) {
        const u = x + i * 0.165,
          v = 2.537 + j * 0.214
        a.tube(0x525a60, u, v, 0.093, 0.044, 0.061, 1, 6, 0, half)
      }
  }
  a.rod(dark, [-1.481, 3.32, 0.238], [1.481, 3.32, 0.238], 0.079, 18)
  for (const q of sides) {
    a.tube(brass, q * 1.458, 2.991, 0.239, 0.045, 0.724)
    a.tube(dark, q * 1.458, 2.704, 0.228, 0.083, 0.152)
    a.ring(red, q * 1.458, 2.715, 0.331, 0.118, 0.018)
    a.rod(brass, [q * 1.458 - 0.12, 2.715, 0.33], [q * 1.458 + 0.12, 2.715, 0.33], 0.017)
    a.rod(brass, [q * 1.458, 2.602, 0.33], [q * 1.458, 2.829, 0.33], 0.017)
  }
  a.box(enamel('HARLAND & WOLFF'), 0, 3.731, 0.119, 0.876, 0.165, 0.046)
  k.merge(a, 8.259 * s, 0, z, s * half)
  for (const offset of [-1.97, 1.97]) {
    const X = (5.44 + offset) * s
    k.box('24', X, 0.274, z, 0.405, 0.549, 2.452)
    k.box(dark, X, 0.587, z, 0.478, 0.169, 2.191)
    for (const q of sides) k.box(dark, X, 0.696, z + q * 0.901, 0.482, 0.337, 0.377)
    for (const h of [0, 0.036]) k.ring(0x3d4448, X + s * h, 2.63, z, 2.061, 0.043, 0, half)
  }
}
function bearing(k: Craft, s: number, z: number) {
  const x = s * 5.44
  k.box('24', x, 0.121, z, 5.848, 0.242, 0.687)
  k.box(dark, x, 0.75, z, 1.081, 1.364, 0.667)
  k.tube('24', x, 1.91, z, 0.59, 0.681, 1, 28, 0, half)
  for (const q of sides) {
    k.ring(brass, x, 1.91, z + q * 0.354, 0.453, 0.052)
    const foot = x + q * 2.617
    k.box(0x424a4e, foot, 0.204, z, 0.718, 0.162, 0.792)
    for (const j of sides)
      for (const i of sides) k.tube(brass, foot + j * 0.273, 0.305, z + i * 0.285, 0.041, 0.068, 1, 6)
    k.tube(0x6c7779, x + q * 2.52, 0.414, z, 0.323, 0.117, 1, 20)
  }
}

export function machinery(
  root: T.Group,
  k: Craft,
  f: Floor,
  ticks: Tick[],
  id: string,
  W: number,
  L: number,
  H: number,
) {
  const fire = new T.MeshBasicMaterial({ color: new T.Color(3, 0.34, 0.022) })
  const engine = id === 'engine'
  f.spawn.z = L - 1.38
  f.spawn.pitch = engine ? 0.34 : 0.12
  // Keep the central and both outboard aisles connected around the ends
  // of the machinery. The lower boilers abut the forward bulkhead.
  const stations = engine ? [-5.542, 0, 5.542] : [-4.786, -0.608, 3.57]
  const bankStart = engine ? -8.442 : -L,
    bankEnd = engine ? 8.442 : 5.708
  const bankDepth = bankEnd - bankStart,
    mid = (bankStart + bankEnd) / 2
  const outer = 8.727,
    inner = 1.765
  for (const s of sides) {
    const x = s * 5.44
    f.add((s * (inner + outer)) / 2, mid, outer - inner, bankDepth)
    for (let i = 0; i < 5; i++)
      k.rod(
        i % 2 ? brass : dark,
        [s * (1 + i * 0.31), H - 0.51, -L],
        [s * (1 + i * 0.31), H - 0.51, L],
        0.125,
        14,
      )
    for (const z of stations) {
      if (!engine) {
        boilerEnd(k, s, z, fire)
        k.tube(dark, x, 2.63, z, 2.063, 5.66, 1, 48, half, half)
        k.tube(coal, 2.582 * s, 2.63, z, 1.971, 0.18, 1, 40, half, half)
        k.ring(0x56606a, 2.46 * s, 2.63, z, 1.971, 0.078, 0, half)
        for (let j = 0; j < 36; j++) {
          const a = (j * pi) / 18
          k.ball(0x72695c, s * 2.411, 2.63 + Math.cos(a) * 1.92, z + Math.sin(a) * 1.92, 0.052)
        }
        for (const j of [-1, 0, 1]) {
          k.box(dark, s * 2.36, 1.8, z + j, 0.36, 0.89, 0.86)
          k.box(fire, s * 2.16, 1.82, z + j, 0.053, 0.48, 0.52)
          for (let i = -2; i <= 2; i++) k.box(coal, s * 2.103, 1.81, z + j + i * 0.103, 0.064, 0.528, 0.038)
          k.box(0x453b33, s * 2.09, 1.44, z + j, 0.368, 0.12, 0.73)
        }
        for (let i = 0; i < 9; i++)
          k.rod(brass, [s * 2.3, 2.89, z - 1.49 + i * 0.37], [s * 2.3, 4.65, z - 0.84 + i * 0.21], 0.094)
        k.tube(0x393735, x, 6, z, 1.58, 4)
      } else {
        for (const q of sides) bearing(k, s, z + q * 2.449)
        k.tube(dark, x, 9, z, 2.4, 4.5, 1, 36)
        for (const y of [6.83, 7.05, 10.88, 11.1]) k.tube(0x5c6467, x, y, z, 2.56, 0.162, 1, 40)
        for (const a of sides)
          for (const b of sides)
            k.rod(0x5a665f, [x + a * 2.65, 0.05, z + b * 2.449], [x + a * 1.546, 7, z + b * 1.53], 0.27)
        const wheel = group(root, x, 1.91, z),
          m = new Craft()
        helm(m, 0, 0, 0, 1.52, dark)
        m.tube(dark, 0, 0, 0, 0.37, 5.542, 1, 26, 0, half)
        m.tube(brass, 0, 1.29, 0, 0.232, 0.79, 1, 18, 0, half)
        m.bake(wheel)
        const piston = group(root, x, 4.4, z + 0.51),
          p = new Craft()
        p.tube(0xbabeb4, 0, 1.772, 0, 0.22, 3.62)
        p.box(brass, 0, 0, 0, 1.08, 0.54, 0.66)
        p.bake(piston)
        const crank = group(root),
          c = new Craft()
        c.box(0x747d7e, 0, 0, 0, 0.338, 3.37, 0.314)
        c.bake(crank)
        ticks.push((t) => {
          const phase = t * 3.7 + z * 0.34 + s * 1.57,
            d = 1.29 * Math.sin(phase)
          wheel.rotation.z = phase
          const low = 1.91 + 1.29 * Math.cos(phase),
            high = low + Math.sqrt(3.37 ** 2 - d * d)
          piston.position.y = high
          crank.position.set(x - d / 2, (low + high) / 2, z + 0.51)
          crank.rotation.z = -Math.asin(d / 3.37)
        })
      }
      if (!engine) {
        for (let i = 0; i < 9; i++) {
          const u = z - 1.49 + i * 0.37,
            v = z - 0.84 + i * 0.21
          k.tube(0x4d4e46, s * 2.3, 2.806, u, 0.115, 0.206)
          k.rod(brass, [s * 2.3, 4.651, v], [s * 4.106, 4.651, v], 0.095)
        }
      }
      k.rod(brass, [s * 1.99, 0, z + 1.87], [s * 1.99, H, z + 1.87], 0.084)
      k.tube(brass, s * 1.99, 1.675, z + 1.954, 0.215, 0.132, 1, 32, 0, half)
      k.box('23', s * 1.99, 1.675, z + 2.029, 0.429, 0.429, 0.026)
      k.ring(brass, s * 1.99, 1.675, z + 2.05, 0.196, 0.021)
      for (const h of [0.33, 1.25, 2.022, 2.55, 3.36, 4.72]) {
        k.tube(dark, s * 1.99, h, z + 1.87, 0.132, 0.061, 1, 18)
        for (let i = 0; i < 8; i++)
          k.tube(
            brass,
            s * 1.99 + 0.104 * Math.sin((i * pi) / 4),
            h,
            z + 1.87 + 0.104 * Math.cos((i * pi) / 4),
            0.014,
            0.092,
            1,
            6,
          )
      }
      helm(k, s * 1.99, 1.108, z + 2, 0.187, red)
    }
    // Continuous rails and plinths follow the collision footprints.
    const keep = (a: number, z: number, u: number, v: number) => {
      const length = Math.hypot(a - u, z - v)
      const n = Math.ceil(length / 1.637)
      for (let j = 0; j <= n; j++) {
        const x = s * (a + ((u - a) * j) / n),
          w = z + ((v - z) * j) / n
        k.tube(brass, x, 0.539, w, 0.031, 1.078)
        k.tube(dark, x, 0.07, w, 0.071, 0.14)
        k.ball(brass, x, 1.075, w, 0.048)
      }
      for (const h of [0.115, 0.576, 1.071])
        k.rod(h === 0.576 ? dark : brass, [a * s, h, z], [u * s, h, v], h === 1.071 ? 0.036 : 0.021)
    }
    keep(inner, bankStart, inner, bankEnd)
    keep(outer, bankStart, outer, bankEnd)
    keep(inner, bankEnd, outer, bankEnd)
    if (engine) keep(inner, bankStart, outer, bankStart)
    const centre = (s * (W + outer - 0.624)) / 2
    const breadth = W - 0.679 - outer
    for (const z of stations) {
      hangingLamp(k, centre, 3.298, z)
      k.tube(dark, centre, 3.533, z, 0.025, 0.162)
      k.box('24', centre, 0.013, z, breadth, 0.026, 1.618)
      for (let i = -10; i <= 10; i++)
        k.box(0x454e54, centre, 0.032, z + i * 0.074, breadth - 0.119, 0.015, 0.027)
      for (const q of sides) k.box(brass, centre + q * (breadth / 2 - 0.049), 0.033, z, 0.044, 0.016, 1.62)
    }
    for (const side of sides) {
      const z = side === 1 ? bankEnd - 0.044 : bankStart + 0.044
      if (!engine && side === -1) continue
      k.box(dark, x, 0.488, z, 5.585, 0.966, 0.076)
      for (let i = -12; i <= 12; i++)
        k.box(0x464949, x + i * 0.217, 0.477, z + side * 0.042, 0.049, 0.853, 0.026)
    }
  }
  f.region = [-W + 0.686, W - 0.686, -L + 0.342, L - 0.357]
  catwalks(k, f, W, L, engine)
  const glow = lit(root, 0, 1.7, 1, 14, 10, engine ? 0xffb461 : 0xff5616)
  ticks.push((t) => (glow.intensity = 18 + 3 * Math.sin(16 * t) + 2 * Math.cos(23 * t)))
}
export function bridge(k: Craft, f: Floor, root: T.Group, ticks: Tick[]) {
  f.spawn = { x: -1.28, z: 1.54, yaw: -0.49, pitch: -0.07 }
  k.box('0', 0, 0.455, -0.063, 0.31, 0.92, 0.384)
  const wheel = group(root, 0, 1.21, 0),
    spokes = new Craft()
  helm(spokes, 0, 0, 0, 0.586, '20')

  ticks.push((_, dt) => {
    wheel.rotation.z += ((root.userData.angle || 0) - wheel.rotation.z) * Math.min(1, dt * 4)
  })
  k.ring(brass, 0, 1.21, 0.036, 0.563, 0.009)
  k.ring(brass, 0, 1.21, 0.037, 0.611, 0.007)
  k.ring(brass, 0, 1.21, 0.067, 0.089, 0.014)
  for (let i = 0; i < 10; i++) {
    const a = (i * pi) / 5
    spokes.ball(brass, 0.588 * Math.sin(a), 0.588 * Math.cos(a), 0.039, 0.014)
    spokes.ball('20', 0.697 * Math.sin(a), 0.697 * Math.cos(a), 0, 0.036)
  }
  spokes.bake(wheel)
  k.box(enamel('R.M.S. TITANIC'), 0, 0.595, 0.204, 0.29, 0.069, 0.025)
  k.box(brass, 0, 0.814, 0, 0.388, 0.059, 0.484)
  k.box(brass, 0, 0.058, 0, 0.456, 0.114, 0.504)
  f.add(0, 0, 1.49, 0.41)
  for (const s of sides) {
    for (let j = 0; j < 2; j++) {
      const x = s * (2.32 + j * 1.21)
      k.tube(brass, x, 0.623, -0.86, 0.143, 1.25)
      for (const h of [0.05, 0.15, 0.862, 0.947]) k.tube(brass, x, h, -0.86, h > 0.4 ? 0.17 : 0.235, 0.073)
      k.tube(brass, x, 1.27, -0.86, 0.309, 0.23, 1, 36, 0, half)
      k.tube(cream, x, 1.27, -0.728, 0.267, 0.045, 1, 32, 0, half)
      for (let n = -5; n < 6; n++) {
        const a = n * 0.389
        k.box(
          n < 0 ? red : dark,
          x + Math.sin(a) * 0.217,
          1.27 + Math.cos(a) * 0.217,
          -0.7,
          0.026,
          0.077,
          0.015,
          0,
          0,
          -a,
        )
      }
      k.box(enamel('HARLAND & WOLFF'), x, 1.16, -0.694, 0.259, 0.057, 0.016)
      k.ring(brass, x, 1.27, -0.692, 0.261, 0.015)
      k.rod(brass, [x, 1.26, -0.68], [x + s * 0.14, 1.65, -0.68], 0.034)
      k.ball('1', x + s * 0.14, 1.65, -0.68, 0.065)
      f.add(x, -0.86, 0.68, 0.59)
    }
    for (const x of [6, 9.4]) {
      k.box('0', s * x, 0.53, -0.9, 2.38, 1, 0.87)
      k.box(cream, s * x, 1.033, -0.9, 1.66, 0.01, 0.798)
      f.add(s * x, -0.9, 2.4, 0.9)
    }
  }
  k.tube(brass, 0, 0.688, -1.351, 0.264, 1.37)
  k.ball(brass, 0, 1.377, -1.35, 0.32, 0.246, 0.32)
  for (const s of sides) k.ball(s > 0 ? 0x346750 : red, 0.38 * s, 1.324, -1.35, 0.125)
  f.add(0, -1.35, 1, 0.679)
}
export function overhead(k: Craft, H: number, W: number, L: number) {
  for (let j = -L + 1; j < L; j += 2.58) {
    k.box(dark, 0, H - 0.073, j, W * 2, 0.152, 0.1)
    k.tube(brass, 0, H - 0.17, j, 0.143, 0.143)
    hangingLamp(k, 0, H - 0.32, j)
  }
  for (const s of sides) k.box(0x675b49, W * s * 0.74, H - 0.225, 0, 0.1, 0.1, L * 2)
}
