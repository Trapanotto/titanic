import * as T from 'three'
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
  for (const s of sides) {
    const x = s * 5.44
    f.add(x, 0, 6.72, L * 2)
    for (let i = 0; i < 5; i++)
      k.rod(
        i % 2 ? brass : dark,
        [s * (1 + i * 0.31), H - 0.51, -L],
        [s * (1 + i * 0.31), H - 0.51, L],
        0.125,
        14,
      )
    for (const z of [-L * 0.62, 0, L * 0.62]) {
      if (!engine) {
        k.tube(dark, x, 2.63, z, 2.17, 5.66, 1, 48, half, half)
        k.tube(coal, 2.582 * s, 2.63, z, 2.03, 0.18, 1, 40, half, half)
        k.ring(0x56606a, 2.46 * s, 2.63, z, 2.02, 0.086, 0, half)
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
        k.tube(dark, x, 9, z, 2.4, 4.5, 1, 36)
        for (const y of [6.83, 7.05, 10.88, 11.1]) k.tube(0x5c6467, x, y, z, 2.56, 0.162, 1, 40)
        for (const a of sides)
          for (const b of sides)
            k.rod(0x5a665f, [x + a * 2.65, 0.05, z + b * 2.76], [x + a * 1.546, 7, z + b * 1.53], 0.27)
        const wheel = group(root, x, 1.91, z),
          m = new Craft()
        helm(m, 0, 0, 0, 1.52, dark)
        m.tube(dark, 0, 0, 0, 0.37, 6.26, 1, 26, 0, half)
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
    for (let j = -L + 1; j < L; j += 2) k.tube(brass, 1.78 * s, 0.54, j, 0.04, 1.08)
    k.box(brass, s * 1.78, 1.08, 0, 0.062, 0.067, L * 2)
  }
  f.region = [-1.77, 1.77, -L + 0.34, L - 0.35]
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
