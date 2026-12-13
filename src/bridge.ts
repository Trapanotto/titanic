import { deckWindow } from './deckWindows.ts'
import * as T from 'three'
import { Craft, pi, half, sides, dayglass, lit, light, cream, coal, type Tick } from './craft.ts'
import { company } from './company.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { enamel, cover, windlass, winch } from './yard.ts'
import { chart, log, canvasPanel, fixes, plot } from './bridgeFaces.ts'
import { watch, type Station } from './bridgeWatch.ts'
import { bridgeFlank, whistles } from './bridgeSignals.ts'
import { ebony, golden, honey, glazing, instruments, navigatingHelm } from './bridgeInstruments.ts'

const timber = '20',
  casework = '1',
  wall = 0xe8e2d6,
  rail = 0x5c3522
const sheet = new T.PlaneGeometry(),
  newDial = new T.CircleGeometry(1, 32)
// The bridge overlooks the actual geometry of the well and forecastle.
// The background alone uses the water/sky ray shader shared with the ship.
function lookout(k: Craft) {
  for (const s of sides) {
    k.box(dayglass, 0, 0, s * 83, 166, 166, 0.061)
    k.box(dayglass, s * 83, 0, 0, 0.061, 166, 166)
    k.box(dayglass, 0, s * 83, 0, 166, 0.061, 166)
  }
  k.box('10/5/5', 0, -6.431, -7.576, 26, 0.392, 10.78)
  k.box('16/6/1', 0, -7.441, -22.346, 22.45, 2.681, 0.188)
  for (const s of sides) {
    k.box(cream, s * 11.023, -7.467, -17.647, 0.173, 2.752, 9.28)
    for (let i = 0; i < 12; i++) k.tube(cream, s * 11.017, -5.635, -12.901 - i * 0.841, 0.032, 1.072)
    for (const h of [-5.122, -5.436]) k.rod(cream, [s * 11.017, h, -12.92], [s * 11.017, h, -22.285], 0.032)
    for (let i = 0; i < 17; i++)
      k.box(timber, s * 8, -6.08 + i * 0.366, -7.334 + i * 0.302, 1.173, 0.127, 0.328)
    for (const j of sides)
      k.rod(cream, [s * 8 + j * 0.62, -5.09, -7.33], [s * 8 + j * 0.62, 1.041, -2.21], 0.046)
  }
  k.box('10/5/5', 0, -9.27, -17.868, 24.26, 0.188, 10.219)
  for (let i = 0; i < 22; i++) {
    const z = -23.116 - i * 1.786,
      w = Math.max(0.31, 11.14 - i * 0.474),
      y = -6.165 + 0.074 * i
    k.box('10/6/1', 0, y - 0.184, z, w * 2, 0.373, 1.81)
    for (const s of sides) {
      k.box(cream, s * (w - 0.1), y + 0.356, z, 0.104, 1.001, 1.982, -s * 0.259)
      k.tube(cream, s * (w - 0.1), y + 0.598, z, 0.037, 1.197, 1, 8)
      k.rod(cream, [s * (w + 0.137), y + 1.099, z + 0.896], [s * (w - 0.337), y + 1.175, z - 0.896], 0.045)
    }
  }
  for (const s of sides) {
    for (const i of [0, 1]) {
      k.tube(cream, s * 5, -4.71, -7.839 - i * 3.33, 0.561, 3.17)
      k.tube(cream, s * 5, -2.824, -7.839 - i * 3.33, 0.624, 0.874, 1.29)
      k.tube(ebony, s * 5, -2.381, -7.839 - i * 3.33, 0.729, 0.03)
    }
    for (const z of [-7.95, -11.08, -22.43, -28.742])
      k.rod(coal, [s * 10.79, -5.94, z], [0, 27.38, -15.036], 0.024)
    for (let i = 0; i < 11; i++) {
      k.tube(cream, s * 12.672, -5.694, -2.47 - i, 0.046, 1.125)
      k.tube(cream, s * 9.04, -0.56, i * 2.53 + 4.231, 0.144, 3.889)
      k.box('16', s * 7.681, 0.513, i * 2.53 + 5.114, 0.221, 4.046, 2.54)
      deckWindow(k, s * 7.792, 1.382, i * 2.53 + 5.114, s * half)
    }
    for (const h of [-5.204, -5.558, -5.903])
      k.rod(cream, [s * 12.676, h, -12.647], [s * 12.676, h, -2.198], 0.03)
    windlass(k, s * 3.115, -5.337, -42.817)
    winch(k, s * 4.872, -5.968, -28.31)
  }
  cover(k, 0, -5.923, -31.7)
  cover(k, 0, -6.208, -6.098)
  k.rod(timber, [0, -8.736, -19.074], [0, 29.251, -14.628], 0.316, 20)
  k.rod(ebony, [-5, 27.305, -14.921], [5, 27.305, -14.921], 0.148)
  k.tube(cream, 0, 11.646, -16.611, 1.14, 1.414, 1, 28)
  k.tube(rail, 0, 12.357, -16.611, 1.181, 0.125, 1, 28)
  for (let i = 0; i < 8; i++) k.tube(ebony, 0, -5.3 + i * 3.665, -18.676 + i * 0.429, 0.328, 0.082, 1, 20)
}
function casement(k: Craft, x: number, z: number, w: number, H: number, index?: number) {
  const sash = w * 0.766
  k.box(wall, x, 0.617, z, w, 1.234, 0.127)
  k.box(wall, x, H - 0.337, z, w, 0.674, 0.127)
  for (const s of sides) {
    k.box(wall, x + (s * (w + sash)) / 4, 1.728, z, (w - sash) * 0.5, 1.018, 0.127)
    k.box(timber, x + (s * sash) / 2, 1.729, z + 0.062, 0.048, 1.041, 0.072)
    k.box(golden, x + s * (sash / 2 - 0.028), 1.729, z + 0.073, 0.01, 0.993, 0.029)
    for (const y of [1.321, 1.717, 2.149])
      k.ball(honey, x + s * (sash / 2 + 0.064), y, z + 0.073, 0.012, 0.012, 0.008)
    k.box(timber, x, 1.729 + s * 0.493, z + 0.05, sash, 0.042, 0.068)
  }
  if (index !== 0 && Math.abs(index ?? 1) !== 3) k.box(glazing, x, 1.728, z + 0.033, sash, 0.975, 0.014)
  k.box(timber, x, 1.207, z + 0.058, w, 0.061, 0.168)
  k.box(golden, x, 1.238, z + 0.106, w, 0.008, 0.019)
  k.box(rail, x, 2.28, z + 0.066, w, 0.066, 0.088)
  k.box(timber, x, 0.059, z + 0.072, w, 0.116, 0.093)
  if (index === undefined) {
    // Painted tongue-and-groove boards in the wing cabs. Only the central
    // enclosure stows the large storm panels under its forward lights.
    for (let j = 0; j < 7; j++) k.box(0xcac0ae, x + ((j - 3) * w) / 7, 0.64, z + 0.063, 0.004, 1.06, 0.006)
    return
  }
  // Slide channels, turned stops and keepers on the opening lights.
  for (const q of sides) {
    const a = x + (q * sash) / 2
    k.box(honey, a, 1.73, z + 0.101, 0.017, 0.959, 0.006)
    k.box(golden, a, 1.349, z + 0.11, 0.044, 0.097, 0.018)
    k.rod(honey, [a, 1.344, z + 0.117], [a - q * 0.053, 1.306, z + 0.137], 0.009)
    k.tube(ebony, a - q * 0.054, 1.306, z + 0.142, 0.012, 0.026, 1, 8, 0, half)
    for (const j of sides) {
      k.tube(ebony, a, 1.35 + j * 0.035, z + 0.121, 0.004, 0.005, 1, 8, 0, half)
      k.box('1', x + q * 0.353, 0.59 + j * 0.247, z + 0.131, 0.028, 0.502, 0.021)
      k.box(honey, x + q * 0.218, 0.59 + j * 0.447, z + 0.137, 0.018, 0.043, 0.015)
    }
  }
  k.box(rail, x, 1.124, z + 0.103, w, 0.047, 0.051)
  k.shade(x, z + 0.171, 2.419, 0.732)
  // Lower shutters have lifting handles and round inspection lights.
  k.box(casework, x, 0.593, z + 0.083, 0.788, 1.014, 0.045)
  k.box('1', x, 0.59, z + 0.114, 0.702, 0.923, 0.024)
  if (index !== 1) {
    k.tube(golden, x, 0.588, z + 0.133, 0.157, 0.031, 1, 32, 0, half)
    k.tube(ebony, x, 0.588, z + 0.151, 0.137, 0.011, 1, 32, 0, half)
    k.tube(cream, x, 0.588, z + 0.158, 0.124, 0.004, 1, 32, 0, half)
    k.put(newDial, glazing, [x, 0.588, z + 0.163], [0.124, 0.124, 1])
    k.ring(honey, x, 0.588, z + 0.17, 0.148, 0.009)
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6
      k.tube(
        honey,
        x + 0.143 * Math.sin(a),
        0.588 + 0.143 * Math.cos(a),
        z + 0.157,
        0.006,
        0.008,
        1,
        6,
        0,
        half,
      )
    }
  }
  for (const s of sides) {
    const X = x + s * 0.397
    k.rod(golden, [X, 0.546, z + 0.198], [X, 0.691, z + 0.198], 0.012)
    for (const h of [0.548, 0.69]) k.rod(golden, [X, h, z + 0.097], [X, h, z + 0.198], 0.016)
    for (const y of [0.169, 0.992]) k.box(honey, x + s * 0.327, y, z + 0.136, 0.108, 0.049, 0.021)
  }
}
function railings(k: Craft, w: number, h: number) {
  for (const s of sides) {
    const local = new Craft()
    local.box(wall, 0, 0.477, 0, w, 0.954, 0.093)
    local.box(timber, 0, 1.015, 0.007, w, 0.124, 0.168)
    for (const y of [0.102, 0.881]) local.box(cream, 0, y, 0.063, w, 0.071, 0.069)
    const n = Math.ceil(w / 0.922)
    for (let j = 0; j < n; j++) {
      const x = ((j + 0.5) * w) / n - w * 0.5
      local.box(cream, x, 0.472, 0.075, 0.041, 0.93, 0.102)
      for (const y of [0.18, 0.321, 0.649, 0.793]) local.ball(0xd5c8ae, x, y, 0.132, 0.014)
    }
    k.merge(local, 0, 0, s * h, s > 0 ? pi : 0)
  }
}
function wings(k: Craft, f: Floor, W: number, L: number, H: number) {
  for (const s of sides) {
    const a = new Craft(),
      front = 6.191
    railings(a, front, L)
    for (let j = 1; j < 49; j++)
      for (const t of sides)
        a.box(0xcac0ae, (j / 49 - 0.5) * front, 0.485, t * (L - 0.047), 0.006, 0.767, 0.003)
    k.merge(a, s * 7.769, 0, 0)
    // Open air between the shelter and corner cabs. Unobstructed side views.
    const mid = 10.864,
      span = W - mid
    for (const t of sides)
      for (let j = 0; j < 3; j++) {
        const b = new Craft()
        casement(b, 0, 0, span / 3, H)
        k.merge(b, s * (mid + ((j + 0.5) * span) / 3), 0, t * L, t < 0 ? 0 : pi)
      }
    for (let i = -2; i <= 2; i++) {
      const b = new Craft()
      casement(b, 0, 0, L * 0.4, H)
      k.merge(b, s * W, 0, i * L * 0.4, -s * half)
    }
    k.box(cream, s * (mid + span * 0.5), H + 0.042, 0, span + 0.34, 0.125, 2 * L + 0.224)
    for (const t of sides) {
      k.box(wall, s * mid, 1.413, t * 1.734, 0.137, 2.866, 0.791)
      k.box(timber, s * mid, 1.318, t * 1.374, 0.169, 2.638, 0.096)
      f.add(s * mid, t * 1.734, 0.161, 0.784)
    }
    k.box(wall, s * mid, H - 0.267, 0, 0.141, 0.564, 2 * L)
    for (const t of sides) {
      k.rod(
        ebony,
        [s * (mid - 0.073), H - 0.334, t * 1.813],
        [s * (mid - 0.073), H - 0.334, t * 0.623],
        0.021,
      )
      k.shade(s * mid, t * 1.734, 0.642)
    }
  }
}
function chartDesk(k: Craft, f: Floor, x: number, z: number) {
  const a = new Craft()
  a.box(timber, 0, 0.501, -0.053, 1.965, 0.974, 0.686)
  for (const s of sides) {
    a.box(casework, s * 0.485, 0.497, 0.303, 0.948, 0.872, 0.036)
    for (let j = 0; j < 4; j++) {
      const y = 0.192 + j * 0.201
      a.box('0', s * 0.485, y, 0.335, 0.868, 0.174, 0.037)
      a.box(golden, s * 0.485, y, 0.358, 0.164, 0.071, 0.013)
      a.ring(honey, s * 0.485, y - 0.024, 0.376, 0.032, 0.006)
      for (const d of sides) a.ball(golden, s * 0.485 + d * 0.067, y, 0.369, 0.008)
    }
  }
  a.box(casework, 0, 0.098, 0.338, 1.964, 0.141, 0.069)
  a.box(timber, 0, 1.008, 0, 2.094, 0.081, 0.884)
  for (const s of sides) a.box(rail, s * 1.018, 1.074, 0, 0.057, 0.052, 0.871)
  a.box(rail, 0, 1.071, -0.406, 2.094, 0.058, 0.058)
  a.put(sheet, chart(), [-0.159, 1.051, 0.009], [1.162, 0.738, 1], [-half, 0.024, 0])
  a.put(sheet, log(), [0.714, 1.052, 0.117], [0.275, 0.36, 1], [-half, -0.116, 0])
  a.box(ebony, 0.743, 1.061, 0.153, 0.017, 0.018, 0.176, 0.373)
  for (const x of [-0.661, -0.588]) {
    a.box('0', x, 1.063, 0.061, 0.052, 0.016, 0.422, -0.32)
    for (const d of sides) a.tube(golden, x + d * 0.04, 1.078, 0.061 - d * 0.122, 0.008, 0.015, 1, 8)
  }
  for (const s of sides) a.rod(golden, [0.344, 1.058, -0.19], [0.31 + s * 0.063, 1.058, 0.018], 0.006)
  a.tube(golden, 0.34, 1.061, -0.189, 0.018, 0.018)
  a.tube(ebony, 0.929, 1.088, -0.242, 0.051, 0.074)
  a.rod(golden, [0.929, 1.087, -0.248], [0.872, 1.288, -0.296], 0.007)
  // Shaded chart light and a row of rolled charts.
  a.tube(golden, -0.874, 1.089, -0.268, 0.083, 0.073)
  a.tube(golden, -0.874, 1.316, -0.268, 0.022, 0.408)
  a.rod(golden, [-0.874, 1.519, -0.268], [-0.592, 1.519, -0.202], 0.017)
  a.tube(0x225442, -0.578, 1.484, -0.189, 0.129, 0.119, 0.491, 24)
  a.ball(light, -0.578, 1.418, -0.189, 0.072, 0.032, 0.072)
  for (let j = 0; j < 3; j++) {
    const X = -0.948 + j * 0.059
    a.tube(0xdec9a6, X, 1.081, 0.051, 0.029, 0.601, 1, 16, 0, half)
    for (const t of sides) a.tube(honey, X, 1.081, 0.051 + t * 0.187, 0.03, 0.014, 1, 16, 0, half)
  }
  a.shade(0, 0, 2.935, 1.562)
  k.merge(a, x, 0, z, pi)
  f.add(x, z, 2.057, 0.852)
}
function chartReader(root: T.Group, ticks: Tick[], stations: Station[], x: number, z: number) {
  const chartFrame = new T.Group()
  chartFrame.position.set(x + 0.159, 1.051, z - 0.009)
  chartFrame.rotation.y = pi + 0.024
  root.add(chartFrame)
  const marker = new T.Group(),
    ring = new Craft()
  marker.name = 'Mittagsposition'
  chartFrame.add(marker)
  ring.ring(golden, 0, 0.005, 0, 0.044, 0.005, half)
  ring.put(newDial, glazing, [0, 0.006, 0], [0.043, 0.043, 1], [-half, 0, 0])
  ring.rod(honey, [0, 0.006, 0.044], [0.034, 0.006, 0.093], 0.006)
  ring.rod(timber, [0.034, 0.009, 0.093], [0.075, 0.009, 0.152], 0.009)
  ring.bake(marker)
  const points = fixes.map(({ west, north }) => {
    const p = plot(west, north)
    return new T.Vector3((p.x / 1536 - 0.5) * 1.162, 0, (p.y / 960 - 0.5) * 0.738)
  })
  let selected = -1
  marker.position.set(-0.027, 0, 0.129)
  stations.push({
    kind: 'plot',
    x,
    z,
    reach: 1.855,
    prompt: () =>
      selected < 0
        ? 'Mittagspositionen verfolgen'
        : fixes[selected].day + '. April · ' + fixes[selected].run + ' Seemeilen',
    engage(audio) {
      selected = (selected + 1) % fixes.length
      audio.tone(715, 177, 0.067, 0.37, true)
    },
  })
  ticks.push((_, dt) => {
    if (selected >= 0) marker.position.lerp(points[selected], 1 - Math.exp(-dt * 7))
  })
}
function lining(k: Craft, f: Floor, H: number, L: number) {
  // Rear windows look into the wheelhouse. The telemotor and dedicated
  // telephone sets are visible through the panes from the chart desks.
  k.box('10/6/2', 0, -0.072, L + 1.71, 9.372, 0.144, 3.47)
  k.box('16/4/2', 0, 1.443, L + 3.42, 9.351, 2.903, 0.103)
  k.box(wall, 0, H, L + 1.708, 9.363, 0.127, 3.45)
  k.tube(ebony, 0, 0.681, L + 1.808, 0.183, 1.368)
  k.tube(golden, 0, 1.07, L + 1.801, 0.244, 0.28, 1, 32, 0, half)
  k.ring(timber, 0, 1.08, L + 2.116, 0.492, 0.043)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    k.rod(timber, [0, 1.08, L + 2.116], [0.661 * Math.sin(a), 1.08 + 0.661 * Math.cos(a), L + 2.116], 0.024)
  }
  k.tube(timber, 0, 0.684, L + 0.831, 0.22, 1.36, 1, 24)
  k.tube(golden, 0, 1.477, L + 0.831, 0.25, 0.239, 0.38, 36)
  for (const s of sides) {
    k.box(wall, s * 4.636, H / 2, L + 1.648, 0.142, H, 3.49)
    k.box(timber, s * 4.531, 1.4, L + 1.232, 0.186, 2.82, 0.136)
    const dial = canvasPanel('time' + s, (g) => {
      g.fillStyle = '#feeecb'
      g.fillRect(0, 0, 768, 768)
      g.translate(384, 384)
      g.fillStyle = '#181411'
      for (let i = 0; i < 60; i++) {
        g.fillRect(-4, -355, 8, i % 5 === 0 ? 44 : 19)
        g.rotate(pi / 30)
      }
      g.font = 'bold 69px Georgia'
      for (let j = 1; j <= 12; j++)
        g.fillText(j + '', 256 * Math.sin((j * pi) / 6), -256 * Math.cos((j * pi) / 6))
      for (const u of [s * 0.812, 2.22]) {
        g.rotate(u)
        g.fillRect(-7, -241, 14, 287)
        g.rotate(-u)
      }
    })
    k.tube(ebony, s * 0.732, 2.031, L + 3.309, 0.247, 0.173, 1, 32, 0, half)
    k.ring(golden, s * 0.732, 2.031, L + 3.209, 0.219, 0.017)
    k.put(newDial, dial, [s * 0.732, 2.031, L + 3.211], [0.218, 0.218, 1], [0, pi, 0])
    for (const n of [1, 2]) {
      const x = s * (1.271 + n * 0.548)
      k.box(timber, x, 1.382, L + 3.138, 0.411, 0.681, 0.368)
      k.box(ebony, x, 1.421, L + 2.936, 0.328, 0.516, 0.041)
      for (const v of sides) {
        k.tube(honey, x + v * 0.086, 1.556, L + 2.899, 0.069, 0.041, 1, 20, 0, half)
        k.ball(golden, x + v * 0.086, 1.556, L + 2.864, 0.052, 0.052, 0.024)
        k.ball(ebony, x - 0.213, 1.353 + v * 0.152, L + 2.855, 0.067)
      }
      k.tube(honey, x - 0.213, 1.353, L + 2.855, 0.023, 0.307)
      k.tube(ebony, x, 1.29, L + 2.852, 0.091, 0.133, 1, 20, 0, half)
    }
  }

  // Two chart stations flanking the central passage. The after face of the
  // wheelhouse is the limit of the playable 14-foot-deep floor.
  for (const s of sides) {
    const w = 4.125
    k.box('16/3/2', s * 2.616, 0.561, L + 0.041, w, 1.122, 0.14)
    k.box(wall, s * 2.616, 2.596, L + 0.041, w, 0.693, 0.14)
    for (let i = 0; i < 5; i++) {
      const x = s * (0.978 + 0.819 * i)
      for (const d of sides) {
        k.box(timber, x + d * 0.379, 1.709, L - 0.044, 0.065, 1.164, 0.093)
        k.box(wall, x + d * 0.401, 1.709, L + 0.033, 0.046, 1.16, 0.109)
        k.box(timber, x, 1.709 + d * 0.552, L - 0.044, 0.761, 0.068, 0.093)
      }
      k.box(glazing, x, 1.709, L - 0.082, 0.698, 1.064, 0.021)
      k.box(cream, x, 1.829, L - 0.118, 0.692, 0.037, 0.044)
      k.box(cream, x, 1.71, L - 0.117, 0.031, 1.054, 0.043)
      k.box(timber, x, 1.132, L - 0.087, 0.818, 0.087, 0.164)
      k.box('0', x, 0.549, L - 0.072, 0.748, 0.928, 0.082)
    }
    k.box(timber, s * 0.614, 1.057, L - 0.067, 0.124, 2.115, 0.135)
    k.box(golden, s * 0.584, 1.037, L - 0.145, 0.014, 2.074, 0.024)
    k.box(timber, s * 0.281, 1.023, L - 0.058, 0.546, 2.037, 0.108)
    for (const y of [0.538, 1.518]) {
      k.box('1', s * 0.28, y, L - 0.121, 0.438, 0.792, 0.035)
      k.box('0', s * 0.28, y, L - 0.151, 0.378, 0.728, 0.022)
      k.box(golden, s * 0.28, y - 0.365, L - 0.165, 0.372, 0.012, 0.016)
    }
    k.box(honey, s * 0.113, 1.014, L - 0.165, 0.052, 0.159, 0.026)
    k.ball(golden, s * 0.113, 1.026, L - 0.206, 0.032)
    chartDesk(k, f, s * 2.579, L - 0.566)
    for (const t of sides) {
      k.box(cream, s * 4.692, H / 2, t * (L - 0.207), 0.143, H, 0.414)
      k.box(timber, s * 4.692, 1.211, t * (L - 0.437), 0.141, 2.422, 0.044)
    }
    k.box(wall, s * 4.695, H - 0.269, 0, 0.144, 0.538, 2 * L)
    for (const z of [-1.441, 1.344]) {
      k.rod(cream, [s * 4.683, 2.325, z], [s * 4.683, 2.683, z * 0.643], 0.028)
    }
  }
  k.box(wall, 0, 2.47, L + 0.041, 1.15, 0.875, 0.127)
  k.box(timber, 0, 2.095, L - 0.06, 1.35, 0.123, 0.179)
  k.box(enamel('PASSAGE'), 0, 2.267, L - 0.083, 0.783, 0.151, 0.063)
}

