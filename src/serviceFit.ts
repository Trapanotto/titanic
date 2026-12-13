import type { Room } from './manifest.ts'
import { Craft, brass, cream, dark, half, sides, type Finish } from './craft.ts'
import { bed } from './furniture.ts'
import { chinaBasin } from './basin.ts'
import { enamel } from './yard.ts'
import { metal, zinc, painted, soft } from './storeFittings.ts'
import { buildCold, coldPlant, coldStores } from './serviceCold.ts'

type Block = (x: number, z: number, w: number, d: number) => void
const mahogany = '1',
  walnut = '0',
  oxblood = 0x6b3025,
  navy = 0x192636
const staff = ['stewardess', 'headstaff', 'servants', 'pressing']
export function serviceLining(kind: string) {
  if (coldPlant.has(kind)) return '16/2/1'
  if (staff.includes(kind) || coldStores.has(kind)) return 0xede6d5
}

function tiles() {
  return painted(
    'company lino',
    768,
    1024,
    (g) => {
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 16; j++) {
          g.fillStyle = (i + j) % 2 ? '#c0ad8b' : '#803c31'
          g.fillRect(i * 64, j * 64, 64, 64)
          g.strokeStyle = '#682e2140'
          g.strokeRect(i * 64, j * 64, 64, 64)
        }
      for (const [inset, width, paint] of [
        [9, 17, '#54291d'],
        [23, 6, '#d9b177'],
        [33, 7, '#512e21'],
      ] as const) {
        g.lineWidth = width
        g.strokeStyle = paint
        g.strokeRect(inset, inset, 768 - 2 * inset, 1024 - 2 * inset)
      }
    },
    true,
  )
}
function notice(role: string) {
  const heading =
    role === 'doctor'
      ? 'MEDICAL DEPT.'
      : role === 'steward'
        ? 'SALOON SERVICE'
        : role === 'manager'
          ? 'À LA CARTE'
          : 'CABIN SERVICE'
  return painted('watch ' + role, 512, 670, (g) => {
    g.fillStyle = '#eadcc3'
    g.fillRect(0, 0, 512, 670)
    g.fillStyle = '#6b2e25'
    g.font = 'bold 30px Georgia'
    g.textAlign = 'center'
    g.fillText('WHITE STAR LINE', 256, 62)
    g.strokeStyle = '#906448'
    g.lineWidth = 2
    g.strokeRect(14, 14, 484, 642)
    g.fillStyle = '#322d26'
    g.font = 'bold 38px Georgia'
    g.fillText(heading, 256, 123, 430)
    g.font = '25px Georgia'
    g.fillText('R. M. S.  T I T A N I C', 256, 172)
    g.textAlign = 'left'
    const rows =
      role === 'doctor'
        ? ['Bandages', 'Cotton wool', 'Soap', 'Towels', 'Ice bags', 'Thermometers', 'Splints', 'Lint']
        : role === 'manager'
          ? ['Potage', 'Hors d’œuvre', 'Poisson', 'Relevés', 'Entrées', 'Rôti', 'Entremets', 'Dessert']
          : ['Linen', 'Sheets', 'Pillow cases', 'Towels', 'Napkins', 'Tablecloths', 'Blankets', 'Rugs']
    for (const [i, line] of rows.entries()) {
      const y = 239 + i * 47
      g.fillText(line, 46, y)
      g.strokeRect(39, y - 33, 434, 47)
      for (let n = 0; n < 4; n++) g.strokeRect(249 + n * 56, y - 33, 56, 47)
      g.font = 'italic 25px Georgia'
      if (role !== 'manager') g.fillText(String(4 + i * 2), 325, y)
    }
  })
}
function shelfBox(k: Craft, x: number, y: number, z: number, w: number, h: number, finish: Finish) {
  k.box(finish, x, y, z, w, h, 0.38)
  k.box(walnut, x, y, z + 0.192, w - 0.046, h - 0.046, 0.013)
  k.box(finish, x, y, z + 0.201, w - 0.075, h - 0.075, 0.013)
  k.box(brass, x, y, z + 0.218, 0.094, 0.046, 0.017)
  k.ball(brass, x, y, z + 0.241, 0.021)
}
function carafe(k: Craft, x: number, y: number, z: number) {
  k.tube(cream, x, y + 0.115, z, 0.093, 0.225, 0.69, 16)
  k.ring(cream, x + 0.087, y + 0.135, z, 0.062, 0.012)
  k.tube(cream, x, y + 0.237, z, 0.064, 0.051, 1.16)
  k.ring(navy, x, y + 0.252, z, 0.071, 0.0035, half)
}
function serviceCabin(c: Room, k: Craft, block: Block, w: number) {
  const bunk = c.kind === 'stewardess'
  const role = bunk
    ? 'cabin'
    : c.title.includes('Arzt') || c.title.includes('arzt')
      ? 'doctor'
      : c.title.includes('Restaurant')
        ? 'manager'
        : 'steward'
  const side = c.side * c.dir * (c.deck % 2 === 0 ? -1 : 1)
  const colour = [navy, 0x435c60, 0x6c3a32][c.deck % 3]
  const x = side * (w - 0.465)
  bed(k, x, -2.518, bunk, 0.882)
  block(x, -2.518, 0.92, 2.074)
  for (const h of bunk ? [0.4, 1.39] : [0.51]) {
    k.box(colour, x, h + 0.123, -2.169, 0.847, 0.055, 1.196)
    k.box(cream, x, h + 0.156, -2.673, 0.848, 0.014, 0.19)
    for (let i = 0; i < 3; i++) k.box(cream, x, h + 0.153, -1.793 + i * 0.027, 0.837, 0.007, 0.011)
    for (const d of sides) k.box(colour, x + d * 0.412, h + 0.039, -2.177, 0.032, 0.193, 1.185)
  }
  if (bunk) {
    const u = x - side * 0.421
    for (const z of [-1.721, -2.05]) k.tube(brass, u, 0.803, z, 0.016, 1.533)
    for (let j = 1; j <= 5; j++) k.box(walnut, u, 0.267 * j, -1.886, 0.061, 0.028, 0.365)
  }
  // Two drawers beneath a tall panelled wardrobe at the foot of the berth.
  const press = new Craft()
  shelfBox(press, 0, 1.278, 0, 1.058, 1.657, mahogany)
  for (const d of sides) shelfBox(press, d * 0.261, 0.255, 0, 0.509, 0.334, mahogany)
  press.box(walnut, 0, 2.132, 0, 1.123, 0.055, 0.444)
  press.box(walnut, 0, 0.061, 0, 1.118, 0.061, 0.424)
  k.merge(press, side * (w - 0.244), 0, -0.83, -side * half)
  block(side * (w - 0.244), -0.83, 0.501, 1.129)
  const a = new Craft()
  // A writing slope, ledgers and the station's own duty sheet.
  a.box(mahogany, 0, 0.779, 0, 1.68, 0.083, 0.573)
  for (const s of sides) {
    a.box(walnut, s * 0.61, 0.392, 0, 0.394, 0.74, 0.52)
    for (let j = 0; j < 3; j++) shelfBox(a, s * 0.61, 0.185 + j * 0.204, 0.078, 0.354, 0.186, mahogany)
  }
  a.box(0x365047, 0, 0.828, 0, 0.739, 0.012, 0.446)
  a.box(notice(role), -0.12, 0.839, 0, 0.254, 0.005, 0.328, 0.096)
  a.tube(navy, 0.289, 0.884, -0.072, 0.046, 0.093, 0.883)
  a.rod(walnut, [0.29, 0.896, -0.072], [0.239, 1.106, -0.145], 0.005)
  a.tube(brass, 0.289, 0.931, -0.072, 0.034, 0.007)
  a.box(mahogany, 0.019, 1.571, -0.264, 0.539, 0.671, 0.038)
  a.box(notice(role), 0.019, 1.571, -0.241, 0.474, 0.604, 0.011)
  // Different tools for the three unnumbered professional cabins on C.
  if (role === 'doctor') {
    for (let i = 0; i < 4; i++) {
      const u = -0.711 + 0.104 * i
      a.tube(0x673720, u, 0.906, -0.09, 0.043, 0.172, 0.973, 12)
      a.tube(cream, u, 0.911, -0.09, 0.044, 0.081, 1, 12)
      a.tube(brass, u, 1.004, -0.09, 0.027, 0.044, 1, 12)
    }
    a.ring(dark, 0.561, 0.832, 0, 0.105, 0.009, half)
    a.tube(zinc, 0.518, 0.849, 0.089, 0.033, 0.023)
  } else if (role === 'manager') {
    a.tube(zinc, -0.595, 0.852, 0, 0.172, 0.032, 1, 24)
    a.put(soft, metal, [-0.595, 0.865, 0], [0.165, 0.084, 0.165])
    a.ball(brass, -0.595, 0.958, 0, 0.02)
    carafe(a, 0.596, 0.821, 0)
  } else {
    for (let j = 0; j < (bunk ? 4 : 6); j++) {
      a.box(bunk ? cream : j % 2 ? oxblood : navy, -0.562, 0.849 + j * 0.057, 0, 0.353, 0.054, 0.26, 0.03 * j)
      if (!bunk) a.box(cream, -0.562, 0.849 + j * 0.057, 0.006, 0.343, 0.039, 0.26, 0.03 * j)
    }
    for (const q of [-1, 0, 1]) {
      if (bunk) {
        a.tube(walnut, 0.563 + q * 0.073, 0.879, 0.047, 0.03, 0.112)
        a.tube(q ? cream : navy, 0.563 + q * 0.073, 0.879, 0.047, 0.034, 0.093)
      } else {
        a.ring(brass, 0.541 + q * 0.067, 0.828, 0, 0.029, 0.004, half)
        a.box(brass, 0.541 + q * 0.067, 0.828, 0.078, 0.01, 0.009, 0.116)
        a.box(brass, 0.551 + q * 0.067, 0.828, 0.121, 0.021, 0.01, 0.026)
      }
    }
  }
  k.merge(a, -side * (w - 0.331), 0, -2.279, side * half)
  block(-side * (w - 0.33), -2.279, 0.676, 1.69)
  // Central washing stand under the opening. The walkway is free to the bowl.
  k.box(mahogany, 0, 0.477, -4.1, 1.227, 0.875, 0.651)
  for (const s of sides) shelfBox(k, s * 0.301, 0.493, -3.963, 0.588, 0.711, mahogany)
  k.box('36', 0, 0.934, -4.1, 1.32, 0.076, 0.706)
  chinaBasin(k, 0.122, 0.973, -4.079)
  carafe(k, -0.421, 0.975, -4.048)
  block(0, -4.106, 1.322, 0.746)
  // Continue the washstand to the berth wall with a linen cupboard.
  const width = w - 0.668
  const drawer = side * (0.664 + width / 2)
  k.box(mahogany, drawer, 0.477, -4.117, width, 0.875, 0.65)
  for (const h of [0.249, 0.642]) shelfBox(k, drawer, h, -3.967, width - 0.034, 0.379, mahogany)
  k.box('36', drawer, 0.934, -4.1, width, 0.076, 0.706)
  for (let j = 0; j < 3; j++) k.box(cream, drawer, 1.001 + 0.058 * j, -4.067, 0.451, 0.056, 0.313, j * 0.037)
  block(drawer, -4.106, width, 0.746)
  for (const s of sides) k.shade(s * (w - 0.295), -2.358, 1.611, 4.18, 0.036)
}

