import * as T from 'three'
import { Craft, brass, light, pi, sides } from './craft.ts'
import { onPhone } from './assets.ts'
import { aside } from './aside.ts'
import { bearer } from './bearer.ts'
import type { Casting } from './sculpt.ts'

// Cast winged torchbearer on a carved oak newel, modelled in one piece like
// the wax for a lost-wax bronze.
const bronze = new T.MeshStandardMaterial({
  color: 0xffffff,
  vertexColors: true,
  metalness: 0.5,
  roughness: 0.4,
  side: T.DoubleSide,
})
const edge = new T.MeshStandardMaterial({ color: 0x996536, metalness: 0.61, roughness: 0.4 })
const deep = new T.Color(0x1f2a1f),
  high = new T.Color(0xa87446)
const { sin, cos, max, min } = Math

// Overlapping feathers with a raised quill, fanned along the wing.
function plumage() {
  const pos: number[] = [],
    color: number[] = [],
    index: number[] = []
  const c = new T.Color()
  const arm = (t: number) =>
    t < 0.5
      ? [0.05 + 0.1 * t, 0.62 + 0.16 * t, -0.07 - 0.07 * t]
      : [0.015 + 0.17 * t, 0.6 + 0.2 * t, -0.085 - 0.04 * t]
  for (const s of sides)
    for (const [layer, n, long, wide] of [
      [0, 11, 0.215, 0.021],
      [1, 10, 0.14, 0.019],
      [2, 9, 0.08, 0.017],
    ])
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1),
          [ax, ay, az] = arm(0.12 + 0.88 * t)
        const a = -1.25 + 2.35 * t ** 1.15 + layer * 0.05,
          length = long * (0.62 + 0.38 * sin(pi * (0.2 + 0.6 * t)))
        const rows = 9,
          cols = 6,
          start = pos.length / 3
        for (let j = 0; j <= rows; j++)
          for (let k = 0; k <= cols; k++) {
            const v = j / rows,
              u = (k / cols) * 2 - 1
            const w = wide * Math.sqrt(max(0, 1 - max(0, (v - 0.62) / 0.38) ** 2.3)) * (0.7 + 0.5 * v)
            const along = v * length,
              bend = a + 0.28 * v * v
            const x = ax + cos(bend) * along - sin(bend) * u * w,
              y = ay + sin(bend) * along + cos(bend) * u * w
            const quill = 0.003 * Math.exp(-u * u * 30),
              barb = 0.0007 * sin((v * 26 + Math.abs(u) * 5) * 2)
            const z =
              az +
              0.006 +
              layer * 0.0085 +
              quill +
              barb -
              0.005 * u * u -
              0.05 * v * v * (0.4 + t) +
              (i % 2) * 0.002
            pos.push(s * x, y, z)
            c.copy(deep).lerp(
              high,
              min(1, (0.28 + 0.6 * v + 0.3 * Math.exp(-u * u * 20)) * (1 - 0.45 * u * u)),
            )
            color.push(c.r, c.g, c.b)
            if (!j || !k) continue
            const q = start + j * (cols + 1) + k,
              p = q - cols - 1
            if (s > 0) index.push(p - 1, p, q, p - 1, q, q - 1)
            else index.push(p - 1, q, p, p - 1, q - 1, q)
          }
      }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

const tones = () => ({
  deep: [deep.r, deep.g, deep.b] as const,
  high: [high.r, high.g, high.b] as const,
  // A phone shows less of it.
  grain: onPhone() ? 1.4 : 1,
})
let modelled: Casting[] | undefined
export async function modelAhead() {
  modelled = await aside<Casting[]>('bearer', tones())
}
function solid({ position, normal, color, index }: Casting) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 3))
  g.setAttribute('color', new T.BufferAttribute(color, 3))
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}

function figure() {
  const k = new Craft()
  const [torso, head] = modelled ?? bearer(tones())
  modelled = undefined
  k.tube(edge, 0, 0.026, 0, 0.157, 0.052, 0.87, 36)
  k.tube(edge, 0, 0.063, 0, 0.132, 0.026, 1, 36)
  k.put(solid(torso), bronze, [0, 0, 0])
  k.put(plumage(), bronze, [0, 0, 0])
  k.put(solid(head), bronze, [0.022, 0.79, 0.003], [1, 1, 1], [0.06, 0.361, 0.05])
  const x = 0.199,
    z = 0.119
  k.tube(brass, x, 0.906, z, 0.013, 0.239, 1, 18)
  k.tube(edge, x, 0.989, z, 0.051, 0.063, 1.67, 24)
  k.ball(light, x, 1.077, z, 0.073, 0.125, 0.073)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    k.rod(edge, [x, 0.955, z], [x + 0.081 * cos(a), 1.054, z + 0.081 * sin(a)], 0.009)
  }
  return k
}
let cast: Craft | undefined
export function torch(k: Craft, x: number, y: number, z: number, scale = 1) {
  const a = new Craft()
  a.box('2', 0, 0.431, 0, 0.324, 0.862, 0.33)
  a.box('22', 0, 0.465, 0.167, 0.216, 0.541, 0.019)
  for (const s of sides) a.box('22', 0.166 * s, 0.465, 0, 0.019, 0.541, 0.207, 0)
  for (const h of [0.065, 0.123, 0.781, 0.839, 0.891])
    a.box(h === 0.839 ? brass : '20', 0, h, 0, 0.408, 0.049, 0.401)
  a.merge((cast ??= figure()), 0, 0.916, 0)
  k.merge(a, x, y, z, 0, scale)
}
