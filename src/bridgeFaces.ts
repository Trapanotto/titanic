import * as T from 'three'
import { pi, sides } from './craft.ts'

type G = CanvasRenderingContext2D
const cache = new Map<string, T.MeshStandardMaterial>()
const cream = '#f6e9c8',
  ink = '#15171a',
  red = '#963c2c'
export function canvasPanel(key: string, draw: (g: G) => void, w = 768, h = w) {
  if (cache.has(key)) return cache.get(key)!
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineCap = 'round'
  draw(g)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const m = new T.MeshStandardMaterial({
    map,
    roughness: 0.43,
    emissiveMap: map,
    emissive: new T.Color(0.097, 0.071, 0.038),
  })
  cache.set(key, m)
  return m
}
function fill(g: G, color: string, w = 768, h = w) {
  g.fillStyle = color
  g.fillRect(0, 0, w, h)
}
function circle(g: G, r: number, c: string, t = 2) {
  g.strokeStyle = c
  g.lineWidth = t
  g.beginPath()
  g.arc(0, 0, r, 0, 2 * pi)
  g.stroke()
}
function title(g: G, label: string, x: number, y: number, size: number, col = ink, width = 640) {
  g.fillStyle = col
  g.font = 'bold ' + size + 'px Georgia, serif'
  g.fillText(label, x, y, width)
}
function rose(g: G, r: number) {
  g.save()
  g.scale(r / 360, r / 360)
  for (let j = 0; j < 360; j++) {
    const len = j % 10 === 0 ? 28 : j % 5 === 0 ? 20 : 9
    g.fillStyle = ink
    g.fillRect(-1.2, -356, 2.4, len)
    g.rotate(pi / 180)
  }
  circle(g, 358, ink, 3)
  circle(g, 322, ink)
  const labels = [
    'N',
    'NNE',
    'NE',
    'ENE',
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSW',
    'SW',
    'WSW',
    'W',
    'WNW',
    'NW',
    'NNW',
  ]
  for (let i = 0; i < 16; i++) {
    const len = i % 4 === 0 ? 235 : i % 2 === 0 ? 193 : 153
    title(g, labels[i], 0, -281, i % 4 === 0 ? 61 : i % 2 === 0 ? 47 : 27, i === 0 ? red : ink)
    for (const s of sides) {
      g.beginPath()
      g.moveTo(0, -len)
      g.lineTo(s * 24, -51)
      g.lineTo(0, 0)
      g.closePath()
      g.lineWidth = 2
      g.strokeStyle = ink
      g.stroke()
      g.fillStyle = s === 1 ? (i === 0 ? red : ink) : cream
      g.fill()
    }
    g.rotate(pi / 8)
  }
  g.fillStyle = cream
  g.beginPath()
  g.arc(0, 0, 53, 0, pi * 2)
  g.fill()
  circle(g, 53, ink)
  title(g, 'KELVIN', 0, -7, 20)
  title(g, 'GLASGOW', 0, 14, 14)
  g.restore()
}
export const compass = () =>
  canvasPanel('compass', (g) => {
    fill(g, cream)
    g.translate(384, 384)
    rose(g, 378)
  })
