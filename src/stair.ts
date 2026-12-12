import * as T from 'three'
import { finish, Craft, brass, cream, dark, half, pi, sides, light, clamp } from './craft.ts'
import { chandelier, palm } from './furniture.ts'
import type { Floor } from './walk.ts'

const glass = new T.SphereGeometry(1, 64, 24, 0, 2 * pi, 0, half)
export function grand(k: Craft, f: Floor, W: number, L: number, H: number) {
  const oak = '0',
    panel = '2',
    rail = '1'
  f.spawn = { x: 0, z: 6.21, yaw: 0, pitch: 0.21 }
  // Centre flight to the clock landing. Two return flights flank it.
  for (let j = 0; j < 11; j++) {
    const h = (j + 1) * 0.15,
      z = 1.3 - (j + 0.5) * 0.292
    k.box(oak, 0, h / 2, z, 4.86, h, 0.293)
    k.box('11/5/1', 0, h + 0.012, z, 4.76, 0.028, 0.307)
    k.box(oak, 0, h + 0.004, z + 0.145, 4.86, 0.045, 0.043)
    for (const s of sides) {
      k.box(oak, s * 3.56, (3.3 - h + 0.15) / 2, z, 2.21, 3.3 - h + 0.15, 0.294)
      k.box('11/3/1', s * 3.56, 3.312 - h + 0.15, z, 2.17, 0.028, 0.3)
    }
  }
  k.box(oak, 0, 0.825, -3.56, 9.4, 1.65, 3.3)
  k.box('11/10/4', 0, 1.65, -3.56, 9.4, 0.03, 3.31)
  k.box('2/7/3', 0, 3.27, -5.28, 9.55, 6.55, 0.18)
  k.box('4', 0, 3.36, -5.125, 2.63, 2.63, 0.19)
  for (const s of sides) {
    k.box(oak, s * 1.437, 3.36, -5.04, 0.164, 2.82, 0.22)
    for (let j = 0; j < 5; j++) k.tube(oak, s * 1.438, 3.36, -4.929 + 0.036 * j, 0.029, 2.79)
    k.box(oak, 0, 3.36 + s * 1.4, -5, 3.19, 0.131, 0.33)
    k.box(brass, 0, 3.36 + s * 1.33, -4.824, 3.12, 0.029, 0.027)
    for (const side of [false, true]) {
      const x = s * (side ? 4.72 : 2.45),
        y1 = side ? 3.3 : 0,
        y2 = 1.65
      for (let i = 0; i <= 12; i++) {
        const z = 1.32 - i * 0.267,
          h = y1 + ((y2 - y1) * i) / 12 + 0.06
        k.rod(dark, [x, h, z], [x, h + 0.925, z], 0.024)
        k.ring(dark, x, h + 0.44, z, 0.121, 0.017, 0, half)
        k.ball(brass, x, h + 0.44, z, 0.041)
        k.ball(brass, x, h + 0.81, z, 0.037)
      }
      for (const dy of [0.073, 0.955])
        k.rod(dy > 0.1 ? rail : oak, [x, y1 + dy, 1.37], [x, y2 + dy, -1.96], 0.073, 14)
      k.box(panel, x, y1 + 0.567, 1.37, 0.338, 1.15, 0.338)
      k.box(oak, x, y1 + 1.156, 1.37, 0.43, 0.114, 0.43)
      k.ball(brass, x, y1 + 1.31, 1.37, 0.135)
      f.add(x, -0.22, 0.21, 3.21)
    }
    k.box('11/2/7', s * 5.48, 3.195, -1.99, 1.4, 0.23, 6.64)
    k.box(oak, s * 4.758, 1.68, -1.95, 0.18, 3.38, 6.6)
    f.add(s * 5.54, -2, 1.56, 6.81)
    for (const z of [-3.84, 1.55, 5.47]) {
      const x = s * 4.96
      k.tube(oak, x, H / 2, z, 0.23, H, 1, 32)
      for (const y of [0.13, 0.56, 3.07, 3.35, H - 0.35, H - 0.167]) k.tube(oak, x, y, z, 0.331, 0.136)
      f.add(x, z, 0.6, 0.6)
    }
    palm(k, s * 4.94, 3.33, 1.15)
    f.add(s * 4.94, 3.33, 0.72, 0.72)
  }
  for (const s of sides) {
    k.box('11/4/6', 4.36 * s, 3.19, 4.246, 3.89, 0.23, 5.8)
    k.box('2/5/1', 2.455 * s, 3.03, 4.246, 0.19, 0.48, 5.8)
    for (let i = 0; i <= 18; i++) {
      k.tube(dark, 2.455 * s, 3.77, 1.45 + i * 0.3, 0.026, 0.94)
      k.ring(brass, 2.455 * s, 3.81, 1.45 + i * 0.3, 0.119, 0.022, 0, half)
    }
    k.box(oak, 2.455 * s, 4.236, 4.246, 0.127, 0.107, 5.8)
    k.box('2/2/3', s * 3.575, 1.59, 1.385, 2.17, 3.18, 0.14)
  }
  for (const s of sides) k.box(cream, s * 5.61, H - 1.73, 0, 1.68, 0.21, L * 2)
  for (const s of sides) k.box(cream, 0, H - 1.73, s * 5.89, 9.63, 0.21, 3.61)
  // Glazed dome with concentric bronze ribs.
  const dome = finish('6/16/3')
  dome.side = T.DoubleSide
  k.put(glass, dome, [0, H - 1.7, -0.67], [4.89, 2, 4.89])
  k.ring('0', 0, H - 1.7, -0.67, 4.9, 0.129, half)
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 9; i++) {
      const u = Math.sin((j * pi) / 12),
        v = Math.cos((j * pi) / 12)
      const path = (a: number): [number, number, number] => [
        4.87 * u * Math.cos(a),
        H - 1.7 + 1.96 * Math.sin(a),
        -0.67 + 4.87 * v * Math.cos(a),
      ]
      k.rod(brass, path((i * pi) / 18), path(((i + 1) * pi) / 18), 0.032)
    }
  for (let i = 0; i <= 8; i++) {
    const a = (i * pi) / 18
    k.ring(brass, 0, H - 1.7 + 1.958 * Math.sin(a), -0.67, 4.81 * Math.cos(a), 0.041, half)
  }
  k.tube(brass, 0, H - 0.45, -0.67, 0.04, 1.42)
  chandelier(k, 0, H - 1, -0.67, 1.95)
  for (const s of sides)
    for (const z of [1.43, -4.2]) {
      const x = s * (z > 0 ? 2.45 : 3.64),
        base = z > 0 ? 1.31 : 1.65
      k.tube(brass, x, base + 0.38, z, 0.049, 0.76)
      k.ball(light, x, base + 0.83, z, 0.146, 0.236, 0.146)
    }
  f.add(0, -5.85, W * 2, 1.71)
  for (const s of sides) f.add(s * 3.575, 1.4, 2.18, 0.16)
  f.height = (x, z) =>
    z > 1.33
      ? 0
      : z < -1.91
        ? 1.65
        : Math.abs(x) < 2.45
          ? clamp((1.3 - z) / 3.21) * 1.65
          : 3.3 - clamp((1.3 - z) / 3.21) * 1.65
}
