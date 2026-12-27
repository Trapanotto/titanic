import * as T from 'three'
import { Craft, brass, dark, cream, half, pi, rng, sides } from './craft.ts'
import { metal, zinc, painted, soft, oak, tan } from './storeFittings.ts'
import { enamel } from './yard.ts'

const red = 0x81291c,
  ink = 0x283134,
  navy = 0x153042,
  paper = 0xf1e1bd
const ports = [
  'NEW YORK',
  'BOSTON',
  'CHICAGO',
  'PHILADELPHIA',
  'ST. LOUIS',
  'BALTIMORE',
  'DETROIT',
  'BUFFALO',
  'PITTSBURGH',
  'CLEVELAND',
  'CINCINNATI',
  'WASHINGTON',
  'SAN FRANCISCO',
  'MONTREAL',
  'TORONTO',
  'ST. PAUL',
  'BROOKLYN',
  'NEWARK',
]
function weave(mark: string) {
  return painted(
    'canvas ' + mark,
    768,
    512,
    (g) => {
      const r = rng(370)
      g.fillStyle = mark === 'ROYAL MAIL' ? '#c5ad83' : mark === 'U.S. MAIL' ? '#c9c3ac' : '#bca57c'
      g.fillRect(0, 0, 768, 512)
      for (let i = 0; i < 768; i += 3) {
        g.fillStyle = '#75543140'
        g.fillRect(i, 0, 1, 512)
        g.fillRect(0, i, 768, 1)
      }
      for (let i = 0; i < 7700; i++) {
        g.fillStyle = r() < 0.5 ? '#633d2331' : '#f3e2ba30'
        g.fillRect(r() * 768, r() * 512, 1 + r() * 8, 1.45)
      }
      const c = mark === 'U.S. MAIL' ? '#283c58' : '#83291e'
      for (const y of [90, 107, 370, 383]) {
        g.fillStyle = c
        g.fillRect(0, y, 768, y % 2 ? 4 : 8)
      }
      g.textAlign = 'center'
      g.fillStyle = '#2a241dbb'
      g.font = 'bold 40px Georgia'
      g.fillText(mark, 384, 242, 235)
      g.font = 'bold 18px Georgia'
      g.fillText('N E W   Y O R K', 384, 275)
      g.fillStyle = c
      g.fillRect(295, 284, 178, 3)
      for (let i = 0; i < 768; i += 4) {
        g.fillStyle = '#e5d5be43'
        g.fillRect(i, 0, 0.95, 512)
      }
    },
    true,
  )
}
function canvasBag(open: boolean, seed: number) {
  const rows = open
    ? [
        [0.011, 0],
        [0.153, 0.016],
        [0.175, 0.107],
        [0.201, 0.419],
        [0.203, 0.698],
        [0.194, 0.774],
        [0.197, 0.8],
        [0.173, 0.806],
        [0.158, 0.772],
        [0.15, 0.619],
        [0.002, 0.597],
      ]
    : [
        [0.016, 0],
        [0.19, 0.009],
        [0.236, 0.067],
        [0.246, 0.153],
        [0.228, 0.343],
        [0.216, 0.521],
        [0.193, 0.628],
        [0.146, 0.692],
        [0.08, 0.74],
        [0.047, 0.782],
        [0.053, 0.803],
        [0.097, 0.838],
        [0.118, 0.886],
        [0.09, 0.886],
        [0.037, 0.809],
        [0.005, 0.798],
      ]
  const p: number[] = [],
    uv: number[] = [],
    tri: number[] = [],
    n = 36
  rows.forEach(([r, h], i) => {
    for (let j = 0; j <= n; j++) {
      const t = (j / n - 0.5) * 2 * pi,
        angle = t + 0.046 * Math.sin(h * 6.11 + seed)
      const wave =
        Math.cos(t * 8 + h * 3 + seed) + 0.727 * Math.sin(13 * t + h * 10) + 0.373 * Math.cos(20 * t - h)
      const radius =
        r * (1 + wave * (0.026 + 0.09 * Math.max(0, h - 0.45) * 2) + 0.04 * Math.sin(3 * t + h + seed))
      const x = radius * Math.sin(angle) + 0.017 * Math.sin(h * 6.78 + seed),
        y =
          h +
          Math.min(h, 0.2) * (0.017 * wave + 0.032 * Math.sin(t * 4)) +
          (i > 10 ? 0.017 * Math.sin(5 * t) : 0),
        z = radius * Math.cos(angle) * 0.886
      p.push(x, y, z)
      uv.push(j / n, h / 0.9)
      const k = p.length / 3 - 1
      if (i && j) tri.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}
const bags = [canvasBag(false, 1), canvasBag(false, 2), canvasBag(false, 3), canvasBag(true, 1)]
export function sack(i: number, open = false, grounded = true) {
  const a = new Craft()
  if (grounded) a.shade(0, 0, 0.757, 0.678)
  a.put(bags[open ? 3 : i % 3], weave(['ROYAL MAIL', 'U.S. MAIL', 'POSTES'][i % 3]), [0, 0, 0])
  if (!open) {
    for (let j = 0; j < 3; j++) a.ring(tan, 0.001, 0.77 + j * 0.012, 0, 0.06, 0.008, half)
    a.rod(tan, [0, 0.781, 0.043], [0.042, 0.676, 0.15], 0.006, 5)
    a.box(0xb68e52, 0.043, 0.673, 0.163, 0.083, 0.127, 0.006, 0, -0.759, 0.221)
    a.box(enamel('N.Y.', true), 0.044, 0.672, 0.171, 0.072, 0.033, 0.006, 0, -0.759, 0.221)
    a.put(soft, red, [0.023, 0.727, 0.13], [0.012, 0.019, 0.007])
  } else {
    a.tube(dark, 0, 0.674, 0, 0.174, 0.007, 1, 20, 0, 0, 0, 0.838)
    for (let j = 0; j < 5; j++)
      a.box(
        paper,
        0.002,
        0.708,
        j * 0.027 - 0.059,
        0.194,
        0.072,
        0.017,
        0.182 - j * 0.057,
        0.234,
        0.27 - j * 0.099,
      )
  }
  return a
}

function post(mark: string) {
  return painted(
    'letters ' + mark,
    768,
    448,
    (g) => {
      g.fillStyle = '#f6e9cb'
      g.fillRect(0, 0, 768, 448)
      g.fillStyle = '#5d4a3e'
      g.font = 'italic 27px Georgia'
      g.fillText('By R.M.S. Titanic', 43, 57)
      g.font = 'italic 39px Georgia'
      g.fillText('Messrs. Carter & Co.', 219, 197)
      g.fillText('36  Broadway', 291, 263)
      g.fillText('New York, N.Y.', 349, 338)
      g.fillStyle = '#32425b'
      g.fillRect(617, 29, 97, 117)
      g.strokeStyle = '#f5dfad'
      g.lineWidth = 4
      g.strokeRect(622, 34, 87, 107)
      g.fillStyle = '#f7ead4'
      g.font = 'bold 17px Georgia'
      g.fillText('POSTAGE', 625, 56)
      g.beginPath()
      g.ellipse(665, 91, 22, 28, 0, 0, 2 * pi)
      g.stroke()
      g.font = 'bold 19px Georgia'
      g.fillText('2½   D.', 641, 136)
      for (const r of [57, 42]) {
        g.beginPath()
        g.arc(578, 103, r, 0, 2 * pi)
        g.strokeStyle = '#352b23c7'
        g.stroke()
      }
      g.fillStyle = '#393230'
      g.font = 'bold 18px Georgia'
      g.fillText('APR 12', 544, 95)
      g.fillText('1912', 558, 119)
      for (let j = 0; j < 4; j++) {
        g.beginPath()
        g.moveTo(629, 81 + j * 13)
        g.lineTo(741, 96 + j * 13)
        g.stroke()
      }
    },
    true,
  )
}
const writing = new T.PlaneGeometry()
function letter(a: Craft, x: number, y: number, z: number, yaw: number) {
  a.box(paper, x, y, z, 0.201, 0.003, 0.117, yaw)
  a.put(writing, post('New York'), [x, y + 0.0017, z], [0.2, 0.116, 1], [-half, yaw, 0])
}
function bundle(a: Craft, x: number, y: number, z: number, n: number) {
  for (let j = 0; j < n; j++)
    a.box(
      j % 3 === 0
        ? 0xd8c7a6
        : [paper, 0xb08a60, paper, 0x9aa9b2, 0xe2cfa0][(j * 3 + Math.round(Math.abs(x) * 40)) % 5],
      x + 0.004 * Math.cos(j * 3),
      y + 0.004 + j * 0.007,
      z + 0.003 * Math.sin(j),
      0.201,
      0.0069,
      0.119,
      0.037 * Math.cos(6 * j),
    )
  const h = n * 0.007
  letter(a, x, y + h + 0.0015, z, 0.03)
  a.box(tan, x, y + h / 2 + 0.002, z, 0.005, h + 0.008, 0.135)
  a.box(tan, x, y + h / 2 + 0.002, z, 0.211, h + 0.008, 0.005)
}
export function casework(seed: number, bays: number, sorting = true) {
  const a = new Craft(),
    rand = rng(seed),
    w = bays * 0.297
  a.box('2', 0, 0.433, 0.293, w, 0.866, 0.572)
  a.box(0x492d1d, 0, 0.058, 0.301, w + 0.032, 0.109, 0.643)
  a.box('0', 0, 0.903, 0.379, w + 0.064, 0.079, 0.765)
  a.box(brass, 0, 0.878, 0.763, w + 0.081, 0.015, 0.015)
  for (let j = 0; j < bays; j++) {
    const x = (j + 0.5 - bays * 0.5) * 0.297
    a.box(oak, x, 0.46, 0.591, 0.282, 0.631, 0.039)
    a.box('0', x, 0.46, 0.615, 0.231, 0.538, 0.017)
    a.ball(brass, x + 0.082, 0.612, 0.637, 0.016)
  }
  // Plain boards. The carved panel of the salons is out of place in here.
  const board = 0x7a4f2e
  a.box(0x493425, 0, 1.557, 0.021, w + 0.023, 1.26, 0.057)
  for (let j = 0; j <= bays; j++) a.box(board, 0.297 * (j - bays * 0.5), 1.556, 0.153, 0.021, 1.26, 0.307)
  a.box('0', 0, 2.195, 0.167, w + 0.071, 0.064, 0.368)
  for (let j = 0; j < 7; j++) {
    const y = 0.951 + 0.199 * j
    a.box(board, 0, y, 0.167, w, 0.021, 0.316)
    for (let i = 0; i < bays; i++) {
      const x = 0.297 * (i + 0.5 - bays * 0.5)
      a.box(enamel(ports[(i + 5 * j + seed) % ports.length], true), x, y - 0.004, 0.329, 0.133, 0.033, 0.007)
      if (j === 6 || rand() < 0.236) continue
      const count = 1 + Math.floor(rand() * 7)
      for (let t = 0; t < count; t++)
        a.box(
          t % 3 ? paper : 0xd2bb93,
          x + 0.025 * (rand() - 0.5),
          y + 0.017 + t * 0.008,
          0.223 + rand() * 0.036,
          0.209,
          0.0079,
          0.127,
          0.228 * (rand() - 0.5),
        )
      if (rand() < 0.45)
        a.box(paper, x, y + 0.031 + count * 0.008, 0.233, 0.193, 0.009, 0.129, 0.022, -0.16, 0.114)
    }
  }
  if (sorting) {
    for (let i = 0; i < bays; i++) {
      const x = (i + 0.5 - bays * 0.5) * 0.297
      if (i === Math.floor(bays / 2)) {
        a.tube(ink, x, 0.964, 0.55, 0.077, 0.044)
        a.tube(brass, x, 0.991, 0.55, 0.045, 0.025)
        a.ball(oak, x, 1.047, 0.55, 0.036, 0.065, 0.036)
        a.box(ink, x + 0.093, 0.948, 0.417, 0.138, 0.016, 0.083)
        a.box(navy, x + 0.093, 0.959, 0.417, 0.121, 0.007, 0.066)
      } else if (i % 2) bundle(a, x, 0.944, 0.562, 5 + Math.floor(rand() * 9))
      else
        for (let j = 0; j < 4; j++)
          letter(a, x + 0.01 * j, 0.945 + 0.004 * j, 0.438 + j * 0.063, 0.19 - j * 0.091)
    }
  }
  return a
}
const scaleDish = new T.LatheGeometry(
  [
    [0.013, 0],
    [0.071, 0.012],
    [0.118, 0.048],
    [0.134, 0.063],
    [0.133, 0.072],
    [0.108, 0.056],
    [0.009, 0.008],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
)
export function scales(k: Craft, x: number, y: number, z: number) {
  const b = new Craft()
  b.shade(0, 0, 0.84, 0.476)
  b.box('2', 0, 0.026, 0, 0.633, 0.052, 0.241)
  b.box(metal, 0, 0.061, 0, 0.572, 0.023, 0.208)
  b.tube(brass, 0, 0.199, 0, 0.045, 0.266, 0.628)
  b.rod(brass, [-0.196, 0.277, 0], [0.196, 0.277, 0], 0.018)
  for (const s of sides) {
    const u = 0.196 * s
    b.tube(brass, u, 0.273, 0, 0.022, 0.052)
    b.put(scaleDish, brass, [u, 0.295, 0])
    b.rod(brass, [u, 0.274, 0], [u * 0.724, 0.117, 0], 0.008)
    b.tube(ink, u, 0.277, 0.019, 0.008, 0.017, 1, 8, 0, half)
  }
  for (let j = 0; j < 4; j++) {
    const r = 0.021 + j * 0.006
    b.tube(brass, 0.043 + j * 0.056, 0.09, 0.087, r, r * 1.73)
    b.tube(brass, 0.043 + j * 0.056, 0.094 + r, 0.087, r * 0.52, 0.016)
  }
  letter(b, -0.196, 0.353, 0, -0.166)
  b.tube(zinc, 0.196, 0.345, 0, 0.047, 0.069)
  b.tube(brass, 0.196, 0.393, 0, 0.028, 0.027)
  k.merge(b, x, y, z)
}
export function ledger(k: Craft, x: number, y: number, z: number) {
  const a = new Craft()
  a.box(red, 0, 0.017, 0, 0.458, 0.034, 0.312)
  for (const s of sides) {
    a.box(cream, s * 0.11, 0.039, 0, 0.212, 0.024, 0.288, 0, 0, -s * 0.078)
    for (let i = 0; i < 13; i++)
      a.box(0x938775, 0.11 * s, 0.052, -0.124 + 0.021 * i, 0.192, 0.001, 0.001, 0, 0, -s * 0.078)
    for (let i = 0; i < 5; i++)
      a.box(red, (0.032 + i * 0.041) * s, 0.059 - 0.00322 * i, 0, 0.001, 0.001, 0.281)
  }
  a.box(ink, 0.298, 0.034, 0, 0.071, 0.064, 0.071)
  a.tube(brass, 0.298, 0.074, 0, 0.028, 0.026)
  a.rod('2', [0.298, 0.078, 0], [0.362, 0.231, -0.097], 0.006)
  k.merge(a, x, y, z, -0.178)
}
