import * as T from 'three'
import { Craft, brass, cream, half, pi, sides, type Finish } from './craft.ts'
import { cabinKit, turn } from './cabinKit.ts'
import { hangingTowel } from './cabinLinen.ts'
import { chinaBasin } from './basin.ts'

const walnut = '1',
  teak = '20',
  ivory = 0xf7f0dc,
  leather = 0x663927,
  nickel = 0xc3b8a5
const post = turn(
  [
    [0.015, 0],
    [0.02, 0.012],
    [0.016, 0.023],
    [0.012, 0.044],
    [0.009, 0.089],
    [0.015, 0.105],
    [0.017, 0.12],
    [0.012, 0.135],
    [0.009, 0.158],
    [0.015, 0.184],
    [0.023, 0.201],
    [0.019, 0.217],
    [0.01, 0.24],
  ],
  10,
)

export const galvanised = 0x9aa0a0
function rails(k: Craft, bunk: boolean, metal: Finish = brass) {
  for (const q of sides) {
    const x = q * 0.461
    for (const t of sides) {
      const z = t * 0.971
      for (const h of bunk
        ? [0.053, 0.315, 0.721, 1.303, 1.723, 1.791]
        : [0.057, 0.403, 0.581, 0.844, 1.021]) {
        k.tube(metal, x, h, z, 0.036, 0.035, 1, 12)
        k.tube(metal === brass ? 0x6f4826 : 0x6d7272, x, h - 0.019, z, 0.033, 0.006, 1, 12)
      }
    }
  }
  // No duplicate grille at the first-class head, which already has its own
  // high headboard. The spindle rail below lies inside the bedposts.
  for (const y of bunk ? [0.4, 1.39] : [0.51]) {
    const z = 0.971
    k.rod(metal, [-0.452, y + 0.099, z], [0.452, y + 0.099, z], 0.014)
    for (let i = -5; i <= 5; i++) k.put(post, metal, [i * 0.076, y + 0.098, z])
    for (const q of sides) {
      k.box(metal !== brass ? metal : bunk ? 0x51483c : 0x5f3022, q * 0.466, y - 0.027, 0, 0.039, 0.19, 1.88)
      for (const t of sides) k.box(metal, q * 0.487, y - 0.027, t * 0.879, 0.006, 0.156, 0.043)
      for (const t of sides) k.box(metal, q * 0.484, y - 0.027 + t * 0.074, 0, 0.004, 0.005, 1.83)
    }
  }
}

// Third-class side panels and pull handles follow the four-berth plate
// in the White Star Line brochure preserved by the Library of Congress.
function timberBerth(k: Craft) {
  for (const h of [0.4, 1.39]) {
    for (const q of sides) {
      const z = q * 0.987
      k.box(walnut, 0, h + 0.034, z, 0.979, 0.427, 0.042)
      k.box(teak, 0, h + 0.251, z, 0.987, 0.021, 0.054)
      k.box(walnut, 0, h - 0.173, z, 0.982, 0.03, 0.052)
      for (const s of sides) {
        k.box(0x341d13, 0.427 * s, h + 0.03, z + 0.023 * q, 0.034, 0.38, 0.01)
        for (const y of [-0.11, 0.17])
          k.tube(brass, 0.427 * s, h + y, z + 0.029 * q, 0.007, 0.005, 1, 8, 0, half)
      }
      const x = q * 0.469
      k.box(walnut, x, h + 0.028, 0, 0.039, 0.414, 1.939)
      k.box(teak, x, h + 0.235, 0, 0.048, 0.018, 1.949)
      for (const t of sides) {
        const u = t * 0.642
        for (const a of sides) {
          const z = u + a * 0.078
          k.tube(nickel, x + q * 0.02, h + 0.032, z, 0.024, 0.01, 1, 10, 0, 0, half)
          k.rod(nickel, [x, h + 0.032, z], [x + q * 0.039, h + 0.038, z], 0.009)
        }
        k.rod(nickel, [x + q * 0.039, h + 0.038, u - 0.078], [x + q * 0.039, h + 0.038, u + 0.078], 0.009)
      }
    }
  }
  for (const q of sides) {
    k.box(0xf0ebdf, 0, 0.919, q * 0.992, 0.947, 0.581, 0.027)
    for (const t of sides) {
      k.box(teak, q * 0.461, 0.872, t * 0.981, 0.046, 1.687, 0.054)
      k.box(walnut, q * 0.428, 0.127, t * 0.653, 0.087, 0.202, 0.115)
    }
  }
}

