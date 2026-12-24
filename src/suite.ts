import { border } from './joinery.ts'
import { panels } from './ceilings.ts'
import { finish, Craft, half, pi, brass, cream, light, sides } from './craft.ts'
import {
  apartments,
  aft,
  aisle,
  fore,
  turnAft,
  turnFore,
  inboard,
  porch,
  parlour,
  service,
  walkline,
  shell,
  boundaries,
} from './parlours.ts'
import { chandelier } from './furniture.ts'
import type { Floor } from './walk.ts'
import { privateDeck } from './gallery.ts'
import { saloon, bedroom, dressing } from './suiteFurniture.ts'

// The public corridor bends inboard around the full-depth apartments.
export function suiteCorridor(k: Craft, s: number) {
  const span = turnFore - turnAft,
    centre = (turnAft + turnFore) / 2
  function partition(x: number, z: number, width: number, yaw = 0) {
    const a = new Craft()
    const panels = Math.max(1, Math.round(width / 1.25))
    a.box('3/' + panels + '/1', 0, 1.276, 0, width, 2.56, 0.105)
    for (const [y, h] of [
      [0.1, 0.18],
      [0.82, 0.045],
      [2.39, 0.14],
    ])
      a.box('0', 0, y, 0, width, h, 0.174)
    for (let i = 0; i <= panels; i++) a.box(cream, (i / panels - 0.5) * width, 1.27, 0, 0.077, 2.54, 0.164)
    k.merge(a, x, 0, s * z, yaw)
  }
  partition(centre, 1.46, span)
  partition(turnAft, 3.13, 3.34, half)
  for (const [l, r] of [
    [turnAft, aft],
    [fore, turnFore],
  ]) {
    const x = (l + r) / 2
    if (l === turnAft) partition(x, 7.2, r - l)
    partition(l === turnAft ? r : l, (7.2 + inboard) / 2, 7.2 - inboard, half)
    k.box('8/3/1', x, -0.05, s * 5.53, r - l, 0.1, 3.34)
    k.box(panels(r - l, 3.34), x, 2.603, s * 5.53, r - l, 0.116, 3.34)
    k.tube(brass, x, 2.46, s * 5.6, 0.149, 0.16)
    k.ball(light, x, 2.334, s * 5.6, 0.144, 0.115, 0.144)
  }
  partition(service, inboard, 3.36)
  k.box('8/18/1', centre, -0.05, s * aisle, span, 0.1, 2.4)
  k.box(panels(span, 2.4, 2), centre, 2.603, s * aisle, span, 0.116, 2.4)
  for (const side of sides) k.box(brass, centre, 0.009, s * aisle + 0.934 * side, span, 0.018, 0.025)
  for (let i = 0; i < 6; i++) {
    const x = turnAft + ((i + 0.5) * span) / 6
    k.tube(brass, x, 2.46, s * aisle, 0.151, 0.164)
    k.ball(light, x, 2.334, s * aisle, 0.144, 0.115, 0.144)
  }
}
const sage = 0x99ae99
function panel(k: Craft, x: number, z: number, yaw: number, width: number, style: number) {
  const a = new Craft(),
    dark = style === 52 || style === 53 || style >= 55
  const rail = dark ? '20' : cream
  const color = style === 51 ? sage : style === 54 ? 0xf6ead3 : dark ? '0' : '3'
  const n = Math.ceil(width / 1.24)
  for (let j = 0; j < n; j++) {
    const w = width / n,
      u = -width / 2 + (j + 0.5) * w
    a.box(color, u, 1.259, 0, w, 2.518, 0.036)
    a.box(dark ? '2' : '3', u, 0.447, 0.025, w - 0.082, 0.509, 0.026)
    if (![51, 54].includes(style))
      a.box(style >= 55 ? '29' : dark ? '2' : '29', u, 1.548, 0.032, w - 0.117, 1.398, 0.033)
    for (const [y, h] of [
      [0.441, 0.526],
      [1.544, 1.418],
    ]) {
      border(a, u, y, 0.051, w - 0.128, h, rail, 0.042)
      border(a, u, y, 0.064, w - 0.176, h - 0.047, brass, 0.012)
    }
    if (style === 51 || style === 54) {
      for (const q of sides) {
        const dx = q * (w / 2 - 0.157)
        a.ring(brass, u + dx, 2.074, 0.073, 0.046, 0.009)
        a.ball(brass, u + dx, 2.074, 0.071, 0.03, 0.03, 0.012)
        a.ball(brass, u + dx, 1.983, 0.073, 0.016, 0.062, 0.012)
      }
      const arc = (i: number): [number, number, number] => [
        u + (i / 16 - 0.5) * (w - 0.312),
        2.07 - 0.155 * Math.sin((pi * i) / 16),
        0.061,
      ]
      for (let j = 1; j <= 16; j++) {
        a.rod(brass, arc(j - 1), arc(j), 0.008, 6)
        a.ball(brass, ...arc(j), 0.013, 0.019, 0.01)
      }
      a.ring(brass, u, 1.525, 0.048, 0.154, 0.012)
      for (let i = 0; i < 8; i++) a.box(brass, u, 1.525, 0.053, 0.018, 0.211, 0.017, 0, 0, (i * pi) / 8)
    }
    a.box(rail, u + w / 2 - 0.022, 1.286, 0.042, 0.059, 2.41, 0.08)
  }
  for (const [y, h, d] of [
    [0.091, 0.153, 0.088],
    [0.745, 0.08, 0.089],
    [0.804, 0.017, 0.101],
    [2.327, 0.052, 0.089],
    [2.42, 0.112, 0.113],
    [2.498, 0.05, 0.153],
  ])
    a.box(h === 0.017 ? brass : rail, 0, y, d * 0.5, width, h, d)
  a.box(dark ? '22/2/.25' : '3/2/.24', 0, 2.386, 0.071, width, 0.087, 0.052)
  k.merge(a, x, 0, z, yaw)
}
function opening(k: Craft, x: number, z: number, width: number, yaw = 0) {
  const a = new Craft()
  a.box('1', 0, 2.341, 0, width + 0.12, 0.458, 0.132)
  a.box(brass, 0, 0.011, 0, width, 0.022, 0.187)
  for (const q of sides) {
    a.box('20', (q * width) / 2, 1.089, 0, 0.079, 2.178, 0.186)
    a.box(brass, q * (width / 2 + 0.034), 1.056, 0, 0.014, 2.112, 0.206)
    a.box('20', 0, 2.131, 0.078 * q, width + 0.164, 0.127, 0.091)
    a.box(brass, 0, 2.204, 0.092 * q, width + 0.198, 0.018, 0.089)
  }
  k.merge(a, x, 0, z, yaw)
}
export function suiteInterior(k: Craft, s: number, off: Set<string>, taps: Set<string>, floor?: Floor) {
  const list = apartments(s),
    yaw = s === 1 ? 0 : pi
  const unlit = finish(cream)
  const block = (x: number, z: number, w: number, d: number) => floor?.add(x, s * z, w, d)
  // Independent floors and lighting for the spaces connected by the same shell.
  for (const c of list) {
    const z = c.z + (s * c.depth!) / 2,
      gallery = c.area === 'gallery'
    const carpet =
      c.number === 51 ? '9/3/4' : c.number === 52 ? '8/3/4' : c.number === 53 ? '8/4/5' : '30/3/4'
    k.box(gallery ? '10/10/3' : c.number ? carpet : '11/2/2', c.x, -0.051, z, c.w, 0.104, c.depth!)
    k.box(gallery ? '32/9/2' : panels(c.w, c.depth!, 1.4), c.x, 2.603, z, c.w, 0.116, c.depth!)
    if (gallery) continue
    const on = !off.has(c.key)
    if (c.number) {
      const room = new Craft()
      chandelier(room, 0, 2.523, 0, 0.567)
      if (!on) for (const bin of room.bins.values()) if (bin.material === light) bin.material = unlit
      k.merge(room, c.x, 0, z)
      for (const q of sides) {
        const l = c.x + (q * c.w) / 2
        // Two decorated wall faces on each partition.
        const solid = l < aft + 0.01 || l > fore - 0.01
        const runs = solid
          ? [[inboard, porch]]
          : [
              [inboard, walkline - 0.5],
              [walkline + 0.5, porch],
            ]
        for (const [a, b] of runs) panel(k, l - q * 0.041, (s * (a + b)) / 2, -q * half, b - a, c.number)
        const span = c.w / 2 - 0.62
        panel(k, c.x + q * (0.62 + span / 2), c.z + s * 0.06, yaw, span, c.number)
        k.box('1', c.x + q * 0.599, 1.064, c.z + s * 0.101, 0.108, 2.13, 0.164)
        for (const edge of [0.173, 0.211]) {
          k.box(brass, c.x + q * (c.w / 2 - edge), 0.006, z, 0.011, 0.009, c.depth! - 0.277)
          k.box(brass, c.x, 0.006, z + q * (c.depth! / 2 - edge), c.w - 0.33, 0.009, 0.011)
        }
      }
      k.box('3', c.x, 2.302, c.z + s * 0.082, 1.297, 0.467, 0.092)
      k.box('20', c.x, 2.123, c.z + s * 0.131, 1.394, 0.136, 0.11)
      if (c.area === 'salon') saloon(k, s, c.x, block)
      else bedroom(k, s, c.x, c.number, block)
    } else {
      k.tube(brass, c.x, 2.457, z, 0.095, 0.163)
      k.ball(on ? light : cream, c.x, 2.352, z, 0.116, 0.098, 0.116)
    }
  }
  for (const x of boundaries.slice(1, -1)) opening(k, x, s * walkline, 1, half)
  for (const x of [12.16, service, 14.42]) opening(k, x, s * 5.72, 0.85)
  opening(k, service, s * 6.98, 0.97)
  opening(k, parlour, s * porch, 1.38)
  k.box(cream, aft, 1.27, (s * (porch + shell)) / 2, 0.106, 2.54, shell - porch)
  for (const [a, b] of [
    [porch, 10.93],
    [12.44, shell],
  ])
    k.box(cream, fore, 1.27, (s * (a + b)) / 2, 0.106, 2.54, b - a)
  opening(k, fore, s * 11.685, 1.51, half)
  for (const [x, a, b, dir] of [
    [fore, 7.2, 10.93, 1],
    [fore, 12.44, shell, 1],
    [turnFore, 7.2, shell, -1],
  ]) {
    panel(k, x + 0.039 * dir, (s * (a + b)) / 2, dir * half, b - a, 56)
  }
  panel(k, 24, s * (shell - 0.031), yaw + pi, 2, 56)
  for (const q of sides) {
    const x = 24 + q * 0.884
    for (const y of [0.23, 0.829]) k.rod('20', [x, y, 7.56 * s], [x, y, 13.81 * s], 0.033)
    k.tube(brass, x, 2.305, 8.64 * s, 0.08, 0.381)
    k.ball(light, x, 2.134, 8.64 * s, 0.093, 0.123, 0.093)
  }
  k.box('31', 24.817, 1.566, s * 11.685, 0.048, 0.942, 1.242)
  k.box('35', 24.786, 1.566, s * 11.685, 0.026, 0.837, 1.151)
  k.box(brass, 24, 0.012, s * 13.286, 1.581, 0.021, 0.046)
  for (const x of [11.61, 14.97]) {
    for (const [l, r] of [
      [inboard, 5.85],
      [6.85, porch],
    ])
      k.box('3', x, 1.27, (s * (l + r)) / 2, 0.111, 2.54, r - l)
  }
  for (const x of [12.71, 13.87]) k.box('32', x, 1.27, s * 4.79, 0.1, 2.54, 1.86)
  for (const x of [11.61, 12.71, 13.87, 14.97]) k.box('3', x, 1.27, s * 5.72, 0.289, 2.54, 0.105)
  for (const q of sides) k.box('3', service + q * 1.0825, 1.27, s * 6.98, 1.195, 2.54, 0.114)
  k.box('3/3/1', service, 1.27, s * (inboard + 0.052), 3.36, 2.54, 0.064)
  // Glazed bedroom partitions leave real sight lines into the gallery.
  for (const [l, r] of [
    [aft, 11.61],
    [11.61, 14.97],
    [14.97, 18.82],
    [18.82, 20.22],
    [21.6, fore],
  ]) {
    const w = r - l,
      x = (l + r) / 2
    const plain = l === 11.61
    if (plain) {
      k.box('3/3/1', x, 1.27, s * porch, w, 2.54, 0.126)
      continue
    }
    const frame = new Craft(),
      sw = w > 0.2 + 2 ? 2.08 : 0.87
    frame.box('3/3/1', 0, 0.466, 0, w, 0.932, 0.134)
    frame.box('3', 0, 2.353, 0, w, 0.384, 0.134)
    for (const q of sides) {
      frame.box('3', (q * (w + sw)) / 4, 1.547, 0, (w - sw) / 2, 1.239, 0.142)
      frame.box('20', (q * sw) / 2, 1.551, 0, 0.065, 1.289, 0.172)
      frame.box('0', 0, 1.551 + q * 0.624, 0, sw + 0.174, 0.076, 0.221)
      for (let j = 0; j < 5; j++) {
        const u = q * (sw / 2 + 0.122 - j * 0.055)
        frame.tube(s > 0 ? '26' : '33', u, 1.567, -0.138 - 0.044 * Math.sin(j * 2), 0.049, 1.413, 0.85, 12)
        frame.ring(brass, u, 2.295, -0.128, 0.042, 0.008, 0, half)
      }
      frame.ball(brass, q * (sw / 2 + 0.248), 2.29, -0.127, 0.047)
    }
    frame.rod(brass, [-sw / 2 - 0.25, 2.29, -0.127], [sw / 2 + 0.25, 2.29, -0.127], 0.016)
    if (sw > 1) frame.box('20', 0, 1.55, 0, 0.084, 1.26, 0.16)
    frame.box('20', 0, 1.815, 0, sw, 0.045, 0.171)
    frame.box(brass, 0, 1.786, 0, sw, 0.013, 0.162)
    k.merge(frame, x, 0, s * porch, yaw)
  }
  const bath = list.find((c) => c.area === 'bath')!
  dressing(k, s, block, taps.has(bath.key))
  privateDeck(k, s, block, !off.has(list.find((c) => c.area === 'gallery')!.key))
}
