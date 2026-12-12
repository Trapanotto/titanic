import * as T from 'three'
import { pi, rng, sides } from './craft.ts'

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

function coast(g: G, x: number, y: number, size: number, bearing: number, id: number) {
  const r = rng(8791 + id)
  g.save()
  g.translate(x, y)
  g.rotate(bearing)
  let dx = 0,
    dy = 0
  g.beginPath()
  g.moveTo(0, 0)
  for (let j = 0; j < 143; j++) {
    dx += 5.7 * r() * size
    dy += (r() - 0.5) * 27 * size
    g.lineTo(dx, dy)
  }
  g.lineTo(474, 480 * size)
  g.lineTo(-264, 460 * size)
  g.closePath()
  for (const [w, c] of [
    [38, '#adc0ac'],
    [23, '#8ba399'],
    [8, '#749687'],
    [3, ink],
  ] as const) {
    g.strokeStyle = c
    g.lineWidth = w
    g.stroke()
  }
  g.fillStyle = '#d5bb87'
  g.fill()
  g.restore()
}
export function chart(idx: number) {
  return canvasPanel(
    'chart' + idx,
    (g) => {
      fill(g, '#e1d6b5', 1536, 960)
      g.save()
      g.beginPath()
      g.rect(57, 43, 1422, 871)
      g.clip()
      coast(g, 421, 311, 1.4, pi * 0.913, idx + 1)
      coast(g, 384, 651, 1.73, 0.67, idx + 2)
      coast(g, 1236, 216, 1.24, -0.953, idx + 3)
      coast(g, 1409, 462, 1.13, -0.641, idx + 4)
      g.strokeStyle = '#57403288'
      g.lineWidth = 1
      for (let x = 64; x < 1490; x += 101) g.strokeRect(x, 44, 101, 870)
      for (let y = 44; y < 936; y += 115) g.strokeRect(55, y, 1424, 115)
      const r = rng(608)
      for (let j = 0; j < 345; j++)
        title(g, Math.floor(12 + 97 * r()) + '', 78 + r() * 1380, 63 + r() * 823, 13, '#514630')
      g.save()
      g.translate(862, 623)
      rose(g, 127)
      g.restore()
      title(g, 'CAPE  RACE', 233, 166, 25)
      title(g, 'CORK', 1368, 116, 23)
      title(g, 'N O R T H    A T L A N T I C    O C E A N', 772, 121, 27)
      g.beginPath()
      g.moveTo(1248, 207)
      g.lineTo(903, 307)
      g.lineTo(442, 444)
      g.lineTo(113, 459)
      g.lineWidth = 3
      g.strokeStyle = red
      g.stroke()
      g.restore()
      g.fillStyle = '#ead9ae'
      g.fillRect(86, 685, 375, 198)
      title(g, 'NORTH ATLANTIC', 274, 723, 29)
      title(g, 'WESTERN APPROACHES', 274, 775, 19)
      title(g, 'LONDON   ·   ADMIRALTY', 274, 823, 16)
      g.strokeStyle = ink
      g.lineWidth = 4
      g.strokeRect(86, 685, 375, 198)
      g.strokeRect(56, 44, 1423, 872)
      g.lineWidth = 2
      g.strokeRect(47, 38, 1442, 887)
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
      for (const x of [152, 266, 390, 537]) g.strokeRect(x, 167, 1, 820)
      g.font = 'italic 19px Georgia'
      g.fillStyle = '#243542'
      for (let j = 0; j < 11; j++)
        for (const [i, value] of [
          j + 1 + ' h',
          'W. by S.',
          String(21 + (j % 2)),
          'SW  ' + (3 + (j % 2)),
          j < 5 ? 'Overcast' : 'Clear',
        ].entries())
          g.fillText(value, [103, 211, 332, 452, 621][i], 188 + j * 41)
    },
    768,
    1024,
  )
}
