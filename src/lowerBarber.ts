import type { Room } from './manifest.ts'
import { Craft, brass, cream, half, sides } from './craft.ts'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { basin } from './basin.ts'
import { border } from './joinery.ts'
import { metal, zinc, painted } from './storeFittings.ts'
import { enamel } from './yard.ts'
const cushion = new RoundedBoxGeometry(1, 1, 1, 2, 0.113)
const nut = 0x482719,
  ivory = 0xfbf4df
// Small original lithograph motifs in three period print palettes.
function card(i: number) {
  return painted('barber-card-' + i, 384, 272, (g) => {
    const mono = i === 1
    g.fillStyle = ['#b1cdd2', '#ccbca1', '#e9b893'][i]
    g.fillRect(0, 0, 384, 272)
    g.fillStyle = ['#547991', '#81745f', '#626678'][i]
    g.fillRect(0, 177, 384, 95)
    g.fillStyle = '#fff6d5'
    g.beginPath()
    g.arc(i === 2 ? 309 : 63, 96, 27, 0, Math.PI * 2)
    g.fill()
    for (let j = 0; j < 28; j++) {
      g.fillStyle = j % 2 ? '#ffffff75' : '#39291742'
      g.fillRect((j * 137) % 382, 184 + ((j * 43) % 84), 59, 3)
    }
    const ink = mono ? '#493623' : '#242933'
    g.fillStyle = ink
    g.beginPath()
    g.moveTo(23, 143)
    g.lineTo(354, 139)
    g.lineTo(323, 197)
    g.lineTo(61, 197)
    g.fill()
    g.fillStyle = mono ? '#e7d7b9' : '#fff2dc'
    g.fillRect(83, 108, 195, 35)
    g.fillRect(59, 129, 254, 14)
    for (let n = 0; n < 4; n++) {
      const x = 99 + n * 48
      g.fillStyle = mono ? '#8e724a' : '#cd8335'
      g.fillRect(x, 69, 19, 39)
      g.fillStyle = ink
      g.fillRect(x, 62, 19, 14)
    }
    for (const x of [69, 296]) {
      g.fillRect(x, 46, 3, 88)
      g.fillRect(x - 12, 83, 27, 3)
    }
    for (let x = 88; x < 278; x += 8) g.fillRect(x, 116, 5, 7)
    for (let x = 57; x < 338; x += 7) g.fillRect(x, 151, 3, 3)
    g.fillStyle = '#f2e7ce'
    g.fillRect(0, 0, 384, 39)
    g.fillStyle = ink
    g.textAlign = 'center'
    g.font = 'bold 22px Georgia'
    g.fillText(['WHITE STAR LINE', 'R.M.S. TITANIC', 'R.M.S. OLYMPIC'][i], 192, 28)
  })
}
export function barber(c: Room, k: Craft, block: (x: number, z: number, w: number, d: number) => void) {
  const w = c.w / 2 - 0.095,
    first = c.deck === 3,
    leather = first ? 0x722d22 : 0x275547
  const a = new Craft()
  a.box('0', 0, 0.435, 0.213, 3.396, 0.82, 0.426)
  a.box(ivory, 0, 0.865, 0.239, 3.459, 0.063, 0.478)
  a.box(nut, 0, 2.262, 0.086, 3.396, 0.086, 0.168)
  for (const i of [-1, 0, 1]) {
    a.box('0', 1.64 * i, 1.569, 0.053, 0.091, 1.334, 0.106)
    for (const y of [1.21, 2.123]) a.box(brass, 1.64 * i, y, 0.055, 0.128, 0.036, 0.111)
  }
  for (const s of sides) {
    const x = 0.82 * s
    a.glass(x, 1.689, 0.067, 1.073, 0.961)
    border(a, x, 1.689, 0.074, 1.13, 1.013, nut, 0.046)
    border(a, x, 1.689, 0.081, 1.076, 0.962, brass, 0.009)
    const b = new Craft()
    basin(b, false)
    a.merge(b, x, 0.022, 0.21, 0, 0.92)
    for (const h of sides) {
      a.box('0', x + h * 0.39, 0.447, 0.44, 0.755, 0.7, 0.03)
      border(a, x + h * 0.39, 0.458, 0.462, 0.682, 0.634, nut, 0.021)
      a.ball(brass, x + h * 0.069, 0.63, 0.491, 0.021, 0.021, 0.023)
    }
    for (let j = 0; j < 4; j++) {
      const t = x - 0.713 + 0.091 * j,
        y = 0.897,
        r = 0.034,
        m = [0x295454, 0x7d3923, 0x1d3548, 0x40633e][j]
      a.tube(m, t, y + 0.068, 0.253, r, 0.136)
      a.tube(m, t, y + 0.15, 0.253, 0.016, 0.032, 2)
      a.tube(brass, t, y + 0.18, 0.253, 0.017, 0.032)
      a.tube(cream, t, y + 0.063, 0.253, 0.035, 0.056)
      a.tube(nut, t, y + 0.063, 0.253, 0.036, 0.012)
      a.put(cushion, j === 3 ? ivory : cream, [x + 0.566, 0.919 + 0.042 * j, 0.259], [0.338, 0.046, 0.221])
    }
    a.ball('0', x + 0.448, 0.935, 0.422, 0.024, 0.042, 0.024)
    a.tube(zinc, x + 0.448, 0.977, 0.422, 0.02, 0.021)
    a.tube(0xb58c62, x + 0.448, 1.012, 0.422, 0.033, 0.052, 0.6)
    const chair = new Craft()
    chair.tube(metal, 0, 0.079, 0, 0.192, 0.104, 1.38)
    chair.tube(zinc, 0, 0.288, 0, 0.074, 0.356)
    for (const y of [0.142, 0.382, 0.432]) chair.tube(brass, 0, y, 0, 0.097, 0.031)
    chair.box('0', 0, 0.46, 0, 0.567, 0.067, 0.512)
    chair.put(cushion, leather, [0, 0.548, 0], [0.565, 0.121, 0.515])
    chair.box('0', 0, 0.82, -0.265, 0.537, 0.512, 0.069, 0, -0.109)
    chair.put(cushion, leather, [0, 0.823, -0.205], [0.509, 0.477, 0.091], [-0.109, 0, 0])
    chair.box(zinc, 0, 1.116, -0.286, 0.063, 0.204, 0.031)
    chair.put(cushion, leather, [0, 1.181, -0.237], [0.277, 0.153, 0.133])
    for (const i of sides) {
      for (const z of [-0.169, 0.162]) chair.tube(brass, 0.286 * i, 0.582, z, 0.023, 0.286)
      chair.put(cushion, '0', [0.286 * i, 0.739, 0], [0.094, 0.072, 0.527])
      chair.rod(zinc, [0.203 * i, 0.455, 0.202], [0.203 * i, 0.227, 0.463], 0.02)
      for (let j = 0; j < 5; j++)
        chair.ball(brass, 0.237 * i, 0.667 + 0.084 * j, -0.158 - 0.009 * j, 0.008, 0.008, 0.007)
    }
    chair.box(metal, 0, 0.217, 0.458, 0.464, 0.027, 0.179)
    for (let j = 0; j < 7; j++) chair.box(zinc, 0, 0.234, 0.388 + 0.022 * j, 0.435, 0.012, 0.008)
    const z = -2.319 - x - (x < 0 ? 0.262 : 0)
    k.merge(chair, -0.356, 0, z, -half)
    k.shade(-0.356, z, 0.994, 0.833, 0.025)
    k.seats.push({ x: -0.356, z, yaw: half, pitch: -0.112 })
    block(-0.474, z, 1.119, 0.723)
  }
  k.merge(a, -w, 0, -2.319, half)
  block(-w + 0.26, -2.319, 0.523, 3.461)
  const r = new Craft()
  r.box('0', 0, 0.259, 0.224, 2.371, 0.428, 0.448)
  r.put(cushion, leather, [0, 0.502, 0.252], [2.387, 0.118, 0.505])
  r.put(cushion, leather, [0, 0.819, 0.095], [2.373, 0.562, 0.137])
  for (const i of [-1, 0, 1]) {
    k.seats.push({ x: w - 0.299, z: -2.34 + 0.748 * i, yaw: -half, pitch: -0.075 })
    for (const s of sides) r.ball(brass, 0.743 * i + s * 0.179, 0.826, 0.161, 0.012, 0.012, 0.012)
  }
  r.box(nut, 0, 1.717, 0.042, 2.504, 0.898, 0.083)
  r.box(enamel('POST CARDS', false), 0, 2.232, 0.081, 0.731, 0.132, 0.015)
  for (let j = 0; j < 3; j++) {
    const y = 1.307 + 0.273 * j
    for (let i = -6; i <= 6; i++) {
      r.box(cream, i * 0.183, y + 0.101, 0.113, 0.167, 0.139, 0.042)
      r.box(
        (i + 6 + j) % 5 === 1 ? '12' : card((Math.floor((i + 6) / 2) + j) % 3),
        i * 0.183,
        y + 0.106,
        0.136,
        0.153,
        0.108,
        0.003,
      )
    }
    r.box('0', 0, y, 0.112, 2.48, 0.042, 0.137)
    r.box(brass, 0, y + 0.067, 0.158, 2.48, 0.011, 0.01)
  }
  k.merge(r, w, 0, -2.34, -half)
  block(w - 0.254, -2.34, 0.514, 2.403)
}
