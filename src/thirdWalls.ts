import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, brass, half, pi, sides, type Finish } from './craft.ts'

// What the walls of a plain steel saloon carry: a painted dado, framed notices
// and pegs with the outdoor things of those who are at table.
export const stone = 0xcaa574,
  line = 0x5b3f2a
const wire = new T.MeshStandardMaterial({ color: 0x6e6455, roughness: 0.37, metalness: 0.67 })

function print(g: CanvasRenderingContext2D, x: number, y: number, rows: [size: number, text: string][]) {
  for (const [size, text] of rows) {
    if (text === '-') g.fillRect(x - 60, y + 4, 120, 3)
    else {
      g.font = (size < 0 ? '' : 'bold ') + Math.abs(size) + 'px Georgia'
      g.fillText(text, x, y + Math.abs(size) * 0.8, 420)
    }
    y += Math.abs(size) * 1.32
  }
}
let sheet: T.MeshStandardMaterial | undefined
// Four sheets share one picture. They are in English, as they were.
function notices() {
  if (sheet) return sheet
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')!
  const paper = ['#e9dcbc', '#cfd8cf', '#ded3b2', '#e6d6b0']
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 512,
      y = Math.floor(i / 2) * 512
    g.fillStyle = paper[i]
    g.fillRect(x, y, 512, 512)
    g.strokeStyle = '#4c3b28'
    g.lineWidth = 3
    g.strokeRect(x + 17, y + 17, 478, 478)
  }
  g.textAlign = 'center'
  g.fillStyle = '#8b2a1d'
  print(g, 256, 34, [[44, 'WHITE STAR LINE']])
  g.fillStyle = '#2f2a25'
  print(g, 256, 98, [
    [30, 'THIRD CLASS PASSENGERS'],
    [20, '-'],
    [36, 'MEAL HOURS'],
    [-31, 'Breakfast from 8 o’clock'],
    [-31, 'Dinner from 12 noon'],
    [-31, 'Tea from 5 o’clock'],
    [-31, 'Gruel at 8 in the evening'],
    [20, '-'],
    [-23, 'Please keep the seat given'],
    [-23, 'to you for the whole voyage.'],
    [26, 'THE PURSER'],
  ])
  // The steamer at sea.
  g.fillStyle = '#b9ccd3'
  g.fillRect(532, 20, 472, 330)
  g.fillStyle = '#37606c'
  g.fillRect(532, 270, 472, 80)
  g.fillStyle = '#1d1f24'
  g.beginPath()
  for (const [x, y] of [
    [566, 226],
    [968, 212],
    [950, 288],
    [590, 288],
  ])
    g.lineTo(x, y)
  g.fill()
  g.fillStyle = '#f3ecdb'
  g.fillRect(618, 196, 290, 25)
  g.fillRect(650, 177, 232, 20)
  for (let i = 0; i < 4; i++) {
    g.fillStyle = '#d29b43'
    g.fillRect(672 + i * 51, 112, 25, 66)
    g.fillStyle = '#1d1f24'
    g.fillRect(672 + i * 51, 98, 25, 20)
  }
  g.fillStyle = '#8b2a1d'
  print(g, 768, 362, [[46, 'OLYMPIC · TITANIC']])
  g.fillStyle = '#2f2a25'
  print(g, 768, 424, [
    [-25, 'Southampton · Cherbourg · Queenstown'],
    [26, 'NEW YORK'],
  ])
  // Track chart of the North Atlantic.
  g.fillStyle = '#a9bcb6'
  g.fillRect(32, 600, 448, 330)
  g.fillStyle = '#c3aa74'
  for (const land of [
    [32, 600, 190, 600, 214, 660, 150, 712, 178, 738, 108, 792, 72, 850, 32, 880],
    [400, 640, 424, 622, 446, 676, 424, 706, 404, 690],
    [480, 690, 446, 716, 468, 760, 430, 790, 438, 850, 392, 862, 400, 926, 480, 930],
  ]) {
    g.beginPath()
    for (let i = 0; i < land.length; i += 2) g.lineTo(land[i], land[i + 1])
    g.fill()
  }
  g.strokeStyle = '#8b2a1d'
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(404, 700)
  g.quadraticCurveTo(260, 716, 196, 800)
  g.lineTo(86, 806)
  g.stroke()
  g.lineWidth = 1
  g.strokeStyle = '#5d6f69'
  for (let i = 1; i < 6; i++) {
    g.strokeRect(32 + i * 75, 600, 0.5, 330)
    g.strokeRect(32, 600 + i * 55, 448, 0.5)
  }
  g.fillStyle = '#2f2a25'
  print(g, 256, 546, [[34, 'NORTH ATLANTIC TRACKS']])
  print(g, 256, 946, [[-26, 'New York  —  Queenstown']])
  g.fillStyle = '#8b2a1d'
  print(g, 768, 546, [[58, 'NOTICE']])
  g.fillStyle = '#2f2a25'
  print(g, 768, 634, [
    [28, 'SMOKING IS NOT ALLOWED'],
    [28, 'IN THE DINING SALOON'],
    [20, '-'],
    [-27, 'The Smoke Room and the'],
    [-27, 'General Room are aft'],
    [-27, 'on the Shelter Deck.'],
    [20, '-'],
    [-25, 'Lost property may be claimed'],
    [-25, 'at the Enquiry Office.'],
  ])
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (sheet = new T.MeshStandardMaterial({ map, roughness: 0.42 }))
}
const papers = [0, 1, 2, 3].map((i) => {
  const g = new T.PlaneGeometry(1, 1),
    { uv } = g.attributes
  for (let j = 0; j < uv.count; j++)
    uv.setXY(j, (uv.getX(j) + (i % 2)) / 2, (uv.getY(j) + (i < 2 ? 1 : 0)) / 2)
  g.userData.fitting = true
  return g
})
// Origin on the wall, facing local +Z.
export function notice(
  k: Craft,
  n: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  wood: Finish = '0',
) {
  const a = new Craft()
  a.box(wood === '0' ? '1' : wood, 0, 0, 0.012, 0.66, 0.7, 0.024)
  a.put(papers[n % 4], notices(), [0, 0, 0.0255], [0.6, 0.64, 1])
  for (const s of sides) {
    a.box(wood, s * 0.318, 0, 0.02, 0.026, 0.7, 0.032)
    a.box(wood, 0, s * 0.337, 0.02, 0.66, 0.026, 0.032)
  }
  k.merge(a, x, y, z, yaw)
}