function smallSaloon(k: Craft, block: Block, w: number) {
  // Two long parallel tables with wall benches and a clear centre aisle.
  for (const s of sides) {
    const x = s * (w - 0.72)
    k.box(mahogany, s * (w - 0.181), 0.308, -2.409, 0.354, 0.585, 2.711)
    k.box(oxblood, s * (w - 0.187), 0.565, -2.409, 0.366, 0.104, 2.719)
    k.box(oxblood, s * (w - 0.06), 0.809, -2.409, 0.086, 0.466, 2.719)
    for (const z of [-1.297, -3.51]) {
      k.tube(metal, x, 0.422, z, 0.067, 0.731)
      k.tube(metal, x, 0.062, z, 0.193, 0.041)
    }
    k.box(mahogany, x, 0.755, -2.409, 0.586, 0.089, 2.676)
    k.box(cream, x, 0.804, -2.409, 0.599, 0.017, 2.688)
    for (let i = 0; i < 4; i++) {
      const z = -1.433 - i * 0.65
      k.tube(cream, x, 0.83, z, 0.101, 0.039, 1.34)
      k.ring(0x374c6a, x, 0.85, z, 0.123, 0.003, half)
      // Rolled napkin in the unornamented metal SERVANTS ring.
      k.tube(cream, x, 0.876, z, 0.021, 0.172, 1, 12, 0, half)
      k.tube(zinc, x, 0.876, z, 0.025, 0.047, 1, 16, 0, half)
      for (const d of sides) k.ring(zinc, x, 0.876, z + d * 0.021, 0.025, 0.002)
      k.box(zinc, x, 0.82, z + 0.167, 0.204, 0.01, 0.019)
      k.box(zinc, x - 0.035 * s, 0.82, z - 0.17, 0.16, 0.01, 0.013)
      for (let j = 0; j < 4; j++) k.box(zinc, x + s * 0.064, 0.82, z - 0.18 + j * 0.007, 0.055, 0.01, 0.003)
      k.tube(cream, x - s * 0.149, 0.868, z + 0.221, 0.039, 0.109, 1.224, 12)
      k.tube(0x673520, x - s * 0.149, 0.921, z + 0.221, 0.041, 0.006, 1, 12)
      k.ring(cream, x - s * 0.193, 0.878, z + 0.221, 0.026, 0.006)
      k.seats.push({ x: s * (w - 0.218), z, yaw: s * half, pitch: -0.352 })
    }
    block(s * (w - 0.514), -2.409, 1.03, 2.74)
  }
  k.box(mahogany, 0, 0.478, -4.225, 1.58, 0.878, 0.435)
  for (const s of sides) shelfBox(k, 0.392 * s, 0.488, -4.187, 0.762, 0.773, mahogany)
  for (const s of sides) {
    const x = (s * (w + 0.79)) / 2
    k.box(mahogany, x, 0.478, -4.225, w - 0.79, 0.878, 0.435)
    for (const h of [0.237, 0.661]) shelfBox(k, x, h, -4.187, w - 0.84, 0.391, mahogany)
  }
  k.box(walnut, 0, 0.935, -4.218, 2 * w, 0.069, 0.522)
  carafe(k, 0.524, 0.974, -4.236)
  k.box(enamel('MAIDS & VALETS'), 0, 1.71, -4.435, 1.152, 0.228, 0.038)
  for (let i = 0; i < 8; i++) k.tube(cream, -0.528, 0.985 + i * 0.024, -4.279, 0.132, 0.016, 1.103)
  block(0, -4.235, 2 * w, 0.548)
}

