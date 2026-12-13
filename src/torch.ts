import * as T from 'three'
import { Craft, brass, light, pi, sides, type Finish } from './craft.ts'

// Cast winged torchbearer on a carved oak newel. The continuous profiles
// vary both radii and the centre, including the tilt of the shoulders.
const bronze = new T.MeshStandardMaterial({ color: 0x59412b, metalness: 0.54, roughness: 0.44 })
const edge = new T.MeshStandardMaterial({ color: 0x996536, metalness: 0.61, roughness: 0.4 })
const hair = new T.MeshStandardMaterial({ color: 0x412e21, metalness: 0.48, roughness: 0.53 })
type Section = [number, number, number, number, number]
function casting(k: Craft, m: Finish, sections: Section[], pleats = 0) {
  const count = 36,
    p: number[] = [],
    faces: number[] = []
  for (let j = 0; j < sections.length; j++) {
    const [x, y, z, r, d] = sections[j]
    for (let i = 0; i < count; i++) {
      const t = (i * 2 * pi) / count,
        h = 1 + pleats * Math.sin(t * 9 + j * 0.319)
      p.push(x + r * Math.cos(t) * h, y, z + d * Math.sin(t) * h)
      if (j === 0) continue
      const a = j * count + i,
        b = j * count + ((i + 1) % count)
      faces.push(a - count, a, b, b, b - count, a - count)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  k.put(g, m, [0, 0, 0])
}
function figure() {
  const k = new Craft()
  k.tube(bronze, 0, 0.026, 0, 0.157, 0.052, 0.87, 36)
  k.tube(edge, 0, 0.063, 0, 0.132, 0.026, 1, 36)
  for (const s of sides) {
    const x = s * 0.058
    k.ball(bronze, x, 0.095, 0.041, 0.04, 0.027, 0.081)
    casting(k, bronze, [
      [x, 0.093, 0.006, 0.031, 0.043],
      [x, 0.146, -0.015, 0.028, 0.038],
      [x, 0.215, -0.023, 0.043, 0.052],
      [x, 0.272, 0, 0.047, 0.048],
      [x, 0.306, 0.032, 0.049, 0.052],
      [x, 0.383, 0.006, 0.069, 0.065],
      [x, 0.435, -0.013, 0.058, 0.049],
    ])
    for (let i = 0; i < 9; i++) {
      // Layered, tapering feathers fan out behind each shoulder.
      const a = i / 8
      const tip = 0.738 + 0.16 * a
      const out = 0.19 + 0.089 * a - 0.031 * Math.sin(pi * a)
      const z = -0.132 - 0.104 * a
      casting(k, i % 3 ? bronze : edge, [
        [0.069 * s, 0.526 + 0.063 * a, -0.019, 0.003, 0.003],
        [0.136 * s, 0.631 + 0.044 * a, -0.074 - 0.066 * a, 0.042, 0.033],
        [s * out * 0.925, tip - 0.069, z + 0.023, 0.03, 0.027],
        [s * out, tip, z, 0.002, 0.003],
      ])
    }
  }
  casting(k, bronze, [
    [0, 0.372, 0.012, 0.103, 0.074],
    [-0.013, 0.426, 0, 0.119, 0.079],
    [-0.025, 0.498, 0.011, 0.096, 0.07],
    [-0.01, 0.57, 0, 0.122, 0.081],
    [0, 0.622, -0.005, 0.142, 0.077],
    [0.012, 0.648, 0, 0.116, 0.065],
    [0.013, 0.664, 0, 0.052, 0.051],
    [0.012, 0.717, 0, 0.046, 0.044],
  ])
  casting(
    k,
    edge,
    [
      [0.008, 0.283, 0.016, 0.139, 0.091],
      [0.006, 0.304, 0.017, 0.143, 0.093],
      [-0.007, 0.386, 0.002, 0.139, 0.097],
      [-0.023, 0.454, 0, 0.114, 0.093],
      [-0.025, 0.489, 0, 0.099, 0.082],
    ],
    0.082,
  )
  for (let j = 0; j < 4; j++)
    k.rod(edge, [-0.128, 0.609 + 0.012 * j, -0.023], [0.071, 0.446 + 0.017 * j, 0.078], 0.018)
  // One arm supports the lamp, the other gathers the robe at the hip.
  casting(k, bronze, [
    [0.108, 0.576, 0, 0.047, 0.046],
    [0.117, 0.619, 0, 0.062, 0.052],
    [0.152, 0.674, 0.011, 0.046, 0.039],
    [0.173, 0.727, 0.034, 0.033, 0.037],
    [0.186, 0.774, 0.065, 0.036, 0.039],
    [0.197, 0.824, 0.105, 0.027, 0.029],
  ])
  k.ball(bronze, 0.199, 0.835, 0.109, 0.034, 0.041, 0.033)
  k.rod(bronze, [-0.114, 0.615, 0], [-0.187, 0.496, 0.009], 0.044, 16)
  k.ball(bronze, -0.186, 0.496, 0.009, 0.044)
  k.rod(bronze, [-0.186, 0.496, 0.009], [-0.108, 0.407, 0.09], 0.033, 16)
  k.ball(bronze, -0.101, 0.398, 0.092, 0.033, 0.041, 0.029)
  const head = new Craft()
  casting(head, bronze, [
    [0, -0.089, 0.042, 0.024, 0.025],
    [0, -0.067, 0.021, 0.069, 0.069],
    [0, -0.025, 0.009, 0.087, 0.085],
    [0, 0.013, 0, 0.088, 0.087],
    [0, 0.056, -0.004, 0.079, 0.076],
    [0, 0.087, 0, 0.058, 0.052],
    [0, 0.101, 0, 0.016, 0.021],
  ])
  for (const s of sides) {
    head.ball(bronze, 0.087 * s, -0.012, -0.001, 0.017, 0.026, 0.015)
    head.ball(hair, 0.034 * s, -0.004, 0.085, 0.016, 0.004, 0.004)
    head.rod(edge, [s * 0.018, 0.007, 0.087], [s * 0.056, 0.009, 0.07], 0.006)
  }
  head.ball(bronze, 0, -0.021, 0.094, 0.012, 0.023, 0.011)
  head.ball(hair, 0, -0.047, 0.083, 0.017, 0.004, 0.005)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 13; i++) {
      const a = ((i + j * 0.45) * 2 * pi) / 13
      const h = 0.049 + 0.023 * j - (1 - Math.sin(a)) * 0.042
      const r = 0.089 - 0.004 * j * j
      head.ball(hair, r * Math.cos(a), h, r * Math.sin(a), 0.029, 0.032, 0.031)
    }
  head.ball(hair, 0, 0.084, 0, 0.066, 0.047, 0.059)
  k.merge(head, 0.022, 0.761, 0.003, 0.361)
  const x = 0.199,
    z = 0.119
  k.tube(brass, x, 0.906, z, 0.018, 0.239, 1, 18)
  k.tube(edge, x, 0.989, z, 0.051, 0.063, 1.67, 24)
  k.ball(light, x, 1.077, z, 0.073, 0.125, 0.073)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    k.rod(edge, [x, 0.955, z], [x + 0.081 * Math.cos(a), 1.054, z + 0.081 * Math.sin(a)], 0.009)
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
