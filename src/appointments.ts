import { basin } from './basin.ts'
import { hang } from './foyer.ts'
import { Craft, cream, brass, light, half, sides, pi, dark, red } from './craft.ts'

export function appointments(
  k: Craft,
  W: number,
  s: number,
  running: boolean,
  lit: boolean,
  n: number,
  upper: boolean,
  // Officers had plain white panelling, no damask and no pictures.
  plain = false,
) {
  const x = s * (W - 0.53)
  for (const side of sides) {
    for (let i = 0; i < 3; i++) {
      const z = -0.79 - i * 1.49
      k.box(plain ? 0xefebdf : '29', side * (W - 0.011), 1.27, z, 0.042, 2.513, 1.484)
      for (const dx of sides) k.box(cream, side * (W - 0.044), 1.294, z + 0.723 * dx, 0.044, 2.391, 0.044)
    }
    for (const [h, thickness] of [
      [0.106, 0.149],
      [0.171, 0.036],
      [0.933, 0.039],
      [2.385, 0.049],
      [2.429, 0.087],
      [2.488, 0.096],
    ]) {
      k.box(h === 0.933 && !plain ? brass : cream, side * (W - 0.075), h, -2.291, 0.086, thickness, 4.45)
      k.box(h === 0.933 && !plain ? brass : cream, 0, h, -4.437, 2 * W - 0.091, thickness, 0.102)
    }
    for (let i = 0; i < 4; i++) {
      const h = 0.741 + i * 0.069
      k.rod(brass, [x + side * 0.45, h, -3.244], [x + side * 0.321, h, -3.244], 0.015)
      k.ball(brass, x + side * 0.314, h, -3.244, 0.022)
    }

    const rodX = x + side * 0.462
    for (let i = 0; i < 7; i++) k.ring(brass, rodX, 0.77 + i * 0.037, -3.25, 0.032, 0.009, half)
    k.rod(brass, [x + side * 0.33, 0.716, -3.24], [x + side * 0.33, 1.15, -3.24], 0.014)
  }
  k.rod(brass, [x - 0.33, 1.15, -3.24], [x + 0.33, 1.15, -3.24], 0.019)
  for (let j = -4; j <= 4; j++) {
    const u = x + j * 0.072
    k.tube(brass, u, 0.939, -3.24, 0.009, 0.412)
    k.ball(brass, u, 0.947, -3.24, 0.016, 0.041, 0.016)
  }
  k.box('33', x, 0.6745, -1.596, 0.933, 0.08, 0.464)
  for (const q of sides) {
    k.rod('33', [x - 0.455, 0.699, -1.596 + q * 0.222], [x + 0.455, 0.699, -1.596 + q * 0.222], 0.021)
    for (const d of sides) k.box(0xc5a168, x, 0.715, -1.596 + q * (0.193 + d * 0.007), 0.925, 0.002, 0.004)
  }
  for (let i = 0; i < 37; i++) {
    k.rod(cream, [x - 0.44 + i * 0.024, 0.706, -1.364], [x - 0.44 + i * 0.024, 0.659, -1.332], 0.004, 5)
  }
  for (let i = 0; i < 6; i++) {
    const u = x - s * (0.471 + 0.005 * (i % 2))
    const z = -1.396 - i * 0.079
    k.box('33', u, 0.565, z, 0.022, 0.272, 0.081)
    k.rod('33', [u, 0.433, z], [u, 0.696, z], 0.015)
  }
  if (!upper && !plain) {
    k.box('35', s * (W - 0.073), 1.707, -2.287, 0.058, 0.861, 0.969)
    for (const dz of sides) k.box(brass, s * (W - 0.103), 1.707, -2.287 + dz * 0.496, 0.048, 0.908, 0.026)
    for (const h of [1.268, 2.145]) k.box(brass, s * (W - 0.103), h, -2.287, 0.048, 0.026, 1)
  }
  const m = new Craft()
  m.box('31', 0, 0.463, 0, 0.823, 0.853, 0.469)
  m.box('36', 0, 0.916, 0, 0.873, 0.069, 0.541)
  m.box('36', 0, 1.024, -0.216, 0.864, 0.169, 0.045)
  for (const q of sides) {
    m.box('2', 0.198 * q, 0.439, 0.239, 0.364, 0.76, 0.027)
    m.ball(brass, 0.061 * q, 0.73, 0.283, 0.03)
    m.tube(brass, 0.32 * q, 1.487, -0.172, 0.021, 0.731)
    m.ball(brass, 0.32 * q, 1.86, -0.172, 0.036)
  }
  basin(m, running)
  m.box('31', 0, 1.634, -0.203, 0.637, 0.747, 0.05)
  m.glass(0, 1.634, -0.157, 0.553, 0.653)
  for (const a of sides) {
    m.box(brass, a * 0.282, 1.634, -0.16, 0.012, 0.674, 0.018)
    m.box(brass, 0, 1.634 + a * 0.332, -0.16, 0.57, 0.012, 0.018)
    for (const b of sides) m.ball(brass, a * 0.301, 1.634 + b * 0.352, -0.17, 0.009)
  }
  k.merge(m, s * (W - 0.324), 0, -0.681, -s * half)
  // Reading lamp, retainer and hooks for outerwear
  const lampX = -s * (W - 0.217)
  k.box(brass, -s * (W - 0.069), 1.637, -2.937, 0.055, 0.664, 0.797)
  // Not every cabin has the same view of the same evening.
  const choice = (n * 7 + 3) % 5
  if (choice > 3) k.box('12', -s * (W - 0.102), 1.637, -2.937, 0.026, 0.604, 0.742)
  else hang(k, choice, -s * (W - 0.116), 1.637, -2.937, s * half, 0.742, 0.604)
  k.rod(brass, [-s * (W - 0.064), 1.457, -2.19], [lampX, 1.457, -2.19], 0.023)
  k.tube(brass, lampX, 1.586, -2.19, 0.018, 0.281)
  k.tube(n % 2 ? '33' : '26', lampX, 1.788, -2.19, 0.151, 0.249, 0.66, 28)
  for (const h of [1.668, 1.917]) k.ring(brass, lampX, h, -2.19, h > 1.8 ? 0.104 : 0.151, 0.009, half)
  k.ball(lit ? light : cream, lampX, 1.659, -2.19, 0.064, 0.085, 0.064)
  for (let i = 0; i < 24; i++) {
    const a = (i * pi) / 12
    k.rod(
      brass,
      [lampX + Math.sin(a) * 0.143, 1.66, -2.19 + Math.cos(a) * 0.143],
      [lampX + Math.sin(a) * 0.143, 1.609, -2.19 + Math.cos(a) * 0.143],
      0.004,
      4,
    )
  }
  for (let i = 0; i < 3; i++) {
    const z = -0.329 - i * 0.206
    k.rod(brass, [-s * (W - 0.061), 1.769, z], [-s * (W - 0.142), 1.824, z], 0.013)
    k.ball(brass, -s * (W - 0.142), 1.824, z, 0.024)
  }
  // Porcelain, brass-edged tea tray and writing set
  k.box('37', -0.177, 0.832, -3.996, 0.347, 0.007, 0.278)
  k.tube(cream, -0.187, 0.854, -3.986, 0.108, 0.023)
  k.tube(cream, -0.187, 0.915, -3.986, 0.048, 0.108, 1.394)
  k.tube(0x513a24, -0.187, 0.965, -3.986, 0.061, 0.012)
  k.ring(brass, -0.187, 0.97, -3.986, 0.066, 0.004, half)
  k.ring(cream, -0.114, 0.921, -3.986, 0.036, 0.008)
  k.box(red, 0.048, 0.841, -3.901, 0.081, 0.011, 0.091, 0.18)
  k.box(dark, 0.535, 0.84, -3.941, 0.141, 0.032, 0.163)
}
