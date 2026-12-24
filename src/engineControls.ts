import * as T from 'three'
import { Craft, brass, cream, pi, half, sides, type Tick } from './craft.ts'
import { enamel } from './yard.ts'
import {
  cast,
  iron,
  bronze,
  green,
  cold,
  copper,
  graphite,
  flange,
  lamp,
  stud,
  wheel,
} from './engineMetals.ts'
import { border } from './joinery.ts'
import { rpm } from './engineMotion.ts'

type Meter = 'REVOLUTIONS' | 'PRESSURE' | 'VACUUM' | 'ORDER' | 'TIME'
const faces = new Map<Meter, T.Material>()
const circle = new T.CircleGeometry(1, 60)
const extent = (name: Meter) => (name === 'REVOLUTIONS' ? 100 : name === 'PRESSURE' ? 250 : 30)
function panel(name: Meter) {
  if (faces.has(name)) return faces.get(name)!
  const c = document.createElement('canvas')
  c.width = c.height = 640
  const a = c.getContext('2d')!
  a.fillStyle = '#efe5c5'
  a.fillRect(0, 0, 640, 640)
  a.translate(320, 320)
  a.fillStyle = a.strokeStyle = '#2e251d'
  a.textAlign = 'center'
  const rim = (radius: number, thickness: number) => {
    a.beginPath()
    a.lineWidth = thickness
    a.arc(0, 0, radius, 0, pi * 2)
    a.stroke()
  }
  rim(301, 4)
  rim(291, 2)
  if (name === 'ORDER') {
    rim(146, 4)
    rim(159, 1)
    a.font = 'bold 29px Georgia'
    for (const [i, n] of [
      'FULL',
      'HALF',
      'SLOW',
      'DEAD SLOW',
      'STOP',
      'DEAD SLOW',
      'SLOW',
      'HALF',
      'FULL',
    ].entries()) {
      a.save()
      a.rotate(((i - 4) * pi * 2) / 9)
      a.fillStyle = i < 4 ? '#852922' : '#171e22'
      a.save()
      a.rotate(-pi / 9)
      a.fillRect(-2, -301, 4, 157)
      a.restore()
      a.fillText(n, 0, -232, 148)
      a.font = 'bold 20px Georgia'
      if (i !== 4) a.fillText(i < 4 ? 'ASTERN' : 'AHEAD', 0, -192)
      a.restore()
    }
    a.font = 'bold 22px Georgia'
    a.fillText('ENGINE ORDER', 0, 74)
    a.font = '18px Georgia'
    a.fillText('TELEGRAPH', 0, 99)
  } else if (name === 'TIME') {
    for (let j = 0; j < 60; j++) {
      a.fillRect(-2, -286, 4, j % 5 ? 12 : 25)
      if (j % 5 === 0) {
        a.font = 'bold 49px Georgia'
        a.fillText(String(j / 5 || 12), 0, -209)
      }
      a.rotate(pi / 30)
    }
  } else {
    a.font = 'bold 36px Georgia'
    a.fillText(name, 0, 107)
    a.font = '22px Georgia'
    a.fillText(
      name === 'REVOLUTIONS' ? 'PER MINUTE' : name === 'PRESSURE' ? 'LBS. PER SQ. IN.' : 'INCHES OF MERCURY',
      0,
      151,
    )
    a.font = 'italic 31px Georgia'
    a.fillText('Belfast', 0, -91)
    a.rotate(-0.751 * pi)
    a.font = 'bold 39px Georgia'
    const n = name === 'VACUUM' ? 60 : 100
    for (let j = 0; j <= n; j++) {
      a.fillRect(-2, -283, 4, j % 5 ? 12 : j % 10 ? 18 : 33)
      if (j % 10 === 0) a.fillText(String((j * extent(name)) / n), 0, -197)
      a.rotate((pi * 1.5) / n)
    }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const m = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0x3e362c, roughness: 0.49 })
  faces.set(name, m)
  return m
}
function instrument(k: Craft, x: number, y: number, z: number, r: number, name: Meter) {
  k.tube(iron, x, y, z - 0.122 * r, 1.118 * r, 0.47 * r, 1, 42, 0, half)
  k.tube(bronze, x, y, z + 0.109 * r, 1.097 * r, 0.319 * r, 1, 48, 0, half)
  k.ring(brass, x, y, z + 0.252 * r, 1.039 * r, r * 0.085)
  k.put(circle, panel(name), [x, y, z + r * 0.271], [r, r, 1])
  for (let i = 0; i < 12; i++) {
    const angle = (i * pi) / 6
    stud(k, x + 1.038 * r * Math.cos(angle), y + 1.038 * r * Math.sin(angle), z + 0.329 * r, r * 0.029, cold)
  }
  k.tube(brass, x, y, z + 0.318 * r, 0.087 * r, 0.12 * r, 1, 20, 0, half)
  k.tube(graphite, x, y, z + 0.389 * r, 0.046 * r, 0.039 * r, 1, 14, 0, half)
}
function needle(
  g: T.Group,
  x: number,
  y: number,
  z: number,
  r: number,
  length: number,
  width: number,
  color: number,
) {
  const a = new Craft(),
    h = new T.Group()
  a.box(color, 0, length * r * 0.376, 0, width * r, length * r * 1.248, 0.007)
  a.ball(color, 0, -length * r * 0.19, 0, 0.053 * r, 0.073 * r, 0.007)
  a.bake(h)
  g.add(h)
  h.position.set(x, y, z + 0.296 * r)
  return h
}
function telegraph(k: Craft, x: number, z: number, yaw: number) {
  const a = new Craft()
  const y = 1.519
  a.tube(iron, 0, 0.094, 0, 0.331, 0.179, 0.927, 34)
  a.tube(green, 0, 0.694, 0, 0.237, 1.017, 0.441, 32)
  for (const [h, r] of [
    [0.184, 0.277],
    [0.266, 0.239],
    [0.974, 0.149],
    [1.079, 0.165],
    [1.142, 0.216],
  ]) {
    a.tube(bronze, 0, h, 0, r, 0.046, 0.974)
    a.ring(brass, 0, h + 0.023, 0, r, 0.009, half)
  }
  for (let i = 0; i < 8; i++) {
    const t = (i * pi) / 4
    a.tube(cold, 0.281 * Math.cos(t), 0.187, 0.281 * Math.sin(t), 0.023, 0.077, 1, 6)
  }
  a.tube(bronze, 0, y, 0, 0.451, 0.406, 1, 52, 0, half)
  a.tube(brass, 0, y, 0, 0.466, 0.055, 1, 52, 0, half)
  for (const q of sides) {
    a.ring(brass, 0, y, 0.163 * q, 0.438, 0.029)
    a.rod(brass, [0, y, 0.147 * q], [0.278, y + 0.431, 0.147 * q], 0.023)
    a.ball(brass, 0.278, y + 0.431, 0.147 * q, 0.037)
  }
  a.rod('1', [0.278, y + 0.431, -0.158], [0.278, y + 0.431, 0.158], 0.041)
  instrument(a, 0, y, 0.272, 0.391, 'ORDER')
  const t = (pi * 8) / 9
  a.box(graphite, 0.143 * Math.sin(t), y + 0.143 * Math.cos(t), 0.388, 0.022, 0.408, 0.008, 0, 0, -t)
  a.rod(brass, [0, y, 0.418], [0.316, y - 0.328, 0.418], 0.021)
  a.ball(iron, 0.316, y - 0.328, 0.418, 0.041)
  a.box(enamel('ENGINE ORDER'), 0, 0.812, 0.184, 0.313, 0.079, 0.027)
  a.shade(0, 0, 1.128)
  k.merge(a, x, 0, z, yaw)
}
export function controls(k: Craft, root: T.Group, ticks: Tick[]) {
  for (const s of sides) {
    const x = s * 2.224,
      z = 5.148,
      yaw = -s * half
    const a = new Craft()
    const arm = new T.Group()
    root.add(arm)
    arm.position.set(x, 0, z)
    arm.rotation.y = yaw
    a.box(iron, 0, 1.666, -0.061, 2.489, 1.927, 0.242)
    a.box(green, 0, 1.687, 0.063, 2.321, 1.791, 0.031)
    border(a, 0, 1.687, 0.111, 2.366, 1.813, bronze, 0.027)
    for (const i of sides) {
      a.box(iron, i * 1.117, 1.379, -0.121, 0.129, 2.753, 0.162)
      a.box(cast, i * 1.117, 0.059, -0.113, 0.391, 0.112, 0.323)
      for (const q of sides) stud(a, i * 1.118, 1.685 + q * 0.809, 0.118)
    }
    a.box(enamel(s === 1 ? 'PORT' : 'STARBOARD'), 0, 2.83, -0.053, 1.249, 0.211, 0.082)
    a.box(iron, 0, 2.699, -0.082, 0.156, 0.301, 0.092)
    const specs = ['VACUUM', 'REVOLUTIONS', 'PRESSURE'] as const
    for (const [i, name] of specs.entries()) {
      const u = (i - 1) * 0.704,
        v = 2.086,
        r = i === 1 ? 0.279 : 0.215
      instrument(a, u, v, 0.184, r, name)
      const hand = needle(arm, u, v, 0.184, r, 0.85, 0.039, graphite)
      ticks.push((t) => {
        const value = (i === 0 ? 26 : i === 1 ? rpm : 215) + Math.sin(t * 4.811 + s + i) * 0.31
        hand.rotation.z = pi * (0.75 - (1.5 * value) / extent(name))
      })
      a.tube(bronze, u, 1.652, 0.166, 0.018, 0.376)
      a.tube(brass, u, 1.529, 0.166, 0.039, 0.112, 1, 8)
      a.tube(brass, u, 1.529, 0.224, 0.017, 0.132, 1, 12, 0, half)
      a.box(iron, u, 1.529, 0.293, 0.121, 0.016, 0.018, 0, 0, -0.423)
    }
    for (const i of sides) {
      a.tube(green, i * 0.606, 1.018, 0.158, 0.127, 0.195, 1, 24, 0, half)
      a.tube(bronze, i * 0.606, 1.018, 0.302, 0.058, 0.178, 1, 17, 0, half)
      wheel(a, i * 0.606, 1.018, 0.398, 0.248)
      for (const q of sides) a.tube(copper, i * 0.605 + q * 0.18, 0.501, 0.084, 0.045, 1.009)
      flange(a, i * 0.782, 0.347, 0.084, 0.058, 'y', iron)
      a.tube(copper, i * 0.606, 0.463, 0.159, 0.062, 0.929)
      lamp(a, i * 0.966, 2.746, 0.211, 0.698)
      a.rod(iron, [i * 0.966, 2.929, 0.21], [i * 1.112, 2.699, -0.095], 0.026)
    }
    a.box(enamel('H A R L A N D   &   W O L F F'), 0, 1.289, 0.136, 0.516, 0.117, 0.024)
    a.box(bronze, 0, 1.039, 0.116, 0.393, 0.289, 0.028)
    for (let j = -2; j <= 2; j++) a.tube(iron, j * 0.063, 1.037, 0.146, 0.021, 0.141, 1, 8)
    a.box(iron, 0, 0.764, 0.159, 2.376, 0.074, 0.521)
    a.box('0', 0, 0.807, 0.196, 2.357, 0.024, 0.445)
    a.box(cream, 0.09, 0.824, 0.217, 0.349, 0.011, 0.273, 0.098)
    a.rod(graphite, [0.071, 0.837, 0.196], [0.213, 0.837, 0.233], 0.009)
    k.merge(a, x, 0, z, yaw)
    telegraph(k, s * 1.943, 7.348, -s * 0.979)
  }
  const u = new T.Group()
  root.add(u)
  u.position.set(0, 3.648, 6.789)
  instrument(k, 0, 3.648, 6.789, 0.293, 'TIME')
  for (const [i, period, offset] of [
    [0, 60, 17],
    [1, 3600, 480],
    [2, 43200, 36480],
  ]) {
    const pointer = needle(
      u,
      0,
      0,
      i * 0.009,
      0.293,
      [0.9, 0.772, 0.527][i],
      [0.014, 0.041, 0.061][i],
      i === 0 ? 0x94191d : graphite,
    )
    ticks.push((t) => {
      pointer.rotation.z = (-2 * pi * (offset + t)) / period
    })
  }
}