export function bridge(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  // Leave the swing arc of the passage door behind the observer.
  f.spawn = { x: 0, z: 1.017, yaw: 0, pitch: -0.27 }
  k.box('10/14/2', 0, -0.103, 0, 2 * W, 0.206, 2 * L)
  k.box('16/6/3', 0, H + 0.072, 0, 9.565, 0.145, 2 * L + 0.242)
  for (let j = -4; j <= 4; j++) {
    casement(k, j * 1.034, -L, 1.034, H, j)
    k.box(cream, j * 1.034, H - 0.084, 0, 0.071, 0.165, L * 2)
    k.box(cream, j * 1.034, H - 0.165, 0, 0.156, 0.025, L * 2)
  }
  for (const z of [-1.726, 1.264]) {
    k.box(cream, 0, H - 0.098, z, 9.444, 0.196, 0.108)
    k.rod(honey, [-4.655, H - 0.219, z], [4.655, H - 0.219, z], 0.017)
    for (let s = -4; s <= 4; s += 2) k.tube(cream, s, H - 0.166, z, 0.027, 0.151)
  }
  lookout(k)
  wings(k, f, W, L, H)
  lining(k, f, H, L)
  const controls: Station[] = []
  instruments(k, f, root, ticks, controls)
  navigatingHelm(k, f, root, ticks)
  whistles(k, root, ticks, controls, -0.512, -L + 0.209)
  for (const s of sides) {
    bridgeFlank(k, f, root, ticks, controls, s, L, H)
    chartReader(root, ticks, controls, s * 2.579, L - 0.566)
  }
  watch(root, controls)
  const lightWell: T.PointLight[] = []
  for (const s of sides) {
    for (const x of [2.693, 7.714, 12.071]) {
      const A = s * x
      if (x !== 7.714) {
        k.tube(golden, A, H - 0.129, 0.739, 0.129, 0.141)
        k.ball(light, A, H - 0.251, 0.739, 0.088, 0.111, 0.088)
        k.ring(honey, A, H - 0.283, 0.739, 0.091, 0.008, half)
      }
      lightWell.push(lit(root, A, 2.552, -0.346, 6.637, 6.766, 0xf3f7ff))
    }
  }
  ticks.push(() => {
    const night = dayglass.uniforms.night.value
    for (const l of lightWell) {
      l.color.setHex(night ? 0xff9c55 : 0xf4f7ff)
      l.intensity = night ? 0.612 : 4.271
    }
  })
  const who = company(root, ticks, undefined, f)
  who(3.541, 0.191, 'officer', pi + 0.34)
  who(-6.258, 0.194, 'officer', half, 2.14)
  who(11.819, 0.591, 'officer', pi - 0.696)
}
