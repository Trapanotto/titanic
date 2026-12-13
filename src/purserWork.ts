import * as T from 'three'
import { Craft, brass, group, half, pi, rng, sides, type Tick } from './craft.ts'
import { enamel } from './yard.ts'
import {
  bakelite,
  bronze,
  form,
  handles,
  ink,
  ivory,
  nickel,
  oak,
  pane,
  paper,
  rail,
  telegram,
  trim,
  walnut,
} from './wirelessWorkshop.ts'
import type { Floor } from './walk.ts'

const red = 0x8e2827,
  green = 0x365449,
  oxblood = 0x5a2721,
  gold = 0xccaa61

function stamp(k: Craft, x: number, y: number, z: number) {
  k.box(rail, x, y + 0.011, z, 0.096, 0.022, 0.057)
  k.tube(brass, x, y + 0.037, z, 0.021, 0.034)
  k.ball(bakelite, x, y + 0.073, z, 0.027, 0.031, 0.027)
}
function tickets(k: Craft, x: number, y: number, z: number, label: string) {
  const a = new Craft()
  a.box(walnut, 0, 0.021, 0, 0.219, 0.042, 0.146)
  a.box(brass, 0, 0.043, 0, 0.208, 0.005, 0.134)
  a.box(paper, 0, 0.065, 0, 0.173, 0.039, 0.094)
  a.box(enamel(label, true), 0, 0.086, 0, 0.171, 0.004, 0.092)
  k.merge(a, x, y, z, 0.117)
}
function bell(k: Craft, x: number, y: number, z: number) {
  k.tube(bakelite, x, y + 0.011, z, 0.076, 0.024, 1, 26)
  k.ball(brass, x, y + 0.034, z, 0.063, 0.047, 0.063)
  k.tube(bronze, x, y + 0.088, z, 0.008, 0.031)
  k.tube(nickel, x, y + 0.105, z, 0.017, 0.008)
  k.ring(rail, x, y + 0.03, z, 0.062, 0.004, half)
}

