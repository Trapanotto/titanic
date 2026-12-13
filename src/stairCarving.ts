import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { brass, dark, half, pi, sides, type Craft } from './craft.ts'

// One field between two uprights. Keep the stone-shaped centre and the two
// curled tendrils in a single casting. The opposing face is visible when
// looking over the handrail from the deck above.
function iron() {
  const parts: T.BufferGeometry[] = []
  for (const s of sides) {
    const line = (points: number[][], steps: number) =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map(([u, v]) => new T.Vector3(0, v * s, u * s))),
        steps,
        0.009,
        6,
        false,
      )
    parts.push(
      line(
        [
          [-0.126, 0.28],
          [-0.066, 0.24],
          [0, 0.135],
          [0.094, 0.057],
          [0.115, 0],
          [0.094, -0.057],
          [0, -0.135],
        ],
        16,
      ),
      line(
        [
          [0, 0.13],
          [0.08, 0.173],
          [0.108, 0.247],
          [0.078, 0.323],
          [0.011, 0.348],
          [-0.039, 0.314],
          [-0.041, 0.269],
          [0.004, 0.249],
          [0.038, 0.272],
          [0.027, 0.296],
          [0.007, 0.286],
        ],
        24,
      ),
    )
  }
  return mergeGeometries(parts)
}

// A double-sided folded leaf. Three ranks form the flower around the boss.
function blossom() {
  const parts: T.BufferGeometry[] = [new T.SphereGeometry(1, 10, 6).scale(0.04, 0.027, 0.027)]
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    const r = i % 2 ? 0.038 : 0.048
    parts.push(new T.SphereGeometry(1, 6, 4).scale(0.016, r, 0.015).translate(0, r, 0).rotateX(a))
  }
  for (const s of sides)
    for (const angle of [-0.71, 0, 0.58])
      parts.push(
        new T.SphereGeometry(1, 6, 4)
          .scale(0.014, 0.045, 0.016)
          .translate(0, 0.033, 0)
          .rotateX(angle)
          .translate(0, 0.128, 0)
          .rotateX(s < 0 ? pi : 0),
      )
  return mergeGeometries(parts)
}

const scroll = iron()
const bronze = blossom()
export function tracery(k: Craft, x: number, y: number, z: number, width: number, flip = false) {
  k.put(scroll, dark, [x, y, z], [1, 1, width / 0.267], [0, flip ? pi : 0, 0])
  k.put(bronze, brass, [x, y, z])
}

const hoop = new T.TorusGeometry(1, 0.006, 8, 144)
const cornice = new T.LatheGeometry(
  [
    [4.93, 0.047],
    [5.038, -0.029],
    [5.035, -0.087],
    [4.977, -0.099],
    [4.97, -0.156],
    [4.911, -0.166],
    [4.874, -0.214],
    [4.808, -0.218],
    [4.767, -0.178],
    [4.778, -0.123],
    [4.807, -0.095],
    [4.807, 0.047],
  ].map(([x, y]) => new T.Vector2(x, y)),
  144,
)
const egg = new T.SphereGeometry(1, 8, 6)
export function domeTrim(k: Craft, y: number) {
  k.put(cornice, '0/23/1', [0, y, -0.67])
  for (let i = 0; i < 192; i++) {
    const a = (i * pi) / 96
    k.put(
      egg,
      '0',
      [4.798 * Math.sin(a), y - 0.142, -0.67 + 4.798 * Math.cos(a)],
      [0.052, 0.071, 0.048],
      [0, a, 0],
    )
  }
  for (const h of [-0.217, -0.06]) k.put(hoop, brass, [0, y + h, -0.67], [4.802, 4.802, 4.802], [half, 0, 0])
  for (let i = 0; i <= 8; i++) {
    const a = (i * pi) / 18
    const r = 4.85 * Math.cos(a)
    k.put(hoop, brass, [0, y + 1.946 * Math.sin(a), -0.67], [r, r, 5], [half, 0, 0])
  }
}