export const stepAngle = 0.418879
export function telegraphFace(which: number, side: number) {
  const docking = which === 2,
    advisory = which === 4
  return canvasPanel((docking ? 'dock' : advisory ? 'advisory' : 'engines') + side, (g) => {
    fill(g, '#171a1b')
    const col = advisory ? '#ef6351' : cream
    g.translate(384, 384)
    circle(g, 374, col, 6)
    circle(g, 367, col, 1.5)
    circle(g, 186, col, 4)
    for (let i = -5; i <= 5; i++) {
      g.save()
      g.rotate(i * stepAngle * side)
      const order = docking
        ? ['STOP', 'EASY', 'HEAVE', 'HOLD', 'FAST', 'SLACK']
        : ['STOP', 'DEAD SLOW', 'SLOW', 'HALF', 'FULL', 'STAND BY']
      const label = i < 0 && Math.abs(i) === 5 && !docking ? 'FINISHED' : order[Math.abs(i)]
      for (const s of sides) {
        g.save()
        g.rotate((s * stepAngle) / 2)
        g.fillStyle = col
        g.fillRect(-1.6, -366, 3.2, 179)
        g.restore()
      }
      g.save()
      g.translate(0, -278)
      g.rotate((i < 0 ? -1 : 1) * halfPi)
      title(g, label, 0, 0, label.length > 5 ? 33 : 51, col, 153)
      g.restore()
      g.restore()
    }
    for (const s of sides) {
      g.save()
      g.rotate(s * 1.08)
      const tag = docking ? (s === side ? 'AFTER' : 'FORWARD') : s === side ? 'ASTERN' : 'AHEAD'
      g.fillStyle = col
      g.translate(0, -154)
      title(g, tag, 0, 0, 31, col, 207)
      g.restore()
    }
    g.beginPath()
    g.moveTo(-159, 222)
    g.lineTo(159, 222)
    g.lineWidth = 3
    g.strokeStyle = col
    g.stroke()
    title(g, advisory ? 'ADVISORY' : docking ? 'DOCKING' : 'J. W. RAY & CO.', 0, 259, 24, col, 249)
    title(g, 'LIVERPOOL', 0, 292, 18, col)
  })
}
const halfPi = Math.PI / 2
export const tellTale = () =>
  canvasPanel('tell', (g) => {
    fill(g, ink)
    g.translate(384, 384)
    circle(g, 371, cream, 7)
    circle(g, 352, cream, 2)
    for (const s of sides) {
      title(g, s < 0 ? 'AHEAD' : 'ASTERN', 0, s * 271, 62, cream)
      g.fillStyle = cream
      g.fillRect(-239, s * 158, 478, 6)
    }
    title(g, 'PORT', -164, -72, 45, cream)
    title(g, 'STBD', 164, -72, 45, cream)
    title(g, 'J. W. RAY & CO.', 0, 98, 31, cream)
  })
export const steeringFace = () =>
  canvasPanel('helm', (g) => {
    fill(g, cream)
    g.translate(384, 432)
    circle(g, 309, ink, 4)
    for (let i = -35; i <= 35; i++) {
      const angle = (i * pi) / 79
      g.save()
      g.rotate(angle)
      g.fillStyle = i < 0 ? red : '#145849'
      g.fillRect(-2, -296, 4, i % 5 ? 16 : 32)
      if (!(i % 5)) title(g, String(Math.abs(i)), 0, -229, 39)
      g.restore()
    }
    title(g, 'PORT', -159, 95, 36, red)
    title(g, 'STARBD', 159, 95, 36, '#145849')
    title(g, 'EVERSHED', 0, 171, 29)
    title(g, 'LONDON', 0, 211, 21)
  })
export const wtd = () =>
  canvasPanel('wtd', (g) => {
    fill(g, cream)
    title(g, 'W. T. D.', 384, 78, 77)
    title(g, 'OPEN', 384, 162, 41)
    for (let i = 0; i < 12; i++) {
      const x = 75 + 56 * i
      g.fillStyle = ink
      g.fillRect(x, 272, 3, 289)
      title(g, i + 1 + '', x, 231, 31)
      title(g, i + 1 + '', x, 611, 31)
      title(g, '▼', x, 269, 37, red)
    }
    title(g, 'CLOSED', 384, 695, 43)
  })

// Estimated noon fixes for the 12th–14th, with the three recorded runs.
// Longitude is west-positive here. Keep minutes distinct from decimal degrees.
export const fixes = [
  { day: 12, run: 484, west: 20 + 43 / 60, north: 50 + 6 / 60 },
  { day: 13, run: 519, west: 33 + 10 / 60, north: 47 + 22 / 60 },
  { day: 14, run: 546, west: 44 + 31 / 60, north: 43 + 2 / 60 },
]
function latitude(north: number) {
  return (Math.log(Math.tan(pi / 4 + (north * pi) / 360)) * 180) / pi
}
export function plot(west: number, north: number) {
  return { x: 56 + (56 - west) * 28.48, y: 44 + (latitude(55) - latitude(north)) * 28.48 }
}

