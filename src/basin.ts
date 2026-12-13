import * as T from 'three'
import { Craft, brass, cream, half, pi, sides } from './craft.ts'

function turned(points: number[][]) {
  return new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    56,
  )
}
const china = new T.MeshStandardMaterial({ color: 0xfbf6eb, roughness: 0.18 })
const bowl = turned([
  [0, 0],
  [0.158, 0],
  [0.179, 0.008],
  [0.205, 0.025],
  [0.227, 0.046],
  [0.247, 0.078],
  [0.255, 0.094],
  [0.265, 0.098],
  [0.27, 0.105],
  [0.267, 0.111],
  [0.259, 0.113],
  [0.251, 0.112],
  [0.244, 0.106],
  [0.233, 0.081],
  [0.214, 0.055],
  [0.176, 0.029],
  [0.156, 0.023],
  [0.106, 0.017],
  [0.05, 0.014],
  [0, 0.014],
])
const mixer = new T.TubeGeometry(
  new T.CatmullRomCurve3([
    new T.Vector3(0, 0.058, -0.146),
    new T.Vector3(0, 0.203, -0.146),
    new T.Vector3(0, 0.25, -0.136),
    new T.Vector3(0, 0.274, -0.096),
    new T.Vector3(0, 0.274, 0.008),
    new T.Vector3(0, 0.25, 0.051),
    new T.Vector3(0, 0.217, 0.057),
  ]),
  32,
  0.014,
  16,
  false,
)
const rail = turned([
  [0.032, 0],
  [0.032, 0.008],
  [0.028, 0.013],
  [0.021, 0.015],
  [0.018, 0.026],
  [0.012, 0.04],
  [0.013, 0.08],
  [0.021, 0.085],
  [0.021, 0.102],
  [0.014, 0.108],
  [0.013, 0.137],
  [0.022, 0.142],
  [0.023, 0.145],
  [0, 0.145],
])
const bottle = turned([
  [0, 0],
  [0.031, 0],
  [0.034, 0.004],
  [0.034, 0.105],
  [0.029, 0.114],
  [0.016, 0.125],
  [0.015, 0.144],
  [0.019, 0.146],
  [0.019, 0.155],
  [0, 0.155],
])
const glass = new T.MeshStandardMaterial({ color: 0x154843, roughness: 0.14, metalness: 0.14 })
const flow = new T.MeshStandardMaterial({
  color: 0xadced5,
  transparent: true,
  opacity: 0.67,
  roughness: 0.07,
  depthWrite: false,
})
const drain = new T.MeshStandardMaterial({ color: 0x443e32, metalness: 0.6, roughness: 0.21 })
const spout = turned([
  [0, 0],
  [0.022, 0],
  [0.022, 0.007],
  [0.019, 0.012],
  [0.016, 0.017],
  [0.015, 0.026],
  [0, 0.026],
])
const jet = turned([
  [0, 0],
  [0.009, 0],
  [0.005, 0.035],
  [0.006, 0.106],
  [0.007, 0.164],
  [0.008, 0.19],
  [0, 0.19],
])
const soapDish = turned([
  [0, 0],
  [0.07, 0],
  [0.083, 0.016],
  [0.084, 0.022],
  [0.08, 0.023],
  [0.067, 0.01],
  [0, 0.01],
])

export function chinaBasin(k: Craft, x: number, y: number, z: number) {
  k.put(bowl, china, [x, y, z], [1, 1, 0.684])
}
export function basin(k: Craft, running: boolean) {
  const y = 0.951
  chinaBasin(k, 0, y, 0.043)
  k.put(mixer, brass, [0, y, 0])
  k.put(spout, brass, [0, y + 0.207, 0.057])
  k.put(rail, brass, [0, y, -0.146])
  k.rod(brass, [-0.171, y + 0.095, -0.146], [0.171, y + 0.095, -0.146], 0.012, 14)
  for (const s of sides) {
    const x = 0.171 * s
    k.put(rail, brass, [x, y, -0.146])
    k.tube(china, x, y + 0.171, -0.146, 0.023, 0.026)
    k.ring(brass, x, y + 0.184, -0.146, 0.021, 0.003, half)
    k.tube(s === 1 ? 0x315064 : 0x9b3624, x, y + 0.184, -0.146, 0.009, 0.002)
    for (let i = 0; i < 4; i++) {
      const a = i * half + (running ? 0.6 : 0.07) * s
      const u = Math.cos(a),
        v = Math.sin(a)
      k.rod(brass, [x, y + 0.16, -0.146], [x + u * 0.046, y + 0.16, -0.146 + v * 0.046], 0.007, 12)
      k.ball(china, x + u * 0.046, y + 0.16, -0.146 + v * 0.046, 0.012)
    }
  }
  k.tube(brass, 0, y + 0.016, 0.057, 0.028, 0.006, 1, 32)
  for (let i = 0; i < 8; i++)
    k.tube(
      drain,
      0.016 * Math.sin((pi * i) / 4),
      y + 0.019,
      0.057 + 0.016 * Math.cos((pi * i) / 4),
      0.004,
      0.002,
    )
  k.ring(brass, 0, y + 0.028, -0.129, 0.014, 0.003)
  for (let i = 0; i < 32; i++) {
    const t = i / 31
    k.ball(brass, -0.14 * t, y + 0.116 - 0.06 * t + 0.012 * Math.sin(t * pi), -0.148 + 0.115 * t, 0.0038)
  }
  k.tube(drain, -0.14, y + 0.044, -0.033, 0.024, 0.016)
  k.tube(brass, -0.14, y + 0.053, -0.033, 0.02, 0.004)
  if (running) {
    k.put(jet, flow, [0, y + 0.018, 0.057])
    k.tube(flow, 0, y + 0.045, 0.043, 0.189, 0.002, 1, 52, 0, 0, 0, 0.672)
    for (let i = 0; i < 3; i++) k.ring(flow, 0, y + 0.047, 0.057, 0.018 + i * 0.021, 0.0019, half)
    for (let i = 0; i < 14; i++)
      k.ball(
        cream,
        Math.sin(i * 2) * 0.023,
        y + 0.048 + 0.004 * Math.sin(i * 3),
        0.057 + Math.cos(i * 2) * 0.017,
        0.003,
      )
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.314 + 0.052 * (i % 2),
      z = -0.104 + i * 0.111
    const h = [1.29, 1, 0.73][i]
    k.put(bottle, i === 0 ? china : glass, [x, y, z], [1, h, 1])
    k.tube(brass, x, y + 0.158 * h, z, 0.018, 0.021)
    k.ball(i === 1 ? brass : china, x, y + 0.17 * h, z, 0.026, 0.016, 0.026)
    k.tube(cream, x, y + 0.067 * h, z, 0.0348, 0.054 * h)
    for (const s of sides) k.ring(brass, x, y + (0.067 + s * 0.022) * h, z, 0.035, 0.0015, half)
  }
  k.put(soapDish, china, [-0.338, y, 0.106], [1, 1, 0.73])
  k.ball(0xe9dbb6, -0.338, y + 0.034, 0.106, 0.059, 0.024, 0.042)
}
