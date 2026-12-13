import { makeWell } from './landings.ts'
import { foyers } from './foyer.ts'
import { domeTrim, tracery } from './stairCarving.ts'
import * as T from 'three'
import { finish, Craft, brass, dark, half, pi, sides, light } from './craft.ts'
import { chandelier, palm } from './furniture.ts'
import type { Floor } from './walk.ts'

const rim = new T.Shape()
rim.moveTo(-6.48, -7.03)
rim.lineTo(6.48, -7.03)
rim.lineTo(6.48, 7.03)
rim.lineTo(-6.48, 7.03)
rim.closePath()
const cut = new T.Path()
cut.absarc(0, -0.67, 4.828, 0, 2 * pi, true)
rim.holes.push(cut)
const coffer = new T.ShapeGeometry(rim, 64)
const glass = new T.SphereGeometry(1, 64, 24, 0, 2 * pi, 0, half)
export function grand(k: Craft, f: Floor, W: number, L: number, H: number, root: T.Group) {
  const oak = '0',
    panel = '2',
    rail = '1'
  makeWell(f)
  foyers(k, W, L, H, root)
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
        k.rod(dark, [x, h, z], [x, h + 0.925, z], 0.017)
        if (i < 12) tracery(k, x, h + 0.45 + (y2 - y1) / 24, z - 0.1335, 0.267, side)
        for (const dh of [0.115, 0.795]) k.tube(brass, x, h + dh, z, 0.032, 0.04, 1, 10)
      }
      for (const dy of [0.073, 0.955])
        k.rod(dy > 0.1 ? rail : oak, [x, y1 + dy, 1.37], [x, y2 + dy, -1.96], 0.073, 14)
      k.box(panel, x, y1 + 0.567, 1.37, 0.338, 1.15, 0.338)
      for (const dh of [0.09, 0.256, 0.958, 1.077]) {
        k.box(oak, x, y1 + dh, 1.37, 0.387, 0.048, 0.387)
        k.box(brass, x, y1 + dh + 0.028, 1.37, 0.381, 0.012, 0.381)
      }
      for (const edge of sides) {
        k.box('22', x + edge * 0.172, y1 + 0.61, 1.37, 0.02, 0.625, 0.264)
        k.box('22', x, y1 + 0.61, 1.37 + edge * 0.172, 0.264, 0.625, 0.02)
      }
      k.box(oak, x, y1 + 1.156, 1.37, 0.43, 0.114, 0.43)
      k.ball(brass, x, y1 + 1.31, 1.37, 0.135)
    }
    k.box('11/2/7', s * 5.48, 3.195, -1.99, 1.4, 0.23, 6.64)
    k.box(oak, s * 4.758, 1.68, -1.95, 0.18, 3.38, 6.6)

    for (const z of [-3.84, 1.55, 5.47]) {
      const x = s * 4.96
      if (s < 0 && z > 5) continue
      k.tube(oak, x, H / 2, z, 0.23, H, 1, 32)
      for (const y of [0.13, 0.56, 3.07, 3.35, H - 0.35, H - 0.167]) k.tube(oak, x, y, z, 0.331, 0.136)
    }
    if (s > 0) palm(k, s * 4.94, 3.33, 1.15)
  }
  for (const s of sides) {
    k.box('11/4/6', 4.36 * s, 3.19, 4.246, 3.89, 0.23, 5.8)
    k.box('2/5/1', 2.455 * s, 3.03, 4.246, 0.19, 0.48, 5.8)
    for (let i = 0; i <= 11; i++) {
      k.tube(dark, 2.455 * s, 3.77, 1.45 + i * 0.3, 0.017, 0.94)
      if (i < 11) tracery(k, 2.455 * s, 3.774, 1.6 + i * 0.3, 0.3)
    }
    k.box(oak, 2.455 * s, 4.236, 3.132, 0.127, 0.107, 3.56)
  }
  k.put(coffer, '14/.33/.33', [0, H - 1.7, 0], [1, 1, 1], [half, 0, 0])
  k.box('2/9/3', 0, 3.14, -5.491, 2 * W, 6.74, 0.21)
  for (const s of sides) {
    k.box('2', 5.54 * s, 4.826, -5.26, 1.65, 3.18, 0.178)
    k.box('22', 5.534 * s, 4.857, -5.136, 1.114, 1.74, 0.097)
    for (const h of [3.482, 4.119, H - 1.933]) k.box(oak, s * (W - 0.052), h, -2, 0.173, 0.083, 6.763)
    for (let j = 0; j < 9; j++) {
      const z = 1.365 - j * 0.78
      k.tube(oak, s * 4.76, 3.801, z, 0.047, 1.017)
      k.ball(brass, s * 4.76, 4.242, z, 0.068)
      k.box('22', s * 4.76, 3.781, z - 0.36, 0.072, 0.715, 0.685)
    }
    k.box('20', s * 4.76, 4.248, -1.917, 0.137, 0.121, 6.578)
    k.box('2', s * 4.76, 3.48, -1.917, 0.144, 0.118, 6.578)
  }
  // Glazed dome with concentric bronze ribs.
  const dome = finish('6/16/3')
  dome.side = T.DoubleSide
  dome.userData.skylight = true
  k.put(glass, dome, [0, H - 1.7, -0.67], [4.89, 2, 4.89])
  domeTrim(k, H - 1.7)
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
  k.tube(brass, 0, H - 0.45, -0.67, 0.04, 1.42)
  chandelier(k, 0, H - 1, -0.67, 1.95)
  for (const s of sides)
    for (const z of [1.43, -4.2]) {
      const x = s * (z > 0 ? 2.45 : 3.64),
        base = z > 0 ? 1.31 : 1.65
      k.tube(brass, x, base + 0.38, z, 0.049, 0.76)
      k.ball(light, x, base + 0.83, z, 0.146, 0.236, 0.146)
    }
  // Collision patches for all floors are defined in landings.ts.
}
