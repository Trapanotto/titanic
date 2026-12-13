import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, cream, dark, half, pi, rng, sides, type Finish } from './craft.ts'
import type { Room } from './manifest.ts'
import { enamel } from './yard.ts'
import { border } from './joinery.ts'
import { metal, zinc, slate, painted, soft } from './storeFittings.ts'

type Block = (x: number, z: number, w: number, d: number) => void
const beech = '0',
  walnut = 0x4e291d,
  chestnut = 0x8d5431,
  ebony = 0x2e201a
const copper = new T.MeshStandardMaterial({ color: 0xb3683d, roughness: 0.337, metalness: 0.68 })
const oxidized = new T.MeshStandardMaterial({ color: 0x546967, roughness: 0.422, metalness: 0.339 })
const porcelain = new T.MeshStandardMaterial({ color: 0xfff7df, roughness: 0.294 })
const steel = new T.MeshStandardMaterial({ color: 0xd5d7ce, roughness: 0.234, metalness: 0.787 })
const red = 0x8f342a,
  blue = 0x183152,
  cloth = 0xece2cf
const bend = new T.TorusGeometry(0.095, 0.037, 6, 16, pi * 0.5)
const disc = new T.CircleGeometry(1, 36)
// A manually operated branch line is represented by its stem, flange and
// indexed plate. The fill indicator is a sight tube against a graduated strip.
function waterLine(a: Craft, x: number, hot: boolean) {
  const mat = hot ? copper : metal
  a.tube(mat, x, 1.011, 0.432, 0.036, 2.022, 1, 16)
  a.put(bend, mat, [x, 2.024, 0.337], [1, 1, 1], [0, -half, 0])
  a.rod(mat, [x, 2.119, 0.348], [x, 2.119, -0.299], 0.037, 12)
  for (const y of [0.28, 0.772, 1.557, 1.902]) {
    a.tube(brass, x, y, 0.432, 0.056, 0.049, 1, 12)
    a.box(metal, x, y, 0.348, 0.056, 0.037, 0.146)
  }
  a.tube(oxidized, x, 0.981, 0.432, 0.078, 0.227, 1, 16)
  for (const y of [0.877, 1.093]) {
    a.tube(brass, x, y, 0.432, 0.091, 0.036)
    for (let j = 0; j < 6; j++)
      a.tube(
        zinc,
        x + 0.075 * Math.sin((j * pi) / 3),
        y,
        0.432 + 0.075 * Math.cos((j * pi) / 3),
        0.011,
        0.054,
        1,
        6,
      )
  }
  a.rod(brass, [x, 0.979, 0.465], [x, 0.979, 0.603], 0.031)
  a.ring(hot ? red : slate, x, 0.979, 0.594, 0.119, 0.013)
  for (let j = 0; j < 3; j++) a.box(metal, x, 0.979, 0.594, 0.238, 0.014, 0.013, 0, 0, (j * pi) / 3)
  a.tube(brass, x, 0.979, 0.614, 0.022, 0.041, 1, 6, 0, half)
}
function dial() {
  return painted('tank pressure', 512, 512, (g) => {
    g.fillStyle = '#e8dbb7'
    g.fillRect(0, 0, 512, 512)
    g.fillStyle = '#232321'
    g.font = 'bold 32px Georgia'
    g.textAlign = 'center'
    g.fillText('LBS. PER SQ. IN.', 256, 326)
    g.font = 'bold 25px Georgia'
    g.fillText('BELFAST', 256, 374)
    for (let i = -25; i <= 25; i++) {
      g.save()
      g.translate(256, 256)
      g.rotate(i * 0.094)
      const h = i % 5 === 0 ? 34 : 16
      g.fillRect(-2, -227, i % 5 === 0 ? 5 : 3, h)
      if (i % 5 === 0) {
        g.translate(0, -164)
        g.rotate(-i * 0.094)
        g.fillText(String(i + 25), 0, 7)
      }
      g.restore()
    }
  })
}
function waterGauge(a: Craft, x: number, y: number, needle: number) {
  a.tube(dark, x, y, 0.368, 0.19, 0.069, 1, 32, 0, half)
  a.ring(brass, x, y, 0.419, 0.168, 0.022)
  a.put(disc, dial(), [x, y, 0.424], [0.166, 0.166, 1])
  a.rod(dark, [x, y, 0.436], [x + 0.124 * Math.sin(needle), y + 0.124 * Math.cos(needle), 0.436], 0.005)
  a.tube(brass, x, y, 0.449, 0.017, 0.024, 1, 12, 0, half)
  a.tube(copper, x, y - 0.228, 0.357, 0.021, 0.111)
  a.rod(copper, [x, y - 0.284, 0.357], [x, y - 0.284, 0.174], 0.021, 10)
}
function tank(a: Craft, port: boolean, sign: number) {
  a.shade(0, 0, 4.26, 1.62, 0.026)
  const main = sign === (port ? 1 : -1)
  const colour = main ? oxidized : 0xc4c6ba
  for (let i = -2; i <= 2; i++) {
    a.box(metal, 0.745 * i, 0.129, 0, 0.099, 0.252, 0.698)
    a.box(dark, 0.745 * i, 0.053, 0, 0.15, 0.075, 0.778)
  }
  a.box(colour, 0, 1.118, 0, 3.21, 1.739, 0.604)
  for (const y of [0.256, 1.077, 1.984]) {
    a.box(metal, 0, y, 0.001, 3.268, 0.063, 0.666)
    for (let i = -15; i <= 15; i++) a.put(soft, zinc, [i * 0.101, y, 0.343], [0.011, 0.012, 0.008])
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.774
    a.box(metal, x, 1.12, 0.31, 0.044, 1.736, 0.043)
    for (let i = 0; i < 16; i++) a.put(soft, zinc, [x, 0.342 + i * 0.101, 0.337], [0.01, 0.01, 0.01])
  }
  for (const s of sides) {
    waterLine(a, s * 1.349, s > 0)
    a.box(metal, s * 1.609, 1.136, 0.012, 0.041, 1.739, 0.633)
    a.box(enamel(s < 0 ? 'INLET' : 'DELIVERY', true), s * 1.067, 0.546, 0.322, 0.344, 0.078, 0.019)
  }
  const u = main ? 0.408 : -0.408
  a.box(cream, u, 1.107, 0.349, 0.151, 1.305, 0.028)
  for (let i = 0; i <= 40; i++)
    a.box(dark, u - 0.041, 0.535 + i * 0.029, 0.367, i % 5 ? 0.021 : 0.043, 0.004, 0.005)
  a.tube(zinc, u + 0.016, 1.106, 0.394, 0.018, 1.248, 1, 12)
  const height = main ? 0.925 : 0.682
  a.tube(0x34747f, u + 0.016, 0.486 + height / 2, 0.398, 0.019, height, 1, 12)
  for (const y of [0.494, 1.718]) {
    a.tube(brass, u + 0.016, y, 0.389, 0.049, 0.071, 1, 14)
    a.rod(brass, [u + 0.016, y, 0.389], [u + 0.016, y, 0.251], 0.031)
  }
  a.box(enamel('FRESH WATER'), -u, 1.735, 0.329, 0.636, 0.121, 0.032)
  a.box(enamel(port ? 'PORT' : 'STBD.', true), -u, 1.557, 0.331, 0.396, 0.087, 0.028)
  a.tube(metal, -u, 0.686, 0.316, 0.289, 0.052, 1, 32, 0, half)
  a.tube(colour, -u, 0.686, 0.346, 0.242, 0.023, 1, 32, 0, half)
  for (let j = 0; j < 14; j++) {
    const t = (pi * j) / 7
    a.tube(zinc, -u + 0.268 * Math.cos(t), 0.686 + 0.268 * Math.sin(t), 0.359, 0.018, 0.036, 1, 6, 0, half)
  }
  a.box(metal, -u, 0.689, 0.423, 0.233, 0.028, 0.033)
  for (const s of sides) a.box(metal, -u + s * 0.104, 0.689, 0.391, 0.025, 0.025, 0.083)
  waterGauge(a, 0.995, 1.431, main ? -0.92 : -1.23)
  a.rod(zinc, [-1.616, 2.381, 0.26], [1.616, 2.381, 0.26], 0.042, 12)
  for (const s of sides) a.rod(zinc, [s * 1.585, 2.381, 0.26], [s * 1.585, 2.381, -0.469], 0.042, 10)
}