export function bedJoinery(k: Craft, x: number, z: number, kind: string) {
  const style =
    kind === 'class3' ? 'boxed' : kind === 'crew' ? 'steel' : kind === 'class2' ? 'bunk' : 'single'
  k.merge(
    cabinKit('frame-' + style, (a) => {
      if (style === 'boxed') timberBerth(a)
      else rails(a, style !== 'single', style === 'steel' ? galvanised : brass)
    }),
    x,
    0,
    z,
  )
}

const pad = new T.SphereGeometry(1, 16, 10)
{
  const a = pad.attributes.position
  function rounded(x: number) {
    return Math.abs(x) < 1e-5 ? 0 : Math.sign(x) * Math.pow(Math.abs(x), 0.39)
  }
  for (let i = 0; i < a.count; i++) a.setXYZ(i, rounded(a.getX(i)), rounded(a.getY(i)), rounded(a.getZ(i)))
  pad.computeVertexNormals()
}
function bag(k: Craft, navy: boolean) {
  const colour = navy ? 0x293944 : leather
  k.put(pad, colour, [0, 0.117, 0], [0.238, 0.12, 0.121])
  for (const q of sides) {
    k.rod(0x41251b, [-0.179, 0.226, q * 0.018], [0.179, 0.226, q * 0.018], 0.012)
    k.rod(brass, [-0.16, 0.232, q * 0.011], [0.16, 0.232, q * 0.011], 0.005)
    for (const s of sides) {
      k.box(0x472818, q * 0.148, 0.113, s * 0.115, 0.029, 0.173, 0.012)
      k.box(brass, q * 0.148, 0.147, s * 0.123, 0.032, 0.031, 0.008)
      k.box(colour, q * 0.148, 0.147, s * 0.128, 0.021, 0.018, 0.004)
      k.rod(0x472818, [q * 0.147, 0.193, s * 0.116], [q * 0.147, 0.234, s * 0.012], 0.012)
    }
    k.rod(0x45261a, [q * 0.071, 0.229, 0], [q * 0.052, 0.288, 0], 0.009)
  }
  k.rod(0x45261a, [-0.052, 0.288, 0], [0.052, 0.288, 0], 0.011)
  k.box(brass, 0, 0.125, 0.122, 0.078, 0.029, 0.003)
  k.box(cream, 0, 0.125, 0.124, 0.064, 0.021, 0.003)
}
function hat(k: Craft, navy: boolean) {
  const top = navy ? 0x343941 : 0xc7a675
  k.tube(top, 0, 0.008, 0, 0.173, 0.012, 1, 32, 0, 0, 0, 0.899)
  k.tube(top, 0, 0.07, 0, 0.108, 0.119, 0.948, 32, 0, 0, 0, 0.888)
  k.tube(navy ? 0x171e2b : 0x532e2c, 0, 0.044, 0, 0.11, 0.047, 0.98, 32, 0, 0, 0, 0.891)
  k.box(0x462428, 0.026, 0.044, 0.094, 0.072, 0.042, 0.012, -0.27)
  k.box(0x2b1e20, 0.026, 0.044, 0.103, 0.024, 0.044, 0.014, -0.27)
  for (const y of [0.116, 0.123]) k.tube(top, 0, y, 0, 0.104, 0.003, 1, 32, 0, 0, 0, 0.888)
}
export function travelPiece(k: Craft, x: number, y: number, z: number, n: number) {
  const navy = n % 2 === 0
  k.merge(
    cabinKit('case-' + (n % 4), (a) => (n % 4 < 2 ? bag(a, navy) : hat(a, navy))),
    x,
    y,
    z,
    ((n % 7) - 3) * 0.109,
  )
}