function fanlight(k: Craft, c: number, w: number, H: number) {
  const h = 2.039
  k.box(pane, c, 1.738, 0, w, 0.588, 0.013)
  k.box(walnut, c, 1.406, 0, w, 0.062, 0.075)
  k.box(oak, c, h, 0, w, 0.147, 0.161)
  k.box(rail, c, h + 0.094, 0, w, 0.051, 0.186)
  k.box(brass, c, h - 0.083, 0, w, 0.013, 0.156)
  k.box('5', c, (h + H) / 2, 0, w, H - h - 0.174, 0.032)
  for (const s of sides) {
    trim(k, c, (h + H) / 2, s * 0.041, w - 0.087, H - h - 0.223, oak, 0.061, 0.082)
    trim(k, c, (h + H) / 2, s * 0.092, w - 0.166, H - h - 0.314, brass, 0.009, 0.011)
  }
  for (let j = -4; j <= 4; j++) {
    const x = c + (j * (w - 0.111)) / 9
    k.tube(brass, x, 1.703, 0, 0.008, 0.534, 1, 10)
    for (const d of sides) k.tube(bronze, x, 1.719 + d * 0.204, 0, 0.014, 0.041)
  }
  k.box(brass, c, 1.526, 0, w, 0.012, 0.024)
  k.box(brass, c, 1.924, 0, w, 0.012, 0.024)
}
function cylinder(k: Craft) {
  k.tube(brass, 0, 0, 0, 0.036, 0.194, 1, 16)
  for (const s of sides) {
    k.tube(oxblood, 0, 0.091 * s, 0, 0.042, 0.028)
    k.tube(nickel, 0, 0.072 * s, 0, 0.038, 0.009)
  }
  k.box(enamel('MGY'), 0, 0, 0.035, 0.056, 0.021, 0.004)
}
function tubeStation(k: Craft, root: T.Group, ticks: Tick[], x: number, z: number, H: number) {
  const low = 1.246
  k.box(walnut, x, 1.772, z - 0.108, 0.394, 1.329, 0.117)
  k.tube(bronze, x, (H + 1.455) / 2, z, 0.061, H - 1.455, 1, 24)
  for (const h of [1.505, 1.762, 2.216, H - 0.116]) k.tube(brass, x, h, z, 0.081, 0.039)
  k.tube(nickel, x, 1.147, z, 0.061, 0.054)
  for (const s of sides) k.tube(brass, x + 0.053 * s, 1.305, z - 0.042, 0.009, 0.346)
  k.tube(pane, x, 1.306, z, 0.057, 0.341, 1, 24)
  k.box(enamel('MARCONI'), x, 1.875, z + 0.081, 0.311, 0.078, 0.008)
  k.tube(bakelite, x + 0.124, 1.409, z - 0.014, 0.039, 0.074, 1, 18, 0, half)
  k.tube(red, x + 0.124, 1.409, z + 0.03, 0.027, 0.022, 1, 16, 0, half)
  const capsule = group(root, x, low, z),
    carrier = new Craft()
  cylinder(carrier)
  carrier.bake(capsule)
  capsule.name = 'PneumaticPost'
  let time = 4
  root.userData.dispatch = () => {
    time = 0
  }
  ticks.push((_, dt) => {
    if (time >= 4) return
    time += dt
    // Sent capsule vanishes up the riser. At rest a fresh carrier sits
    // in the transparent receiving section beside the dispatch button.
    capsule.position.y = low + Math.min(0.862, 1.374 * time * time)
    capsule.visible = time < 1.087 || time >= 3.6
    if (time >= 3.6) capsule.position.y = low
  })
}
export function enquiry(k: Craft, f: Floor, root: T.Group, ticks: Tick[], W: number, H: number) {
  const right = 1.674,
    left = -W + 0.118,
    z = 0.282,
    w = right - left,
    c = (left + right) / 2
  const a = new Craft()
  a.box(oak, c, 0.542, 0, w, 1.084, 0.681)
  a.box(walnut, c, 0.094, 0, w, 0.188, 0.7)
  a.box(rail, c, 1.049, 0, w + 0.117, 0.095, 0.827)
  a.box('36/3/1', c, 1.105, 0, w + 0.133, 0.037, 0.839)
  for (const s of sides) {
    a.box(brass, c, 1.067, s * 0.417, w + 0.13, 0.014, 0.017)
    a.box(rail, c, 0.197, s * 0.358, w, 0.051, 0.061)
  }
  const pitch = w / 4
  for (let i = 0; i < 4; i++) {
    const x = left + (i + 0.5) * pitch
    a.box('2', x, 0.606, 0.357, pitch - 0.109, 0.707, 0.026)
    trim(a, x, 0.606, 0.382, pitch - 0.081, 0.714, oak, 0.046, 0.063)
    trim(a, x, 0.606, 0.399, pitch - 0.165, 0.635, gold, 0.011, 0.046)
    for (const s of sides) {
      a.tube(brass, x + s * 0.419, 0.577, 0.419, 0.017, 0.651, 1, 12)
      for (const h of [0.298, 0.856]) a.tube(bronze, x + s * 0.419, h, 0.419, 0.029, 0.054)
    }
    a.box(walnut, x, 0.595, -0.367, pitch - 0.049, 0.734, 0.051)
    for (const s of sides) {
      trim(a, x + s * 0.247, 0.594, -0.417, 0.466, 0.643, oak, 0.036, 0.043)
      a.ball(brass, x + 0.078 * s, 0.726, -0.432, 0.019)
    }
    fanlight(a, x, pitch, H)
  }
  for (let i = 0; i <= 4; i++) {
    const x = left + pitch * i
    a.box(walnut, x, (H + 1.112) / 2, 0, 0.139, H - 1.112, 0.163)
    for (const d of sides) {
      a.box(oak, x, 1.548, d * 0.082, 0.081, 0.831, 0.049)
      a.box(brass, x, 1.57, d * 0.113, 0.012, 0.774, 0.009)
    }
    for (const [h, t] of [
      [1.143, 0.12],
      [1.236, 0.037],
      [1.965, 0.041],
      [2.159, 0.034],
      [H - 0.162, 0.125],
    ]) {
      a.box(oak, x, h, 0, 0.177, t, 0.199)
      a.box(brass, x, h + t / 2, 0, 0.179, 0.008, 0.204)
    }
  }
  a.box(enamel('ENQUIRY OFFICE'), c + pitch / 2, 2.046, 0.116, 0.962, 0.152, 0.027)
  for (const s of sides)
    a.box(enamel(s === -1 ? 'TELEGRAMS' : 'TICKETS'), c + s * 1.689, 2.046, 0.112, 0.736, 0.136, 0.019)
  telegram(a, -1.499, 1.124, 0.236, 0.063, 5)
  stamp(a, -1.734, 1.124, 0.208)
  ink(a, -0.472, 1.124, 0.254)
  telegram(a, -0.212, 1.124, 0.239, -0.051)
  tickets(a, 0.564, 1.124, 0.203, 'BATHS')
  tickets(a, 0.854, 1.124, 0.216, 'CHAIRS')
  bell(a, 1.296, 1.124, 0.253)
  k.merge(a, 0, 0, z)
  tubeStation(k, root, ticks, -1.072, z + 0.206, H)
  f.add(c, z, w + 0.134, 0.849)
  k.shade(c, z, 1.48 * w, 1.588)
  // Transomed staff opening around the end of the counter.
  k.box(oak, right + 0.093, 1.029, z, 0.136, 2.058, 0.133)
  k.box(oak, (W + right) / 2, 2.111, z, W - right, 0.149, 0.161)
  k.box('5', (W + right) / 2, (H + 2.161) / 2, z, W - right, H - 2.161, 0.048)
  k.box(enamel('PRIVATE'), (W + right) / 2, 2.102, z + 0.105, 0.679, 0.117, 0.031)
}
function ledger(k: Craft, x: number, y: number, z: number, yaw = 0) {
  const a = new Craft()
  a.box(oxblood, 0, 0.011, 0, 0.562, 0.022, 0.389)
  for (const s of sides) {
    a.box(paper, s * 0.137, 0.036, 0, 0.258, 0.035, 0.374)
    a.box(
      form('R.M.S. TITANIC', 'DISBURSEMENTS     ·     APRIL 1912', true),
      s * 0.138,
      0.054,
      0,
      0.258,
      0.371,
      0.002,
      -0,
      -half,
    )
  }
  a.box(red, 0.011, 0.059, 0.078, 0.016, 0.003, 0.286, 0.013)
  k.merge(a, x, y, z, yaw)
}
function typewriter(k: Craft, x: number, y: number, z: number) {
  const a = new Craft()
  a.box(bakelite, 0, 0.022, 0, 0.446, 0.044, 0.326)
  a.box(bakelite, 0, 0.081, -0.073, 0.396, 0.079, 0.15)
  a.box(bakelite, 0, 0.124, -0.123, 0.424, 0.069, 0.064)
  a.box(paper, 0, 0.233, -0.142, 0.245, 0.191, 0.004, 0, -0.211)
  a.box(enamel('WHITE STAR LINE', true), 0, 0.289, -0.151, 0.193, 0.034, 0.004, 0, -0.211)
  a.tube(bakelite, 0, 0.171, -0.115, 0.041, 0.405, 1, 28, 0, 0, half)
  a.rod(nickel, [-0.231, 0.196, -0.071], [0.231, 0.196, -0.071], 0.005)
  a.box(enamel('UNDERWOOD'), 0, 0.124, -0.038, 0.177, 0.037, 0.013)
  for (const s of sides) {
    a.tube(nickel, s * 0.211, 0.171, -0.116, 0.009, 0.081, 1, 10, 0, 0, half)
    a.tube(bakelite, s * 0.25, 0.171, -0.116, 0.031, 0.027, 1, 12, 0, 0, half)
    a.box(bakelite, s * 0.19, 0.079, 0.018, 0.027, 0.079, 0.252)
  }
  for (let i = 0; i < 4; i++) {
    const z = 0.109 - i * 0.032
    for (let j = -5; j <= 5; j++) {
      const x = j * 0.029 + i * 0.004
      a.tube(nickel, x, 0.067 + 0.015 * i, z, 0.0049, 0.059)
      a.tube(brass, x, 0.095 + 0.015 * i, z, 0.013, 0.007, 1, 10)
      a.tube(ivory, x, 0.099 + 0.015 * i, z, 0.01, 0.004, 1, 10)
    }
  }
  a.box(bakelite, 0, 0.082, 0.149, 0.181, 0.013, 0.028)
  k.merge(a, x, y, z, -0.047)
}
export function cabinet(k: Craft, x: number, z: number, w: number, labels: boolean) {
  const a = new Craft(),
    rand = rng(4181912)
  a.box(rail, 0, 1.095, 0.072, w, 2.167, 0.129)
  a.box(oak, 0, 0.413, 0.197, w, 0.811, 0.404)
  const entries = Math.round(w / 0.468)
  for (let i = 0; i < entries; i++) {
    const u = w * ((i + 0.5) / entries - 0.5)
    for (let j = 0; j < 3; j++) {
      const h = 0.184 + j * 0.233
      a.box(walnut, u, h, 0.409, w / entries - 0.017, 0.218, 0.034)
      handles(a, u, h - 0.021, 0.431)
      a.box(brass, u, h + 0.059, 0.433, 0.123, 0.042, 0.011)
      a.box(paper, u, h + 0.059, 0.441, 0.093, 0.029, 0.003)
    }
  }
  a.box(walnut, 0, 0.854, 0.229, w + 0.037, 0.093, 0.521)
  const count = Math.round(w / (labels ? 0.232 : 0.39)),
    rows = labels ? 6 : 3,
    step = 1.243 / rows
  for (let j = 0; j <= rows; j++) {
    const h = 0.916 + step * j
    a.box(walnut, 0, h, 0.238, w, 0.021, 0.282)
    if (j === rows) break
    for (let i = 0; i < count; i++) {
      const u = w * ((i + 0.5) / count - 0.5)
      a.box(oak, u + w / count / 2, h + step * 0.5, 0.238, 0.018, step, 0.281)
      if (labels) {
        const size = rand() * 0.101 + 0.014
        a.box(0xebdbb8, u, h + 0.011 + size / 2, 0.264, 0.148, size, 0.166)
        a.box(paper, u, h + 0.011 + size, 0.269, 0.149, 0.009, 0.169, rand() * 0.249)
        a.box(brass, u, h + 0.031, 0.391, 0.089, 0.042, 0.011)
        a.box(ivory, u, h + 0.031, 0.399, 0.064, 0.025, 0.004)
      } else {
        for (let n = -2; n <= 2; n++) {
          const b = u + n * 0.063,
            height = 0.284 + rand() * 0.088
          a.box(
            [green, rail, oxblood, 0x2f3a40][Math.floor(4 * rand())],
            b,
            h + 0.011 + height / 2,
            0.26,
            0.058,
            height,
            0.201,
          )
          for (const d of [0.047, 0.086, 0.21]) a.box(gold, b, h + d, 0.363, 0.059, 0.009, 0.003)
        }
      }
    }
  }
  for (const s of sides) a.box(oak, (s * w) / 2, 1.081, 0.233, 0.057, 2.157, 0.411)
  a.box(oak, 0, 2.196, 0.223, w + 0.113, 0.087, 0.474)
  a.box(walnut, 0, 2.256, 0.236, w + 0.174, 0.061, 0.526)
  k.merge(a, x, 0, z)
}
export function safe(k: Craft, x: number, z: number) {
  const a = new Craft()
  a.box('24', 0, 0.821, 0.393, 0.928, 1.61, 0.71)
  for (const h of [0.097, 1.617]) {
    a.box(bakelite, 0, h, 0.386, 1.021, 0.114, 0.801)
    a.box(brass, 0, h + 0.06, 0.386, 1.009, 0.012, 0.789)
  }
  trim(a, 0, 0.85, 0.771, 0.823, 1.334, bakelite, 0.046, 0.049)
  trim(a, 0, 0.85, 0.787, 0.751, 1.251, gold, 0.01, 0.018)
  a.box(enamel('CHUBB'), 0, 1.329, 0.811, 0.422, 0.087, 0.018)
  for (const h of [0.346, 1.249]) {
    a.tube(iron, -0.434, h, 0.794, 0.037, 0.197)
    a.tube(brass, -0.434, h - 0.096, 0.794, 0.041, 0.016)
  }
  a.tube(brass, 0.186, 1.026, 0.801, 0.084, 0.042, 1, 24, 0, half)
  a.tube(bakelite, 0.186, 1.026, 0.834, 0.054, 0.074, 1, 16, 0, half)
  a.tube(nickel, 0, 0.774, 0.864, 0.053, 0.159, 1, 16, 0, half)
  a.ring(brass, 0, 0.774, 0.944, 0.173, 0.011)
  for (let i = 0; i < 6; i++) {
    const t = (i * pi) / 3
    a.rod(nickel, [0, 0.774, 0.944], [0.174 * Math.sin(t), 0.774 + 0.174 * Math.cos(t), 0.944], 0.009)
  }
  k.merge(a, x, 0, z)
}
const iron = 0x383736
export function desk(k: Craft, x: number, z: number) {
  const a = new Craft()
  a.box(walnut, 0, 0.775, 0, 1.871, 0.078, 0.854)
  a.box(green, 0, 0.816, 0, 1.714, 0.007, 0.727)
  for (const s of sides) {
    a.box(oak, s * 0.68, 0.367, 0, 0.452, 0.731, 0.684)
    for (let j = 0; j < 4; j++) {
      const h = 0.153 + j * 0.156
      a.box(walnut, s * 0.68, h, 0.361, 0.427, 0.144, 0.046)
      handles(a, s * 0.682, h, 0.387, 0.159)
    }
  }
  a.box(oak, 0, 0.668, 0.164, 0.917, 0.116, 0.317)
  handles(a, 0, 0.661, 0.334, 0.211)
  ledger(a, 0.128, 0.821, 0.066, 0.072)
  typewriter(a, -0.525, 0.822, -0.109)
  ink(a, 0.579, 0.821, -0.186)
  telegram(a, 0.661, 0.821, 0.121, -0.158, 6)
  stamp(a, 0.762, 0.821, -0.093)
  a.shade(0, 0, 2.669, 1.532)
  k.merge(a, x, 0, z)
}