function jacket() {
  const ring = 20,
    rows = [
      [0, 0.02, 0.02],
      [-0.03, 0.06, 0.04],
      [-0.09, 0.155, 0.06],
      [-0.16, 0.185, 0.072],
      [-0.34, 0.182, 0.078],
      [-0.6, 0.215, 0.09],
      [-0.6, 0.18, 0.06],
    ]
  const g = new T.CylinderGeometry(1, 1, 1, ring, rows.length - 1, true),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / (ring + 1)),
      a = ((i % (ring + 1)) / ring) * 2 * pi,
      [y, w, d] = rows[row],
      fold = 1 + 0.03 * row * Math.cos(a * 5 + 0.8 * Math.sin(a) + row * 0.3)
    p.setXYZ(i, Math.sin(a) * w * fold, y, Math.max(-0.04, Math.cos(a) * d * fold))
  }
  const parts: T.BufferGeometry[] = [g]
  // Sleeves hang straight down from the shoulders.
  for (const s of sides)
    parts.push(
      new T.CylinderGeometry(0.056, 0.043, 0.54, 10).rotateZ(s * 0.1).translate(s * 0.215, -0.36, 0.03),
      new T.SphereGeometry(0.06, 10, 6).translate(s * 0.186, -0.1, 0.022),
      // Turned-back lapel and a pocket flap.
      new T.BoxGeometry(0.045, 0.26, 0.012).rotateZ(s * 0.24).translate(s * 0.05, -0.19, 0.078),
      new T.BoxGeometry(0.1, 0.03, 0.012).translate(s * 0.1, -0.43, 0.084),
    )
  const all = mergeGeometries(parts)!
  all.computeVertexNormals()
  all.userData.fitting = true
  return all
}
const knob = new T.SphereGeometry(1, 10, 6)
knob.userData.fitting = true
// A flat cap hung up by its lining: soft crown, band and peak.
const cap = mergeGeometries([
  new T.SphereGeometry(1, 16, 8).scale(0.122, 0.108, 0.026).translate(0, 0.01, 0.022),
  new T.CylinderGeometry(0.094, 0.1, 0.03, 16).rotateX(half).scale(1, 1.05, 1).translate(0, -0.012, 0.002),
  new T.SphereGeometry(1, 12, 6).scale(0.082, 0.045, 0.012).translate(0, -0.115, 0.022),
])!
{
  // Tweed hangs in folds from the peg and gathers at the bottom.
  const p = cap.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (z < 0.018 || y < -0.1) continue
    const a = Math.atan2(x, y - 0.06),
      r = Math.min(1, Math.hypot(x, y - 0.06) / 0.12)
    p.setXYZ(
      i,
      x * (1 - 0.16 * T.MathUtils.smoothstep(y, 0, 0.11)),
      y,
      z +
        r * (0.007 * Math.sin(a * 7 + 0.6) + 0.004 * Math.sin(a * 13)) +
        0.012 * T.MathUtils.smoothstep(-y, 0, 0.09),
    )
  }
  cap.computeVertexNormals()
}
cap.userData.fitting = true
let garment: T.BufferGeometry | undefined
const cloth = [0x4d5666, 0x7a5c3c, 0x5f6a4c, 0x7a4a3c, 0x35373e]
// Something hangs on two pegs out of three.
export function hang(k: Craft, i: number, x: number, y: number, z: number, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    n = (i * 7 + 3) % 11
  if (n % 3 === 2) return
  if (n % 3 === 0 || n > 8) {
    garment ??= jacket()
    k.put(
      garment,
      cloth[n % 5],
      [x, y + 0.012, z],
      [1, 0.94 + (n % 4) * 0.03, 1],
      [0, yaw + (n % 2) * 0.12, 0],
    )
  } else
    k.put(
      cap,
      cloth[(n + 1) % 5],
      [x + s * 0.03, y - 0.03, z + c * 0.03],
      [1, 1, 1],
      [-0.22, yaw, n * 0.12 - 0.5],
    )
}
// A board with four pegs, facing local +Z.
export function pegs(k: Craft, seed: number, x: number, y: number, z: number, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  k.box('0', x + s * 0.02, y, z + c * 0.02, 1.02, 0.12, 0.034, yaw)
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * 0.25,
      at = (d: number, h: number): [number, number, number] => [x + c * u + s * d, y + h, z - s * u + c * d]
    k.put(knob, wire, at(0.038, 0), [0.026, 0.026, 0.008], [0, yaw, 0])
    k.rod(brass, at(0.036, 0), at(0.1, 0.035), 0.01, 7)
    k.ball(brass, ...at(0.1, 0.035), 0.016)
    hang(k, seed + i, ...at(0.082, 0.02), yaw)
  }
}