function panel(k: Craft, porthole: boolean) {
  // The cistern and hinged basin sit against the after wall. Where there
  // is a sidelight, step the mirror aside and keep the aperture clear.
  const X = porthole ? -0.774 : 0
  k.box(walnut, X, 1.673, 0.043, 0.424, 0.526, 0.056)
  k.glass(X, 1.673, 0.078, 0.354, 0.454)
  for (const q of sides) {
    k.box(0x8c6442, X + q * 0.186, 1.673, 0.073, 0.013, 0.466, 0.018)
    k.box(0x8c6442, X, 1.673 + q * 0.233, 0.073, 0.381, 0.013, 0.018)
  }
  const x = 0.968
  k.rod(nickel, [x, 1.911, 0.018], [x, 1.945, 0.148], 0.012)
  k.put(pad, nickel, [x, 1.945, 0.148], [0.018, 0.018, 0.018])
  k.rod(leather, [x, 1.874, 0.132], [x, 1.944, 0.113], 0.012)
  k.put(coat, 0x524539, [x, 0.755, 0.102])
  k.put(pad, 0x362f27, [x, 1.851, 0.108], [0.093, 0.059, 0.063])
  for (let j = 0; j < 5; j++)
    k.put(pad, 0x2d2821, [x - 0.019, 1.638 - j * 0.119, 0.195], [0.012, 0.012, 0.011])
  for (const q of sides) {
    k.rod(0x524539, [x + 0.134 * q, 1.688, 0.093], [x + 0.194 * q, 1.167, 0.135], 0.056, 12)
    k.tube(0x3c3227, x + 0.194 * q, 1.164, 0.135, 0.057, 0.06, 1, 12, 0, 0, 0.112 * q)
    k.rod(0x674f38, [x + 0.058 * q, 1.859, 0.136], [x + 0.091 * q, 1.712, 0.163], 0.034, 8)
    k.rod(0x674f38, [x + 0.091 * q, 1.712, 0.163], [x, 1.594, 0.187], 0.031, 8)
  }
  k.box(walnut, 0, 0.806, 0.041, 0.629, porthole ? 0.877 : 1.088, 0.055)
  k.put(pad, ivory, [0, porthole ? 1.087 : 1.16, 0.144], [0.269, porthole ? 0.121 : 0.168, 0.102])
  for (const h of [0.999, porthole ? 1.178 : 1.281]) k.box(cream, 0, h, 0.159, 0.554, 0.026, 0.19)
  k.rod(brass, [0, 0.995, 0.159], [0, 0.865, 0.169], 0.016)
  k.rod(brass, [0, 0.862, 0.169], [0, 0.862, 0.279], 0.012)
  k.rod(brass, [0, 0.862, 0.279], [0, 0.833, 0.281], 0.013)
  k.rod(brass, [-0.054, 0.911, 0.186], [0.054, 0.911, 0.186], 0.009)
  for (const q of sides) k.tube(cream, q * 0.051, 0.911, 0.186, 0.014, 0.025)
  k.tube(cream, 0, 0.574, 0.219, 0.051, 0.263, 3.41, 24, 0, 0, 0, 0.77)
  k.tube(nickel, 0, 0.438, 0.219, 0.051, 0.037, 1, 16)
  k.box(cream, 0, 0.702, 0.166, 0.584, 0.029, 0.276)
  chinaBasin(k, 0, 0.716, 0.238)
  k.tube(nickel, 0, 0.733, 0.238, 0.026, 0.005)
  k.box(cream, 0, 0.124, 0.096, 0.643, 0.181, 0.185)
  for (let j = -7; j <= 7; j++) k.box(0x504c3e, j * 0.039, 0.124, 0.189, 0.016, 0.101, 0.012)
  for (const q of sides) {
    const x = 0.508 * q
    k.rod(nickel, [x - 0.138, 1.092, 0.136], [x + 0.138, 1.092, 0.136], 0.011)
    for (const s of sides) k.rod(nickel, [x + 0.134 * s, 1.092, 0.016], [x + 0.134 * s, 1.092, 0.138], 0.013)
    hangingTowel(k, x, 1.101, 0.105)
    k.rod(nickel, [x, 1.972, 0.021], [x, 1.996, 0.166], 0.011)
    k.put(pad, nickel, [x, 1.996, 0.166], [0.018, 0.018, 0.018])
  }
}
const coat = turn(
  [
    [0.23, 0],
    [0.219, 0.241],
    [0.198, 0.389],
    [0.158, 0.573],
    [0.152, 0.751],
    [0.177, 0.912],
    [0.163, 0.993],
    [0.117, 1.059],
    [0.052, 1.116],
    [0, 1.128],
  ],
  40,
)
{
  const p = coat.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j)
    const a = Math.atan2(z, x),
      folds = 0.022 * Math.sin(11 * a + 0.64 * y) + 0.009 * Math.cos(7 * a + 0.17 * y)
    p.setXYZ(j, x + folds * 0.073, y + folds * Math.exp(-7 * y), 0.521 * z + folds * (1.12 - y))
  }
  coat.computeVertexNormals()
}

