import { Craft, brass, cream, dark, half, sides, pi, type Finish } from './craft.ts'

// Fitted nightstand in the return between the headboard and the
// writing desk. The top clears the dado and the porthole curtains.
export function nightstand(k: Craft, side: number, W: number, offset: number, wood: Finish) {
  const inside = 0.895 + Math.abs(offset),
    outside = W - 0.128
  const width = outside - inside
  const x = side * (inside + width * 0.5),
    z = -3.894,
    d = 0.648
  k.box(wood, x, 0.085, z, width - 0.055, 0.127, d - 0.068)
  k.box(wood, x, 0.405, z, width - 0.031, 0.541, d - 0.044)
  k.box(wood, x, 0.167, z, width - 0.011, 0.041, d - 0.022)
  k.box(wood, x, 0.676, z, width, 0.053, d)
  k.box(brass, x, 0.705, z, width - 0.003, 0.008, d - 0.005)
  k.box('36', x, 0.726, z, width - 0.009, 0.036, d - 0.01)
  for (const y of [0.267, 0.423, 0.579]) {
    k.box('1', x, y, z + 0.308, width - 0.067, 0.143, 0.029)
    k.box(wood, x, y, z + 0.325, width - 0.094, 0.109, 0.014)
    k.tube(brass, x, y, z + 0.338, 0.029, 0.014, 1, 16, 0, half)
    k.ball(brass, x, y, z + 0.362, 0.021, 0.018, 0.022)
    for (const q of sides) k.box('1', x + q * (width * 0.5 - 0.052), y, z + 0.336, 0.012, 0.105, 0.009)
  }
  // Brass carriage clock under the retaining rail.
  const a = x - side * width * 0.121,
    b = z - 0.101
  k.box('1', a, 0.755, b, 0.173, 0.025, 0.116)
  k.box(brass, a, 0.857, b, 0.144, 0.186, 0.094)
  k.box(cream, a, 0.858, b + 0.048, 0.113, 0.147, 0.008)
  k.ring(brass, a, 0.869, b + 0.056, 0.049, 0.005)
  for (let i = 0; i < 12; i++) {
    const angle = (i * pi) / 6
    k.box(
      dark,
      a + 0.039 * Math.sin(angle),
      0.869 + 0.039 * Math.cos(angle),
      b + 0.055,
      0.002,
      0.009,
      0.002,
      0,
      0,
      -angle,
    )
  }
  k.rod(dark, [a, 0.869, b + 0.058], [a + 0.024, 0.89, b + 0.058], 0.0025)
  k.rod(dark, [a, 0.869, b + 0.059], [a - 0.018, 0.881, b + 0.059], 0.0033)
  k.ring(brass, a, 0.953, b, 0.037, 0.004)
  for (const q of sides) {
    k.tube(brass, x + q * (width * 0.5 - 0.024), 0.803, z - 0.276, 0.009, 0.121)
    k.ball(brass, x + q * (width * 0.5 - 0.024), 0.867, z - 0.276, 0.014)
  }
  k.rod(
    brass,
    [x - width * 0.5 + 0.024, 0.847, z - 0.276],
    [x + width * 0.5 - 0.024, 0.847, z - 0.276],
    0.007,
  )
  return { x, z, width, depth: d }
}

export function washFront(k: Craft, wood: Finish, hospital: boolean) {
  const panel = hospital ? cream : wood
  k.box(panel, 0, 0.103, -3.789, 1.306, 0.122, 0.039)
  for (const side of sides) {
    const x = side * 0.314
    k.box(panel, x, 0.491, -3.772, 0.597, 0.642, 0.037)
    k.box(panel, x, 0.482, -3.748, 0.486, 0.543, 0.024)
    for (const s of sides) {
      k.box(panel, x + s * 0.251, 0.482, -3.738, 0.025, 0.563, 0.027)
      k.box(panel, x, 0.482 + s * 0.275, -3.738, 0.499, 0.024, 0.027)
      k.tube(brass, 0.595 * side, 0.482 + s * 0.214, -3.741, 0.011, 0.094, 1, 10)
    }
    k.tube(brass, 0.094 * side, 0.724, -3.749, 0.032, 0.025, 1, 16, 0, half)
    k.ball(brass, 0.094 * side, 0.724, -3.727, 0.022)
  }
  k.box(cream, 0, 1.024, -4.392, 1.336, 0.13, 0.047)
  k.box(cream, 0.513, 0.983, -3.979, 0.181, 0.031, 0.122)
  k.box(0xe8d2af, 0.515, 1.011, -3.978, 0.111, 0.039, 0.061, 0.18)
}

export function sofaArms(k: Craft, x: number, z: number, wood: Finish) {
  for (const s of sides) {
    const end = z + s * 0.827
    k.box(wood, x, 0.645, end, 0.637, 0.157, 0.101)
    k.box('34', x, 0.757, end, 0.637, 0.103, 0.118)
    k.rod('34', [x - 0.31, 0.819, end], [x + 0.31, 0.819, end], 0.062, 18)
    for (const q of sides) {
      k.tube(brass, x + q * 0.312, 0.819, end, 0.059, 0.018, 1, 18, 0, 0, half)
      k.ball(brass, x + q * 0.325, 0.819, end, 0.019)
    }
  }
}
