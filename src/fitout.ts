import { Craft, brass, cream, coal, dark, red, half, light, dayglass, rng, sides } from './craft.ts'
import { fittings } from './lodging.ts'
import { basin, chinaBasin } from './basin.ts'
import { palm } from './botany.ts'
import { bed, chair, desk, cushionForBerth, table } from './furniture.ts'
import type { Room } from './manifest.ts'
import { appointments } from './appointments.ts'
import { luggage } from './joinery.ts'
import { helm } from './works.ts'

// Local coordinates are measured from the centre of the threshold, looking into the room.
export function roomSide(c: Room) {
  if (c.deck === 3 && c.number === 41) return -1
  const rand = rng(c.number * 731 + Math.floor(c.x * 1193) + c.deck * 31)
  rand()
  return rand() > 0.5 ? 1 : -1
}
export function fit(
  c: Room,
  k: Craft,
  lit: boolean,
  block: (x: number, z: number, w: number, d: number) => void,
  running = false,
  made = false,
) {
  const { kind, w, number, deck } = c
  const feature = fittings(c)
  const rand = rng(number * 731 + Math.floor(c.x * 1193) + deck * 31)
  const W = w / 2 - 0.065,
    first = ['class1', 'suite', 'officers'].includes(kind)
  const wood = first ? (number % 3 === 0 ? '1' : '31') : kind === 'crew' ? 0x6b675f : '20'
  const fabric = [0x31565a, 0x823d32, 0x8d6b39, 0x43614b, 0x523748][Math.floor(rand() * 5)]
  const ice = kind === 'cold'
  k.box(
    first ? (number % 2 ? '30/2/3' : '9/2/3') : ice ? '11/3/4' : '10/2/3',
    0,
    0.011,
    -2.31,
    w - 0.11,
    0.02,
    4.48,
  )
  if (c.title === 'Privatpromenade') {
    k.box('10/2/4', 0, 0.024, -2.29, w - 0.11, 0.027, 4.48)
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.994
      k.box('0', x, 1.637, -4.409, 0.998, 1.582, 0.105)
      k.box(dayglass, x, 1.637, -4.336, 0.877, 1.443, 0.045)
      for (const h of [1.322, 1.943]) k.box('31', x, h, -4.29, 0.896, 0.037, 0.054)
      k.box('31', x, 1.637, -4.29, 0.042, 1.441, 0.054)
      k.box('0', x, 0.766, -4.278, 1, 0.123, 0.287)
    }
    for (const s of sides) {
      palm(k, s * 1.012, -3.709, 0.73)
      block(s * 1.012, -3.709, 0.704, 0.704)
      chair(k, s * 0.984, -1.411, -s * 0.594 + Math.PI, 0x977347)
      block(s * 0.984, -1.411, 0.723, 0.819)
      k.tube(brass, s * 0.984, 2.409, -1.83, 0.139, 0.21)
      k.ball(light, s * 0.984, 2.273, -1.83, 0.132)
    }
    return
  }
  if (feature.skylight) {
    k.tube(brass, 0, 2.524, -3.285, 0.332, 0.046)
    k.tube('6', 0, 2.488, -3.285, 0.296, 0.029)
    k.ring(brass, 0, 2.474, -3.285, 0.296, 0.027, half)
    for (let j = -3; j <= 3; j++) {
      const h = Math.sqrt(0.29 ** 2 - (j * 0.07) ** 2)
      k.rod(brass, [-h, 2.469, -3.285 + j * 0.07], [h, 2.469, -3.285 + j * 0.07], 0.006)
    }
  } else if (c.side === c.dir && deck < 7) {
    k.tube(brass, 0, 1.64, -4.488, 0.33, 0.132, 1, 36, 0, half)
    k.tube(dayglass, 0, 1.64, -4.416, 0.272, 0.017, 1, 36, 0, half)
    k.ring(brass, 0, 1.64, -4.395, 0.277, 0.021)
    for (let i = 0; i < 8; i++)
      k.ball(brass, 0.306 * Math.cos(0.7854 * i), 1.64 + 0.306 * Math.sin(0.7854 * i), -4.413, 0.021)
    for (const s of sides) {
      k.ball(dark, 0.33 * s, 1.64, -4.39, 0.044)
      if (first)
        for (let j = 0; j < 6; j++)
          k.tube(
            number % 2 ? '33/1/2' : '26/1/3',
            s * (0.52 + j * 0.058),
            1.63,
            -4.315 + 0.037 * (j % 2),
            0.058,
            1.48,
          )
    }
    if (first) k.rod(brass, [-0.99, 2.4, -4.34], [0.99, 2.4, -4.34], 0.026)
  } else if (deck < 6 && !first) {
    k.box('1', 0, 1.63, -4.477, 1.18, 0.83, 0.092)
    k.box('12', 0, 1.63, -4.42, 1.05, 0.71, 0.033)
  }
  k.tube(brass, 0, 2.431, -2.15, 0.122, 0.207)
  k.ball(lit ? light : cream, 0, 2.29, -2.15, 0.143, 0.16, 0.143)
  k.ring(brass, 0, 2.327, -2.15, 0.153, 0.013, half)
  function bureau() {
    desk(k, 0, -4.03)
    block(0, -3.81, 1.85, 1.41)
    for (let i = 0; i < 4; i++) k.box(cream, 0.046 * i, 0.807 + i * 0.006, -3.95, 0.27, 0.006, 0.204, i * 0.22)
    k.ring(brass, -0.63, 1.115, -4.03, 0.18, 0.009, half)
    k.ring(brass, -0.63, 1.312, -4.03, 0.121, 0.008, half)
    k.tube(0x152923, 0.519, 0.91, -3.93, 0.064, 0.186)
    k.rod(brass, [0.504, 0.9, -3.93], [0.382, 1.29, -3.947], 0.007)
  }
  function cupboard(s: number, z: number) {
    const x = (W - 0.293) * s
    k.box(wood, x, 1.018, z, 0.544, 2, 0.888)
    k.box(first ? '2' : wood, x - s * 0.283, 1.048, z, 0.04, 1.79, 0.782)
    k.ball(brass, x - s * 0.344, 1.044, z + 0.278, 0.038)
    k.box(wood, x, 2.04, z, 0.593, 0.073, 0.924)
    block(x, z, 0.61, 0.94)
  }
  if (kind.startsWith('class') || ['officers', 'crew', 'hospital'].includes(kind)) {
    const s = roomSide(c)
    rand()
    const bunk = ['crew', 'class3', 'class2'].includes(kind)
    const pair = ['crew', 'class3'].includes(kind)
    for (const a of pair ? sides : [s]) {
      const x = a * (W - 0.53)
      bed(k, x, -2.28, bunk)
      block(x, -2.28, 0.979, 2.062)
      for (const y of bunk ? [0.4, 1.39] : [0.51]) {
        k.box(first ? '32' : kind === 'hospital' ? cream : fabric, x, y + 0.129, -1.88, 0.955, 0.047, 1.118)
        k.box(cream, x, y + 0.155, -2.4, 0.934, 0.033, 0.211)
        for (let i = 0; i < 9; i++) k.box(cream, x - 0.411 + i * 0.102, y + 0.151, -1.351, 0.009, 0.004, 0.063)
      }
    }
    if (first) {
      appointments(k, W, s, running, lit, number, feature.pullman)
      if (c.dir !== c.side || feature.skylight) {
        k.box('31', 0, 1.681, -4.392, 1.434, 0.932, 0.088)
        k.box(brass, 0, 1.681, -4.337, 1.303, 0.834, 0.026)
        k.box('5', 0, 1.681, -4.311, 1.254, 0.783, 0.028)
        for (const q of sides) k.box('31', q * 0.213, 1.681, -4.282, 0.044, 0.797, 0.041)
        for (const q of sides) k.ball(brass, 0.676 * q, 1.679, -4.321, 0.024)
      }
      block((W - 0.29) * s, -0.69, 0.59, 0.91)
      bureau()
      if (!feature.pair && !(feature.sofa && made)) luggage(k, -s * (W - 0.408), -2.72, 0.68, rand() > 0.5)
      for (let i = 0; i < 4; i++) {
        k.box(i % 2 ? '1' : fabric, 0.37, 0.825 + i * 0.046, -4.093, 0.29, 0.042, 0.231, 0.077 * i)
        k.box(cream, 0.37, 0.825 + i * 0.046, -4.088, 0.278, 0.032, 0.24, 0.077 * i)
      }
    } else {
      k.box(wood, 0, 0.45, -4.114, 1.31, 0.855, 0.654)
      k.box(cream, 0, 0.923, -4.114, 1.41, 0.091, 0.68)
      chinaBasin(k, 0.161, 0.974, -4.058)
      k.tube(cream, -0.328, 1.11, -4.129, 0.113, 0.341, 0.59)
      k.ring(cream, -0.445, 1.157, -4.121, 0.089, 0.019)
      block(0, -4.114, 1.44, 0.754)
    }
    if (!pair) {
      cupboard(-s, -1.433)
      if (kind === 'class2') {
        k.box('1', -s * (W - 0.621), 1.24, -1.433, 0.044, 1.31, 0.716)
        k.glass(-s * (W - 0.65), 1.24, -1.433, 0.665, 1.25, s * half)
      }
      const x = -s * (W - 0.381)
      if (feature.pair || (feature.sofa && made)) {
        k.box(wood, x, 0.312, -2.777, 0.677, 0.55, 1.77)
        k.box('32', x, 0.644, -2.777, 0.676, 0.162, 1.77)
        k.box('33', x, 0.74, -2.187, 0.691, 0.054, 0.591)
        k.box(cream, x, 0.739, -3.179, 0.658, 0.04, 0.212)
        for (const side of sides) {
          k.tube(brass, x + 0.315 * side, 0.575, -3.631, 0.022, 0.901)
          k.ball(brass, x + 0.315 * side, 1.053, -3.631, 0.041)
        }
        k.rod(brass, [x + 0.315, 0.956, -3.631], [x - 0.315, 0.956, -3.631], 0.019)
        cushionForBerth(k, x, 0.816, -3.379, 0.72)
        block(x, -2.777, 0.7, 1.806)
      } else {
        k.box(wood, x, 0.312, -2.77, 0.677, 0.55, 1.482)
        k.box(first ? '34/2/2' : fabric, x, 0.61, -2.77, 0.676, 0.123, 1.52)
        k.box(first ? '34/3/1' : fabric, x - 0.256 * s, 0.819, -2.77, 0.147, 0.49, 1.51)
        block(x, -2.77, 0.7, 1.526)
      }
    }
    if (kind === 'hospital') {
      k.box(cream, 0.04, 1.64, -4.31, 0.651, 0.65, 0.077)
      for (const axis of sides)
        k.box(red, 0.04, 1.64, -4.25, axis === 1 ? 0.481 : 0.123, axis === 1 ? 0.123 : 0.481, 0.034)
    }
  } else if (kind === 'office' || kind === 'suite' || kind === 'mess') {
    if (kind === 'office') bureau()
    else if (kind === 'suite') {
      table(k, 0, -3.02, 0.437, 2, 'suite')
      block(0, -3.02, 2, 1.74)
      palm(k, -W + 0.536, -3.986, 0.73)
      block(-W + 0.536, -3.986, 0.646, 0.649)
    } else {
      k.tube(wood, 0, 0.391, -3.28, 0.131, 0.764)
      k.tube(cream, 0, 0.788, -3.28, 0.64, 0.072, 1, 32)
      for (const s of sides) {
        chair(k, s * 0.942, -3.28, s * half, fabric, true)
        k.tube(cream, s * 0.36, 0.844, -3.28, 0.147, 0.034)
        k.tube(cream, s * 0.36, 0.915, -3.28, 0.076, 0.124)
        k.ring(cream, s * 0.449, 0.919, -3.28, 0.038, 0.01)
      }
      block(0, -3.28, 2.6, 1.36)
    }
    cupboard(-1, -1.28)
    if (kind === 'suite') {
      k.box(brass, -W + 0.621, 1.112, -1.28, 0.044, 1.563, 0.716)
      k.glass(-W + 0.65, 1.112, -1.28, 0.665, 1.508, half)
    }
    k.box('13', W - 0.2, 1.178, -1.55, 0.336, 2.31, 1.86)
    block(W - 0.2, -1.55, 0.4, 1.89)
  } else if (kind === 'wash') {
    k.box('11/3/5', 0, 0.022, -2.336, w - 0.113, 0.023, 4.39)
    for (const s of sides) {
      k.box('7/3/2', s * (W - 0.04), 1.12, -2.49, 0.071, 2.2, 3.99)
      k.rod(brass, [s * 1.07, 1, -4.24], [s * 1.07, 2.25, -4.24], 0.023)
      k.tube(brass, s * 1.07, 2.196, -4.19, 0.118, 0.114, 0.43)
    }
    k.box(cream, 0, 0.37, -3.576, 2.18, 0.687, 1.12)
    k.ball(0x62838b, 0, 0.712, -3.576, 1, 0.044, 0.471)
    const wash = new Craft()
    wash.box('36', 0, 0.911, 0, 0.938, 0.078, 0.566)
    wash.tube(cream, 0, 0.468, 0, 0.136, 0.862, 0.83)
    wash.tube(cream, 0, 0.056, 0, 0.184, 0.112, 0.78)
    basin(wash, running)
    k.merge(wash, W - 0.394, 0, -1.44, -half)
    k.box(brass, W - 0.118, 1.624, -1.44, 0.073, 0.849, 0.724)
    k.glass(W - 0.161, 1.624, -1.44, 0.659, 0.785, -half)
    block(0, -3.576, 2.2, 1.18)
    block(W - 0.394, -1.44, 0.865, 1.06)
  } else if (['electric', 'work', 'galley'].includes(kind)) {
    const cook = kind === 'galley'
    for (const s of sides) {
      const x = s * (W - 0.43)
      k.box(cook ? coal : dark, x, 0.48, -2.654, 0.791, 0.948, 2.95)
      k.box(cook ? dark : '24', x, 0.979, -2.654, 0.859, 0.081, 3.042)
      block(x, -2.654, 0.894, 3.11)
      for (let i = 0; i < 3; i++) {
        const z = -3.58 + i * 0.928
        if (cook) {
          k.tube(brass, x, 1.188, z, 0.247, 0.324)
          k.ring(cream, x, 1.356, z, 0.241, 0.014, half)
          k.ball(0x583323, x, 1.343, z, 0.21, 0.013, 0.21)
          k.box('24', x, 2.021, z, 0.858, 0.257, 0.937)
          k.tube(dark, x, 2.31, z, 0.141, 0.427)
        } else {
          k.tube('24', x, 1.51, z, 0.265, 1.031)
          k.tube(brass, x, 1.62, z, 0.283, 0.117)
          helm(k, x - s * 0.307, 1.62, z, 0.204, red)
          k.tube(brass, x, 2.25, z, 0.064, 0.51)
          k.box(brass, x - s * 0.41, 0.638, z, 0.036, 0.421, 0.557)
        }
      }
    }
  } else {
    for (const s of sides) {
      const x = s * (W - 0.352)
      block(x, -2.644, 0.681, 3.63)
      for (const z of [-4.33, -0.955]) k.box(wood, x, 0.986, z, 0.638, 1.949, 0.083)
      for (let j = 0; j < 4; j++) {
        const y = 0.18 + 0.488 * j
        k.box(wood, x, y, -2.645, 0.671, 0.061, 3.444)
        for (let i = 0; i < 6; i++) {
          const z = -4.053 + i * 0.559
          if (kind === 'pantry') {
            for (let a = 0; a < 3; a++) {
              k.tube(a === 1 ? 0x432623 : 0x273c2a, x, y + 0.17, z + (a - 1) * 0.165, 0.074, 0.267)
              k.tube(0x304430, x, y + 0.36, z + (a - 1) * 0.165, 0.032, 0.133)
              k.tube(cream, x, y + 0.187, z + (a - 1) * 0.165, 0.076, 0.11)
            }
          } else if (kind === 'linen')
            for (let l = 0; l < 4; l++)
              k.box(l === 0 ? fabric : cream, x, y + 0.081 + l * 0.089, z, 0.531, 0.086, 0.498, rand() * 0.092)
          else if (kind === 'coal') k.ball(coal, x, y + 0.24, z, 0.316, 0.232, 0.281)
          else {
            k.box(ice ? cream : '0', x, y + 0.23, z, 0.55, 0.39, 0.522)
            k.box(cream, x - s * 0.279, y + 0.23, z, 0.016, 0.1, 0.238)
            for (const a of sides) k.box(dark, x, y + 0.23, z + a * 0.194, 0.563, 0.405, 0.027)
          }
        }
      }
    }
  }
}