function pressRoom(k: Craft, block: Block, w: number) {
  const x = w - 0.424
  k.box(walnut, x, 0.82, -2.45, 0.79, 0.082, 2.92)
  k.box(cream, x, 0.888, -2.45, 0.804, 0.058, 2.934)
  for (const z of [-1.102, -3.754])
    for (const s of sides) k.box(walnut, x + s * 0.287, 0.42, z, 0.084, 0.821, 0.096)
  for (const z of [-1.331, -1.787]) {
    k.tube(metal, x, 0.972, z, 0.175, 0.106, 0.863, 3, 0, 0, 0, 0.74)
    for (const s of sides) k.rod(brass, [x, 1.015, z + s * 0.064], [x, 1.117, z + s * 0.064], 0.012)
    k.rod(walnut, [x, 1.114, z - 0.092], [x, 1.114, z + 0.092], 0.019)
  }
  for (let i = 0; i < 8; i++) k.box(cream, x, 0.947 + i * 0.063, -3.469, 0.657, 0.06, 0.48, i * 0.013)
  k.rod(brass, [-x, 2.04, -3.998], [-x, 2.04, -0.887], 0.019)
  for (const z of [-0.886, -3.988]) k.tube(walnut, -x, 1.043, z, 0.038, 2.071)
  for (let i = 0; i < 11; i++) {
    const z = -3.749 + i * 0.257
    k.ring(brass, -x, 2.042, z, 0.041, 0.009)
    const color = [navy, cream, 0x48342b, 0x53626e][i % 4]
    for (const s of sides) {
      k.rod(walnut, [-x, 2.009, z], [-x + s * 0.239, 1.854, z], 0.013)
      k.put(soft, color, [-x + s * 0.203, 1.374, z], [0.076, 0.501, 0.094], [0, 0, s * 0.052])
    }
    k.box(color, -x, 1.319, z, 0.401, 1.136, 0.162)
    k.box(cream, -x, 1.805, z, 0.125, 0.201, 0.173)
    for (let j = 0; j < 5; j++) k.ball(brass, -x, 1.058 + j * 0.126, z + 0.087, 0.009)
  }
  for (const s of sides) block(s * x, -2.412, 0.861, 3.214)
}

export function serviceFit(c: Room, k: Craft, block: Block) {
  const w = c.w / 2 - 0.071
  if (
    coldPlant.has(c.kind) ||
    coldStores.has(c.kind) ||
    c.title === 'Pumpenraum der Solekühlung' ||
    c.title === 'Speck und Käse'
  ) {
    buildCold(c, k, w, block)
    return true
  }
  if (!staff.includes(c.kind)) return false
  k.box(tiles(), 0, 0.028, -2.31, w * 2, 0.009, 4.351)
  for (const s of sides) {
    k.box(mahogany, s * (w - 0.013), 0.134, -2.313, 0.036, 0.202, 4.364)
    k.box(mahogany, s * (w - 0.025), 2.4, -2.313, 0.039, 0.068, 4.364)
    k.box(brass, s * (w - 0.047), 2.36, -2.313, 0.009, 0.015, 4.364)
  }
  if (c.kind === 'pressing') pressRoom(k, block, w)
  else if (c.kind === 'servants') smallSaloon(k, block, w)
  else serviceCabin(c, k, block, w)
  return true
}