export function wallLinen(k: Craft) {
  k.merge(
    cabinKit('hand-rail', (a) => {
      for (const q of sides) {
        const x = q * 0.96
        a.rod(nickel, [x - 0.142, 1.078, 0.145], [x + 0.142, 1.078, 0.145], 0.009)
        for (const s of sides) {
          const u = x + s * 0.142
          a.rod(nickel, [u, 1.078, 0.023], [u, 1.078, 0.148], 0.013)
          a.tube(brass, u, 1.078, 0.028, 0.024, 0.025, 1, 12, 0, half)
        }
        hangingTowel(a, x, 1.089, 0.103)
      }
    }),
    0,
    0,
    -4.461,
  )
}
export function washPanel(k: Craft, porthole: boolean) {
  k.merge(
    cabinKit('wall-basin-' + porthole, (a) => panel(a, porthole)),
    0,
    0,
    -4.462,
  )
}

const pitcher = turn(
  [
    [0, 0],
    [0.071, 0],
    [0.078, 0.009],
    [0.071, 0.022],
    [0.099, 0.057],
    [0.105, 0.096],
    [0.093, 0.162],
    [0.055, 0.216],
    [0.053, 0.248],
    [0.071, 0.294],
    [0.078, 0.305],
    [0.071, 0.309],
    [0.065, 0.305],
    [0.051, 0.257],
    [0.047, 0.223],
    [0.069, 0.158],
    [0, 0.126],
  ],
  28,
)
export function washJug(k: Craft) {
  k.merge(
    cabinKit('water-jug', (a) => {
      a.put(pitcher, ivory, [0, 0, 0])
      a.ring(cream, -0.097, 0.177, 0, 0.067, 0.012)
      for (const [y, r] of [
        [0.015, 0.076],
        [0.187, 0.077],
        [0.289, 0.07],
      ])
        a.ring(0x2f516b, 0, y, 0, r, 0.003, half)
      for (let i = 0; i < 16; i++) {
        const angle = (i * pi) / 8
        a.put(pad, 0x2f516b, [0.093 * Math.cos(angle), 0.157, 0.093 * Math.sin(angle)], [0.006, 0.011, 0.006])
      }
      a.tube(0xeadeca, 0, 0.006, 0, 0.08, 0.012)
    }),
    -0.322,
    0.969,
    -4.129,
  )
}