function cane() {
  return painted(
    'deck cane',
    384,
    384,
    (g) => {
      g.fillStyle = '#583619'
      g.fillRect(0, 0, 384, 384)
      for (const angle of [-0.785, 0.785, 0, half]) {
        g.save()
        g.translate(192, 192)
        g.rotate(angle)
        for (let j = -18; j <= 18; j++) {
          g.fillStyle = '#af773b'
          g.fillRect(j * 17, -300, 5, 600)
          g.fillStyle = '#e7b978'
          g.fillRect(j * 17, -300, 2, 600)
        }
        g.restore()
      }
    },
    true,
  )
}
// R. Holman & Co., museum accession 2013.4. Length with footrest 54 in.
function lounger(collapsed: boolean) {
  const a = new Craft()
  const back = new Craft()
  for (const s of sides) back.box(beech, s * 0.233, 0.365, 0, 0.039, 0.733, 0.041)
  for (let i = 0; i < 7; i++) {
    const y = 0.091 + i * 0.078
    back.box(beech, 0, y, 0.013, 0.476, 0.049, 0.027)
    for (const s of sides) back.put(soft, brass, [s * 0.209, y, 0.029], [0.006, 0.006, 0.005])
  }
  back.box(beech, 0, 0.652, 0.009, 0.512, 0.119, 0.041)
  back.box(brass, 0, 0.654, 0.031, 0.204, 0.071, 0.013)
  back.box(0xe4d5b9, 0, 0.654, 0.041, 0.183, 0.053, 0.007)
  for (const s of sides) back.box(brass, 0, 0.655 + 0.026 * s, 0.046, 0.19, 0.006, 0.004)
  const seat = new Craft()
  seat.box(cane(), 0, 0, 0, 0.414, 0.016, 0.391)
  for (const s of sides) {
    seat.box(beech, s * 0.219, 0, 0, 0.046, 0.042, 0.449)
    seat.box(beech, 0, 0, 0.205 * s, 0.439, 0.046, 0.043)
  }
  const leg = new Craft()
  for (const s of sides) leg.box(beech, s * 0.198, 0, 0, 0.032, 0.034, 0.549)
  for (let j = 0; j < 10; j++) leg.box(beech, 0, 0.011, (j - 4.5) * 0.053, 0.393, 0.028, 0.039)
  if (collapsed) {
    a.merge(back, 0, 0.389, -0.049)
    for (const q of sides) {
      a.box(beech, q * 0.23, 0.283, -0.022, 0.038, 0.574, 0.049, 0, -0.069)
      a.box(beech, q * 0.255, 0.571, 0.039, 0.047, 0.539, 0.037)
      a.tube(brass, 0.253 * q, 0.422, 0.041, 0.018, 0.066, 1, 10, 0, 0, half)
    }
    for (const [piece, h, z] of [
      [seat, 0.642, 0.014],
      [leg, 0.309, 0.062],
    ] as const)
      for (const bin of piece.bins.values()) {
        const transform = new T.Matrix4().makeRotationX(half).setPosition(0, h, z)
        for (const m of bin.transforms) m.premultiply(transform)
      }
    a.merge(seat)
    a.merge(leg)
  } else {
    const rotate = (piece: Craft, y: number, z: number, tilt: number) => {
      const transform = new T.Matrix4().makeRotationX(tilt).setPosition(0, y, z)
      for (const bin of piece.bins.values()) for (const m of bin.transforms) m.premultiply(transform)
      a.merge(piece)
    }
    rotate(back, 0.343, -0.214, -0.551)
    rotate(leg, 0.329, 0.466, 0.183)
    a.merge(seat, 0, 0.367, 0.001)
    for (const s of sides) {
      const x = s * 0.246
      a.box(beech, x, 0.277, 0.028, 0.042, 0.743, 0.041, 0, -0.788)
      a.box(beech, x, 0.259, -0.033, 0.042, 0.657, 0.042, 0, 0.789)
      a.box(beech, x, 0.533, -0.049, 0.073, 0.049, 0.539, 0, 0.048)
      a.put(soft, chestnut, [x, 0.525, 0.218], [0.037, 0.026, 0.052])
      a.tube(brass, s * 0.271, 0.261, 0.011, 0.021, 0.023, 1, 10, 0, 0, half)
      a.tube(brass, s * 0.276, 0.514, -0.205, 0.018, 0.026, 1, 10, 0, 0, half)
      a.box(beech, s * 0.213, 0.176, 0.627, 0.032, 0.342, 0.034, 0, 0.493)
    }
    a.seats.push({ x: 0, z: 0, yaw: pi, pitch: -0.237 })
  }
  return a
}
function deckStore(a: Craft, working: boolean) {
  const packed = lounger(true)
  for (const n of working ? [-1, 0] : [-1, 0, 1]) {
    const x = working ? n * 0.789 - 0.232 : n * 1.042
    a.box(beech, x, 0.069, 0.006, 0.742, 0.095, 0.779)
    for (const s of sides) {
      a.box(walnut, x + s * 0.323, 0.706, -0.334, 0.052, 1.381, 0.049)
      a.box(chestnut, x + s * 0.323, 0.141, 0.023, 0.036, 0.043, 0.768)
      a.rod(walnut, [x + s * 0.323, 0.146, 0.369], [x + s * 0.323, 0.639, -0.326], 0.015)
    }
    a.box(walnut, x, 1.217, -0.343, 0.721, 0.101, 0.045)
    for (let i = 0; i < 4; i++) a.merge(packed, x, 0.129, -0.241 + i * 0.172)
    a.box(0x543121, x, 0.653, 0.348, 0.701, 0.051, 0.024)
    a.box(brass, x, 0.653, 0.368, 0.118, 0.063, 0.019)
    a.box(walnut, x, 0.653, 0.381, 0.077, 0.029, 0.007)
    a.shade(x, 0, 1.286, 1.205, 0.024)
  }
  if (working) {
    a.merge(lounger(false), 1.026, 0.021, -0.118, -half)
    a.shade(0.943, 0, 1.783, 0.879, 0.024)
  }
  // Folded rugs in canvas retaining straps.
  a.box('0', -0.124, 1.646, -0.131, 2.966, 0.044, 0.511)
  for (const s of sides) {
    a.box(metal, s * 1.311, 1.512, -0.361, 0.043, 0.269, 0.043)
    a.rod(metal, [s * 1.311, 1.423, -0.351], [s * 1.311, 1.624, 0.074], 0.018)
  }
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.381 - 0.062
    a.tube([0x716241, 0x633638, 0x314540][i % 3], x, 1.818, -0.127, 0.147, 0.418, 1, 18, 0, half)
    for (const q of sides) a.tube(0xbf9b6b, x, 1.818, -0.127 + q * 0.114, 0.151, 0.038, 1, 16, 0, half)
    for (let j = 0; j < 3; j++) a.ring(0xa48a62, x, 1.818, 0.084, 0.031 + j * 0.041, 0.003)
  }
}
const leather = new T.MeshStandardMaterial({ color: 0x204436, roughness: 0.462 })
const redHide = new T.MeshStandardMaterial({ color: 0x623427, roughness: 0.448 })
const upholstery = new RoundedBoxGeometry(1, 1, 1, 2, 0.174)
const drink = new T.MeshStandardMaterial({
  color: 0xcac7ba,
  metalness: 0.536,
  roughness: 0.216,
  transparent: true,
  opacity: 0.478,
  depthWrite: false,
})
const glass = new T.LatheGeometry(
  [
    [0, 0],
    [0.032, 0.002],
    [0.037, 0.036],
    [0.038, 0.103],
    [0.032, 0.112],
  ].map(([x, y]) => new T.Vector2(x, y)),
  16,
)
const cup = new T.LatheGeometry(
  [
    [0, 0],
    [0.034, 0.002],
    [0.04, 0.016],
    [0.046, 0.066],
    [0.045, 0.074],
    [0.042, 0.077],
    [0.042, 0.068],
    [0.038, 0.012],
    [0, 0.011],
  ].map(([x, y]) => new T.Vector2(x, y)),
  16,
)
const square = new T.PlaneGeometry()
const jug = new T.LatheGeometry(
  [
    [0.05, 0],
    [0.087, 0.032],
    [0.108, 0.095],
    [0.107, 0.172],
    [0.073, 0.237],
    [0.061, 0.287],
    [0.067, 0.313],
    [0, 0.317],
  ].map(([x, y]) => new T.Vector2(x, y)),
  22,
)
function cupOfTea(a: Craft, x: number, y: number, z: number) {
  a.shade(x, z, 0.261, 0.191, y + 0.001)
  a.tube(porcelain, x, y + 0.009, z, 0.071, 0.016, 1.14)
  a.ring(blue, x, y + 0.018, z, 0.074, 0.002, half)
  a.put(cup, porcelain, [x, y + 0.017, z])
  a.tube(0x502716, x, y + 0.087, z, 0.041, 0.004)
  a.ring(porcelain, x + 0.051, y + 0.064, z, 0.022, 0.005)
  a.ring(blue, x, y + 0.086, z, 0.044, 0.002, half)
  a.box(steel, x - 0.047, y + 0.029, z + 0.028, 0.005, 0.006, 0.121, 0, 0, 0.093)
}
function decanter(a: Craft, x: number, y: number, z: number, finish: Finish) {
  a.shade(x, z, 0.294, 0.238, y + 0.001)
  a.put(jug, finish, [x, y, z])
  a.tube(finish, x, y + 0.327, z, 0.072, 0.026, 0.52)
  a.ball(ebony, x, y + 0.353, z, 0.021)
  a.ring(finish, x + 0.109, y + 0.175, z, 0.071, 0.013)
  a.rod(finish, [x - 0.083, y + 0.137, z], [x - 0.157, y + 0.267, z], 0.028, 14)
  a.rod(finish, [x - 0.157, y + 0.267, z], [x - 0.193, y + 0.284, z], 0.023, 14)
}
function painting() {
  return painted(
    'boat engineers seascape',
    1024,
    512,
    (g) => {
      // Framed sea study, local art drawn for the wardroom wall.
      const r = rng(4161),
        sky = g.createLinearGradient(0, 0, 0, 512)
      sky.addColorStop(0, '#425973')
      sky.addColorStop(0.54, '#cdb889')
      sky.addColorStop(0.55, '#58717d')
      sky.addColorStop(1, '#192e35')
      g.fillStyle = sky
      g.fillRect(0, 0, 1024, 512)
      for (let i = 0; i < 1600; i++) {
        const x = r() * 1024,
          y = r() * 512
        if (y < 281) {
          g.fillStyle = r() > 0.3 ? '#dfcda816' : '#747e8512'
          g.fillRect(x, y, 10 + r() * 167, 5 + r() * 14)
        } else {
          g.fillStyle = r() > 0.37 ? '#fee5b841' : '#18262660'
          g.fillRect(x, y, 14 + r() * 104, 1 + r() * 6)
        }
      }
      g.fillStyle = '#312d2a'
      g.beginPath()
      g.moveTo(162, 242)
      g.lineTo(823, 235)
      g.lineTo(778, 304)
      g.lineTo(236, 304)
      g.fill()
      for (let j = 0; j < 3; j++) {
        const x = 331 + j * 152,
          y = 61 + (j - 1) ** 2 * 44
        g.fillStyle = '#27272b'
        g.fillRect(x, y - 21, 5, 232 - y + 25)
        for (let f = 0; f < 3; f++) {
          const v = y + (f * (232 - y)) / 3
          g.fillStyle = f < 2 ? '#ebe1bb' : '#cfb991'
          g.beginPath()
          g.moveTo(x - 48, v)
          g.lineTo(x + 58, v)
          g.quadraticCurveTo(x + 89, v + 39, x + 58, v + (232 - y) / 3 - 6)
          g.lineTo(x - 64, v + (232 - y) / 3 - 5)
          g.lineTo(x - 48, v)
          g.fill()
        }
      }
      for (let n = 0; n < 250; n++) {
        g.fillStyle = '#e1e6cd4f'
        g.fillRect(63 + r() * 729, 294 + r() * 49, 4 + r() * 38, 1 + r() * 7)
      }
      for (let n = 0; n < 11000; n++) {
        g.fillStyle = r() > 0.5 ? '#23212320' : '#fbe0b311'
        g.fillRect(r() * 1024, r() * 512, 3 + r() * 7, 2 + r() * 4)
      }
    },
    true,
  )
}
function cards(a: Craft, x: number, y: number, z: number) {
  for (let j = 0; j < 4; j++) {
    const face = painted('whist card' + j, 144, 205, (g) => {
      g.fillStyle = '#f7eaca'
      g.fillRect(0, 0, 144, 205)
      g.fillStyle = j % 2 ? '#901c1a' : '#161717'
      g.font = 'bold 38px Georgia'
      g.fillText(['A', 'K', 'Q', 'J'][j], 9, 41)
      g.font = '76px Georgia'
      g.fillText(['♠', '♥', '♣', '♦'][j], 45, 132)
    })
    const angle = j * 0.184 - 0.17,
      dx = x + j * 0.039
    a.box(cream, dx, y + 0.001 + j * 0.002, z, 0.066, 0.002, 0.093, angle)
    a.put(square, face, [dx, y + 0.0024 + j * 0.002, z], [0.065, 0.092, 1], [-half, angle, 0])
  }
}
function couch(a: Craft, x: number, z: number, count: number, color: Finish) {
  const w = 0.679 * count
  a.shade(x, z, w + 0.738, 1.149, 0.024)
  a.box(beech, x, 0.21, z, w + 0.082, 0.284, 0.543)
  a.box(chestnut, x, 0.339, z, w + 0.124, 0.057, 0.607)
  a.box(beech, x, 0.703, z - 0.227, w + 0.086, 0.686, 0.125, 0, -0.13)
  a.box(walnut, x, 1.039, z - 0.268, w + 0.181, 0.076, 0.177)
  for (const s of sides) {
    const u = x + s * (w * 0.5 + 0.012)
    a.put(upholstery, color, [u, 0.548, z + 0.017], [0.136, 0.264, 0.564])
    a.put(upholstery, color, [u, 0.69, z + 0.011], [0.16, 0.105, 0.623])
    for (const d of sides) a.tube(beech, x + s * (w * 0.5 - 0.059), 0.087, z + d * 0.218, 0.049, 0.129)
    a.tube(beech, u, 0.511, z + 0.231, 0.045, 0.307)
    a.tube(brass, u, 0.447, z + 0.231, 0.053, 0.024)
  }
  for (let j = 0; j < count; j++) {
    const u = x + (j + 0.5 - count / 2) * 0.652
    a.put(upholstery, color, [u, 0.43, z + 0.051], [0.612, 0.145, 0.532])
    a.put(upholstery, color, [u, 0.746, z - 0.151], [0.664, 0.54, 0.143], [-0.121, 0, 0])
    for (let i = 0; i < 3; i++)
      for (let q = 0; q < 4 - (i % 2); q++) {
        const dx = (q - (3 - (i % 2)) / 2) * 0.148,
          y = 0.589 + i * 0.149
        a.put(soft, ebony, [u + dx, y, z - 0.075 - (y - 0.746) * 0.121], [0.012, 0.012, 0.008])
      }
    a.seats.push({ x: u, z: z + 0.062, yaw: pi, pitch: -0.293 })
  }
}
function engineers(a: Craft, main: boolean) {
  for (let j = -1; j <= 1; j++) {
    const x = j * 1.102
    a.box('2', x, 0.558, -0.419, 1.098, 1.087, 0.07)
    border(a, x, 0.545, -0.371, 0.956, 0.891, walnut, 0.034)
  }
  a.box(beech, 0, 1.12, -0.391, 3.355, 0.062, 0.148)
  if (main) {
    a.box(walnut, 0, 1.769, -0.412, 1.913, 0.993, 0.071)
    border(a, 0, 1.769, -0.372, 1.844, 0.937, beech, 0.051)
    border(a, 0, 1.769, -0.364, 1.779, 0.888, brass, 0.021)
    a.put(square, painting(), [0, 1.769, -0.361], [1.776, 0.879, 1])
  } else {
    const spines = [0x7d3227, 0x234935, 0x5c3922, 0x4b342e, 0x1d354b]
    a.box(walnut, 0, 1.535, -0.292, 2.491, 0.057, 0.332)
    a.rod(brass, [-1.222, 1.67, -0.139], [1.222, 1.67, -0.139], 0.013)
    for (const s of sides) a.box(beech, s * 1.205, 1.732, -0.29, 0.047, 0.445, 0.311)
    for (let j = 0; j < 34; j++) {
      const x = (j - 16.5) * 0.067,
        h = 0.23 + 0.098 * Math.cos(j * 1.263) ** 2
      a.box(spines[j % 5], x, 1.566 + h / 2, -0.287, 0.062, h, 0.217)
      a.tube(spines[j % 5], x, 1.566 + h / 2, -0.182, 0.032, h, 1, 8)
      for (const y of [1.601, 1.611, 1.742]) a.tube(brass, x, y, -0.182, 0.033, 0.006, 1, 8)
    }
  }
  for (const s of sides) couch(a, s * 1.109, -0.041, 1, main ? leather : redHide)
  a.tube(beech, 0, 0.084, 0.117, 0.205, 0.124, 0.762)
  a.tube(walnut, 0, 0.319, 0.117, 0.082, 0.447)
  a.tube(brass, 0, 0.412, 0.117, 0.091, 0.031, 1, 12)
  a.tube(beech, 0, 0.581, 0.117, 0.393, 0.091, 1, 32)
  a.ring(brass, 0, 0.62, 0.117, 0.392, 0.008, half)
  a.shade(0, 0.117, 1.181, 1.014, 0.024)
  if (main) cards(a, -0.182, 0.627, 0.268)
  else cupOfTea(a, -0.132, 0.627, 0.244)
  a.put(glass, drink, [0.184, 0.627, 0.182])
  a.tube(0x8d5122, 0.184, 0.652, 0.182, 0.033, 0.048)
  a.ring(steel, 0.184, 0.737, 0.182, 0.033, 0.0016, half)
  a.tube(brass, 0, 0.641, -0.032, 0.083, 0.027, 0.974)
  a.tube(ebony, 0, 0.656, -0.032, 0.071, 0.009)
  a.rod(0x70381e, [-0.103, 0.685, 0.034], [0.052, 0.671, -0.028], 0.008)
}
function pantry(a: Craft, service: boolean) {
  if (service) {
    a.box(beech, 0, 0.49, 0, 3.178, 0.931, 0.732)
    a.box('36', 0, 0.957, 0, 3.263, 0.078, 0.792)
    for (let j = -2; j <= 2; j++) {
      const x = 0.627 * j
      border(a, x, 0.418, 0.382, 0.553, 0.576, walnut, 0.021)
      border(a, x, 0.817, 0.382, 0.548, 0.12, chestnut, 0.022)
      a.box(brass, x, 0.814, 0.416, 0.174, 0.024, 0.021)
      a.ball(brass, x + 0.19, 0.538, 0.412, 0.023)
    }
    for (let j = 0; j < 3; j++) {
      const y = 1.196 + j * 0.429
      if (j) a.box(beech, 0, y, -0.199, 3.158, 0.041, 0.354)
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 0.322
        if (!j) {
          if (i % 2) decanter(a, x, 0.997, 0.037, i === 3 ? steel : porcelain)
          else cupOfTea(a, x, 0.997, 0.217)
        } else if (j === 1) {
          for (let n = 0; n < 5 + (i % 3); n++) {
            a.tube(porcelain, x, y + 0.034 + 0.017 * n, -0.162, 0.121, 0.022, 1.133, 16)
            a.tube(blue, x, y + 0.042 + 0.017 * n, -0.162, 0.139, 0.004, 1, 16)
          }
        } else {
          a.put(glass, drink, [x, y + 0.02, -0.158], [1.316, 1.347, 1.316])
          a.put(glass, drink, [x + 0.124, y + 0.02, -0.158])
        }
      }
      if (j) a.rod(brass, [-1.541, y + 0.071, -0.028], [1.541, y + 0.071, -0.028], 0.009)
    }
    for (const s of [-1, 0, 1]) a.box(walnut, s * 1.543, 1.719, -0.25, 0.041, 1.438, 0.33)
  } else {
    const top = 0.762
    a.box('0', 0, top, 0, 2.803, 0.088, 0.607)
    for (const s of sides) {
      a.box(beech, s * 1.006, 0.384, 0, 0.079, 0.732, 0.473)
      a.box(chestnut, s * 1.006, 0.086, 0, 0.239, 0.134, 0.531)
      a.box(brass, 0, top + 0.059, s * 0.285, 2.799, 0.043, 0.023)
    }
    a.box(beech, 0, 0.24, 0, 2.119, 0.113, 0.065)
    a.box(beech, 0, 0.45, 0.564, 2.656, 0.063, 0.284)
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.913
      a.box(walnut, x, 0.221, 0.569, 0.07, 0.419, 0.244)
      a.seats.push({ x, z: 0.567, yaw: 0, pitch: -0.38 })
      cupOfTea(a, x + 0.163, 0.807, 0.141)
      a.tube(porcelain, x - 0.102, 0.817, 0, 0.112, 0.02, 1.125)
      a.ring(blue, x - 0.102, 0.828, 0, 0.115, 0.002, half)
      for (let q = -1; q <= 1; q++)
        a.put(soft, 0xcc9144, [x - 0.097 + 0.028 * q, 0.852, q * 0.038], [0.078, 0.027, 0.034])
    }
    a.shade(0, 0.041, 3.495, 1.583, 0.024)
    decanter(a, -0.466, 0.807, -0.081, steel)
    a.rod(brass, [-1.425, 1.812, -0.291], [1.425, 1.812, -0.291], 0.018)
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.384
      a.ring(brass, x, 1.771, -0.293, 0.054, 0.007, 0, half)
      a.box(cloth, x, 1.478, -0.307, 0.266, 0.496, 0.032)
      a.box(blue, x, 1.264, -0.288, 0.264, 0.012, 0.007)
    }
  }
}
export function boatFittings(c: Room, k: Craft, block: Block) {
  const W = c.w / 2 - 0.066
  const side = /Backbord/.test(c.title) ? 1 : -1
  for (const s of sides) {
    const a = new Craft(),
      z = -2.294
    let x = W - 0.491,
      width = 1.021,
      length = 3.362
    switch (c.kind) {
      case 'tank':
        tank(a, side > 0, s)
        x = W - 0.386
        width = 1.029
        break
      case 'engineers':
        engineers(a, s < 0)
        break
      case 'deckchairs':
        deckStore(a, s === side)
        break
      case 'crewmess':
        pantry(a, s > 0)
        if (s < 0) {
          x = W - 0.371
          width = 1.116
          length = 2.827
        }
        break
      default:
        return
    }
    k.merge(a, x * s, 0, z, -s * half)
    block(s * (W - width * 0.5), z, width, length)
  }
}
