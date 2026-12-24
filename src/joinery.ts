import { Craft, brass, cream, dark, half, pi, sides, type Finish } from './craft.ts'

export function border(
  k: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  mat: Finish,
  t = 0.028,
) {
  for (const q of sides) {
    k.box(mat, x + (q * w) / 2, y, z, t, h + t, t)
    k.box(mat, x, y + (q * h) / 2, z, w, t, t)
  }
}
export function rose(k: Craft, x: number, z: number, rich: boolean) {
  const rim = rich ? brass : dark
  for (let i = 0; i < 3; i++) k.tube(rim, x, 2.524 - 0.039 * i, z, 0.291 - 0.046 * i, 0.041, 0.9, 32)
  k.ring(rim, x, 2.494, z, 0.277, 0.011, half)
  k.ring(rim, x, 2.403, z, 0.183, 0.014, half)
  k.ring(rim, x, 2.358, z, 0.159, 0.009, half)
  for (let i = 0; i < 6; i++) {
    const s = Math.sin((i * pi) / 3),
      c = Math.cos((i * pi) / 3)
    k.rod(rim, [x + 0.181 * s, 2.411, z + 0.181 * c], [x + 0.122 * s, 2.285, z + 0.122 * c], 0.006, 5)
  }
  k.tube(rim, x, 2.273, z, 0.099, 0.026, 0.91)
  k.ball(brass, x, 2.236, z, 0.032, 0.043, 0.032)
}
export function frame(a: Craft, w: number, rich: boolean, hinge = -1) {
  for (const s of sides) {
    // Runs a hair past the joint, or a dark slit opens between two cabins.
    const dx = w / 2 - 0.65,
      b = 0.652 + dx / 2
    for (const [y, h, z] of [
      [0.064, 0.112, 0.149],
      [0.146, 0.021, 0.142],
      [0.187, 0.037, 0.126],
      [0.761, 0.036, 0.113],
      [2.366, 0.023, 0.101],
      [2.407, 0.073, 0.094],
    ]) {
      a.box(rich ? '1' : dark, b * s, y, z, dx, h, 0.066)
    }
    a.rod('20', [0.666 * s, 0.839, 0.163], [w * 0.5 * s, 0.839, 0.163], 0.034, 12)
    for (const d of [-1, 1]) {
      const x = (b + d * (dx / 2 - 0.081)) * s
      a.rod(brass, [x, 0.79, 0.073], [x, 0.835, 0.168], 0.018, 8)
      a.tube(brass, x, 0.838, 0.163, 0.041, 0.036, 1, 12, 0, 0, half)
      // The painted panels of the upper decks have frames of their own.
      if (rich) continue
      for (const y of [0.29, 0.673, 1.212, 2.23]) {
        a.box(cream, s * b, y, 0.091, dx - 0.149, 0.025, 0.04)
      }
      for (const y of [0.486, 1.72]) a.box(cream, x, y, 0.082, 0.028, y < 1 ? 0.37 : 1.04, 0.044)
    }
    for (const [x, z] of [
      [0.581, 0.134],
      [0.634, 0.149],
      [0.669, 0.105],
    ]) {
      a.box('1', x * s, 1.07, z, 0.026, 2.147, 0.036)
      a.box('1', 0, x + 1.497, z, 2 * x, 0.025, 0.035)
    }
    a.box('1', 0.619 * s, 0.129, 0.132, 0.149, 0.238, 0.119)
    a.box('20', 0.619 * s, 2.091, 0.131, 0.151, 0.147, 0.112)
    a.ball(brass, 0.619 * s, 2.09, 0.193, 0.035, 0.035, 0.014)
  }
  for (const y of [0.238, 0.981, 1.943]) {
    a.tube(brass, hinge * 0.548, y, 0.141, 0.02, 0.172)
    for (const v of sides) a.ball(brass, hinge * 0.548, y + v * 0.093, 0.141, 0.022)
  }
  a.box(brass, 0.728, 1.243, 0.117, 0.098, 0.16, 0.06)
  a.tube(cream, 0.728, 1.243, 0.162, 0.031, 0.036, 1, 14, 0, half)
}
export function handle(k: Craft, x: number) {
  for (const s of sides) {
    k.tube(brass, x, 1, s * 0.102, 0.061, 0.064, 1, 20, 0, half)
    k.tube(brass, x, 1, s * 0.145, 0.031, 0.089, 1, 14, 0, half)
    k.ball('20', x, 1, s * 0.184, 0.054, 0.054, 0.047)
    k.ring(brass, x, 1, s * 0.173, 0.049, 0.007)
    k.ball(dark, x, 0.927, s * 0.083, 0.01, 0.02, 0.007)
  }
}
export function luggage(k: Craft, x: number, z: number, y: number, green: boolean) {
  const leather = green ? 0x2d413c : 0x6a321e
  k.box(leather, x, y + 0.147, z, 0.639, 0.285, 0.382)
  k.box('20', x, y + 0.219, z, 0.649, 0.032, 0.398)
  for (const s of sides) {
    k.box(0x311e14, x + s * 0.172, y + 0.154, z, 0.049, 0.307, 0.401)
    k.box(brass, x + s * 0.172, y + 0.22, z + 0.205, 0.067, 0.052, 0.018)
    for (const t of sides)
      for (const h of [0.034, 0.26]) {
        k.box(brass, x + s * 0.304, y + h, z + t * 0.18, 0.044, 0.052, 0.041)
        k.ball(dark, x + s * 0.301, y + h, z + t * 0.204, 0.005)
      }
    k.rod(brass, [x + s * 0.073, y + 0.151, z + 0.201], [x + s * 0.073, y + 0.151, z + 0.254], 0.009)
  }
  k.rod(0x2d1c15, [x - 0.084, y + 0.151, z + 0.252], [x + 0.084, y + 0.151, z + 0.252], 0.017)
  k.box(cream, x + 0.199, y + 0.31, z - 0.044, 0.134, 0.008, 0.096, 0.39)
}
