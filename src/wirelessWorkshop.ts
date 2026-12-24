import * as T from 'three'
import { Craft, brass, cream, dark, half, light, pi, sides, type Finish, type XYZ } from './craft.ts'
import { enamel } from './yard.ts'

export const bronze = new T.MeshStandardMaterial({ color: 0xb57031, roughness: 0.32, metalness: 0.69 })
export const nickel = new T.MeshStandardMaterial({ color: 0xcac9c3, roughness: 0.232, metalness: 0.63 })
export const bakelite = new T.MeshStandardMaterial({ color: 0x242023, roughness: 0.225, metalness: 0.194 })
export const paper = 0xcbc3ab,
  oak = '0',
  walnut = '1',
  rail = 0x4e2a1b,
  ivory = 0xf0e9d8
export const pane = new T.MeshStandardMaterial({
  color: 0xb6c9bd,
  roughness: 0.17,
  transparent: true,
  opacity: 0.116,
  depthWrite: false,
})
export function trim(
  k: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  m: Finish = brass,
  r = 0.017,
  d = 0.028,
) {
  for (const s of sides) {
    k.box(m, x + (s * w) / 2, y, z, r, h + r, d)
    k.box(m, x, y + (s * h) / 2, z, w, r, d)
  }
}
export function wire(k: Craft, m: Finish, a: XYZ, b: XYZ, sag = 0.08, r = 0.004) {
  let prev = a
  for (let j = 1; j <= 13; j++) {
    const t = j / 13
    const p: XYZ = [
      a[0] * (1 - t) + b[0] * t,
      a[1] * (1 - t) + b[1] * t - 4 * sag * t * (1 - t),
      a[2] * (1 - t) + b[2] * t,
    ]
    k.rod(m, prev, p, r, 6)
    prev = p
  }
}
export function clock(k: Craft, x: number, y: number, z: number, scale = 1) {
  const a = new Craft()
  a.tube(rail, 0, 0, 0.027, 0.161, 0.075, 1, 32, 0, half)
  a.tube(cream, 0, 0, 0.069, 0.14, 0.009, 1, 40, 0, half)
  a.ring(brass, 0, 0, 0.077, 0.148, 0.012)
  for (let i = 0; i < 60; i++) {
    const t = (pi * i) / 30
    a.box(
      dark,
      0.127 * Math.sin(t),
      0.127 * Math.cos(t),
      0.075,
      i % 5 ? 0.002 : 0.006,
      i % 5 ? 0.009 : 0.019,
      0.002,
      0,
      0,
      -t,
    )
  }
  a.box(bakelite, -0.033, 0.023, 0.08, 0.011, 0.085, 0.005, 0, 0, 0.963)
  a.box(bakelite, 0.041, 0.044, 0.084, 0.006, 0.134, 0.005, 0, 0, -0.759)
  a.ball(brass, 0, 0, 0.089, 0.009)
  a.box(enamel('SMITH', true), 0, -0.056, 0.077, 0.064, 0.017, 0.003)
  k.merge(a, x, y, z, 0, scale)
}
export function handles(k: Craft, x: number, y: number, z: number, w = 0.107) {
  for (const s of sides) {
    k.tube(brass, x + (s * w) / 2, y, z, 0.019, 0.013, 1, 14, 0, half)
    k.rod(brass, [x + (s * w) / 2, y, z], [x + (s * w) / 2, y, z + 0.028], 0.006)
  }
  k.rod(brass, [x - w * 0.5, y, z + 0.028], [x + w * 0.5, y, z + 0.028], 0.008)
}
export function door(k: Craft, x: number, z: number, H: number, title: string, plain = false) {
  const a = new Craft()
  const post = plain ? cream : oak
  a.box('1', 0, 1.021, 0.051, 1.096, 2.042, 0.086)
  for (const s of sides) {
    a.box(post, s * 0.605, 1.061, 0.078, 0.112, 2.122, 0.134)
    a.box(plain ? 0xc3b698 : rail, s * 0.636, 1.061, 0.155, 0.032, 2.122, 0.037)
    for (const [y, h] of [
      [0.583, 0.828],
      [1.511, 0.754],
    ]) {
      a.box(plain ? oak : '2', s * 0.221, y, 0.106, 0.375, h, 0.027)
      trim(a, s * 0.221, y, 0.126, 0.379, h, rail, 0.034, 0.035)
      trim(a, s * 0.221, y, 0.146, 0.344, h - 0.048, 0xb4834f, 0.009, 0.011)
    }
    for (const h of [0.236, 1.762]) a.tube(brass, -0.541, h, 0.124, 0.015, 0.123)
  }
  a.box(post, 0, 2.089, 0.081, 1.303, 0.099, 0.138)
  a.box(plain ? 0xc3b698 : rail, 0, 2.158, 0.095, 1.418, 0.039, 0.177)
  a.box(enamel(title), 0, Math.min(H - 0.18, 2.313), 0.146, 0.814, 0.171, 0.026)
  a.box(brass, 0.455, 1.031, 0.152, 0.069, 0.215, 0.013)
  a.tube(dark, 0.455, 0.974, 0.162, 0.009, 0.012, 1, 12, 0, half)
  a.box(dark, 0.455, 0.96, 0.167, 0.007, 0.024, 0.006)
  a.tube(brass, 0.455, 1.061, 0.18, 0.019, 0.061, 1, 16, 0, half)
  a.ball(brass, 0.455, 1.061, 0.214, 0.036)
  k.merge(a, x, 0, z, pi)
}
export function pendant(k: Craft, x: number, y: number, z: number, short = false) {
  k.tube(brass, x, y - 0.026, z, 0.116, 0.052, 1.23)
  k.tube(short ? nickel : brass, x, y - 0.096, z, 0.025, 0.114)
  k.tube(brass, x, y - 0.149, z, 0.063, 0.053, 0.51)
  if (short) k.tube(cream, x, y - 0.207, z, 0.182, 0.089, 0.37, 24)
  else {
    k.tube(0xe0cbb0, x, y - 0.23, z, 0.198, 0.117, 0.423, 24)
    k.ring(brass, x, y - 0.291, z, 0.199, 0.009, half)
    for (let i = 0; i < 12; i++) {
      const t = (i * pi) / 6
      k.rod(
        brass,
        [x + 0.092 * Math.sin(t), y - 0.18, z + 0.092 * Math.cos(t)],
        [x + 0.201 * Math.sin(t), y - 0.291, z + 0.201 * Math.cos(t)],
        0.004,
      )
    }
  }
  k.ball(light, x, y - (short ? 0.264 : 0.301), z, 0.087, 0.106, 0.087)
}
export function chair(k: Craft, x: number, z: number, yaw: number, upholstered: boolean, seat = true) {
  const a = new Craft()
  for (const s of sides) {
    for (const t of sides) {
      const u = 0.189 * s,
        v = 0.18 * t
      a.rod(walnut, [u * 1.081, 0.014, v * 1.063], [u, 0.435, v], 0.019)
      a.tube(brass, u * 1.075, 0.019, v * 1.06, 0.021, 0.034)
      a.ball(rail, u, 0.37, v, 0.026)
    }
    a.rod(walnut, [s * 0.191, 0.438, 0.186], [s * 0.195, 0.916, 0.259], 0.021)
    a.ball(walnut, s * 0.195, 0.925, 0.261, 0.028)
    a.rod(rail, [s * 0.195, 0.208, -0.18], [s * 0.195, 0.208, 0.18], 0.014)
  }
  a.box(walnut, 0, 0.417, 0, 0.458, 0.062, 0.449)
  a.box(walnut, 0, 0.898, 0.255, 0.404, 0.066, 0.034, 0, 0.137)
  a.box(walnut, 0, 0.596, 0.213, 0.404, 0.041, 0.031, 0, 0.137)
  if (upholstered) {
    a.box('34', 0, 0.739, 0.23, 0.34, 0.255, 0.065, 0, 0.137)
    a.ball('34', 0, 0.456, 0, 0.251, 0.052, 0.237)
  } else {
    for (let j = -2; j <= 2; j++) a.box(oak, j * 0.062, 0.744, 0.234, 0.031, 0.274, 0.018, 0, 0.153)
    a.ball('25', 0, 0.449, 0, 0.219, 0.021, 0.214)
  }
  a.shade(0, 0, 0.746, 0.712)
  if (seat) a.seats.push({ x: 0, z: 0, yaw: 0, pitch: -0.336 })
  k.merge(a, x, 0, z, yaw)
}
const sheets = new Map<string, T.Material>()
export function form(title: string, header: string, ledger = false) {
  const key = title + header
  if (sheets.has(key)) return sheets.get(key)!
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 684
  const g = c.getContext('2d')!
  g.fillStyle = ledger ? '#f2e4be' : '#fff5df'
  g.fillRect(0, 0, 512, 684)
  g.strokeStyle = '#625443'
  g.strokeRect(19, 22, 474, 638)
  g.font = 'bold 34px Georgia'
  g.fillStyle = ledger ? '#33291d' : '#632421'
  g.textAlign = 'center'
  g.fillText(title, 256, 71, 445)
  g.font = 'bold 15px Georgia'
  g.fillText(header, 256, 108, 428)
  g.fillRect(32, 121, 448, 3)
  g.fillStyle = '#aa9372'
  for (let y = 155; y < 643; y += 27) g.fillRect(37, y, 436, 1)
  for (let x = 0; x < (ledger ? 5 : 1); x++) g.fillRect(82 + x * 87, 123, 1, 521)
  g.font = 'italic 17px Georgia'
  g.fillStyle = '#352d30'
  g.textAlign = 'left'
  const entries = ledger
    ? [
        '1       Steward     ·     B  58                 10s.',
        '2       A. James             C  17       2      6d.',
        '3       S. Weston       ·   A  24       5      6d.',
        '4       Harding            C  63                 9s.',
        '5       Green                B  49       7      3d.',
      ]
    : [
        'No.      184      Via      Cape Race',
        'Date    12 April 1912',
        '',
        'To       E. Spencer, New York',
        '',
        '           Beautiful crossing. All well.',
        '           Please meet us at the pier.',
        '',
        '                                           Charles',
      ]
  for (const [i, text] of entries.entries()) g.fillText(text, 42, 151 + i * 27, 408)
  const map = new T.CanvasTexture(c)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  // Right under the desk lamp. White paper would lose its writing there.
  const m = new T.MeshStandardMaterial({ map, color: 0xb9b2a4, roughness: 0.79 })
  sheets.set(key, m)
  return m
}
export function telegram(k: Craft, x: number, y: number, z: number, yaw = 0, count = 1) {
  const a = new Craft()
  for (let i = 1; i < count; i++) a.box(paper, 0, i * 0.002, 0, 0.176, 0.002, 0.227, i * 0.043)
  a.box(
    form('MARCONIGRAM', 'MARCONI INTERNATIONAL MARINE COMMUNICATION CO., LTD.'),
    0,
    0.002 * count,
    0,
    0.176,
    0.227,
    0.002,
    0,
    -half,
  )
  k.merge(a, x, y, z, yaw)
}
export function ink(k: Craft, x: number, y: number, z: number) {
  k.box(walnut, x, y + 0.013, z, 0.237, 0.026, 0.103)
  for (const s of sides) {
    k.box(0x334344, x + s * 0.079, y + 0.045, z, 0.054, 0.056, 0.054)
    k.tube(brass, x + s * 0.079, y + 0.078, z, 0.031, 0.013, 1, 18)
    k.ball(brass, x + s * 0.079, y + 0.089, z, 0.009)
  }
  k.tube(brass, x, y + 0.046, z, 0.031, 0.052, 0.63)
  k.rod(rail, [x, y + 0.06, z], [x + 0.073, y + 0.221, z - 0.012], 0.005)
}