export function chart() {
  return canvasPanel(
    'crossing',
    (g) => {
      fill(g, '#ede1bf', 1536, 960)
      g.save()
      g.beginPath()
      g.rect(56, 44, 1424, 872)
      g.clip()
      for (let w = 7; w < 56; w++) {
        const { x } = plot(w, 55)
        g.fillStyle = w % 5 ? '#84755938' : '#594f3c88'
        g.fillRect(x, 44, w % 5 ? 1 : 2, 872)
      }
      for (let n = 32; n < 55; n++) {
        g.fillStyle = n % 5 ? '#84755938' : '#594f3c88'
        g.fillRect(56, plot(56, n).y, 1424, n % 5 ? 1 : 2)
      }
      const line = (pts: number[][], land = false) => {
        g.beginPath()
        for (const [w, n] of pts) {
          const { x, y } = plot(w, n)
          g.lineTo(x, y)
        }
        if (land) {
          g.strokeStyle = '#7cafa1'
          g.lineWidth = 11
          g.stroke()
          g.fillStyle = '#c6b885'
          g.fill()
        }
        g.strokeStyle = land ? ink : red
        g.lineWidth = land ? 1.5 : 3.5
        g.stroke()
      }
      line(
        [
          [5, 56],
          [9, 55.3],
          [8.6, 54.6],
          [10, 54.3],
          [10.1, 53.7],
          [9.5, 53.2],
          [9.9, 52.6],
          [10.4, 52.2],
          [9.9, 52],
          [10.3, 51.8],
          [9.5, 51.5],
          [8.4, 51.8],
          [7, 52.1],
          [5, 52.2],
        ],
        true,
      )
      line(
        [
          [57, 51],
          [55.4, 49.9],
          [55.1, 49.2],
          [54, 49.4],
          [53.4, 48.8],
          [54.3, 48.5],
          [53.2, 48.3],
          [53.4, 47.5],
          [53, 47.8],
          [52.7, 47.6],
          [53.1, 46.65],
          [53.6, 46.8],
          [54, 47.8],
          [55.7, 46.9],
          [55.2, 47.8],
          [57, 47.4],
        ],
        true,
      )
      line([[8.25, 51.72], [9.6, 51.39], ...fixes.map((p) => [p.west, p.north]), [47, 42]])
      for (const p of fixes) {
        const { x, y } = plot(p.west, p.north)
        g.save()
        g.translate(x, y)
        circle(g, 9, red, 3)
        title(g, 'APR. ' + p.day, 0, -33, 21)
        title(g, p.run + ' M.', 0, 35, 19)
        g.restore()
      }
      g.translate(1163, 630)
      rose(g, 148)
      g.restore()
      title(g, 'CAPE RACE', 165, 464, 20)
      title(g, 'FASTNET', 1376, 270, 20)
      title(g, 'N O R T H    A T L A N T I C    O C E A N', 778, 116, 25)
      g.fillStyle = '#ecdebb'
      g.fillRect(95, 720, 482, 155)
      title(g, 'WHITE STAR LINE', 336, 751, 29)
      title(g, 'WESTBOUND   ·   APRIL 1912', 336, 800, 21)
      title(g, 'POSITIONS  AT  NOON', 336, 843, 18)
      g.strokeStyle = ink
      g.lineWidth = 3
      g.strokeRect(95, 720, 482, 155)
      g.strokeRect(56, 44, 1424, 872)
      for (let w = 10; w <= 55; w += 5) title(g, w + '° W', plot(w, 50).x, 935, 19)
      for (let n = 35; n < 55; n += 5) title(g, n + '°', 29, plot(56, n).y, 18)
    },
    1536,
    960,
  )
}
export function log() {
  return canvasPanel(
    'log',
    (g) => {
      fill(g, cream, 768, 1024)
      title(g, 'WHITE  STAR  LINE', 384, 58, 35)
      title(g, 'S.S. TITANIC    ·    ABSTRACT OF LOG', 384, 108, 20)
      g.strokeStyle = '#6c736b'
      g.lineWidth = 1.6
      for (let j = 0; j < 20; j++) g.strokeRect(48, 167 + j * 41, 671, 41)
      for (const x of [198, 375, 548]) g.strokeRect(x, 167, 1, 820)
      g.font = 'italic 19px Georgia'
      g.fillStyle = '#243542'
      const angle = (n: number) =>
        Math.floor(n) + '° ' + String(Math.round((n % 1) * 60)).padStart(2, '0') + '′'
      const rows = [
        ['April 1912', 'Latitude', 'Longitude', 'Run'],
        ...fixes.map((p) => [
          p.day + 'th, Noon',
          angle(p.north) + ' N',
          angle(p.west) + ' W',
          p.run + ' miles',
        ]),
      ]
      for (const [j, row] of rows.entries())
        for (const [i, value] of row.entries()) g.fillText(value, [123, 286, 462, 633][i], 188 + j * 41)
    },
    768,
    1024,
  )
}
