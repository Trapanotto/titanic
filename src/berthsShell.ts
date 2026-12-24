import * as T from 'three'
import { Craft, brass, dark, half, pi, sides, lit, dayglass, type Finish } from './craft.ts'
import { enamel } from './yard.ts'
import { workaday } from './wallThings.ts'
import { aperture, collar } from './lightOpenings.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'

const chalk = 0xeae5d9,
  eggshell = 0xf6efdd,
  angle = 0xb2ad9c,
  pipe = 0x625c4f
const rivet = new T.SphereGeometry(1, 6, 4)
const opal = new T.MeshBasicMaterial({ color: new T.Color(2.26, 1.676, 1.077) })
const lino = new T.MeshStandardMaterial({ color: 0xa46454, roughness: 0.477 })
lino.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec2 saloon;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
  #include <begin_vertex>
  saloon=vec2(12.192,14.6304)*uv;`,
    )
  s.fragmentShader =
    'varying vec2 saloon;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
  #include <color_fragment>
  vec2 seams=abs(fract(saloon/vec2(1.524,3.6576)+.5)-.5);
  float distanceToSeam=min(seams.x*1.524,seams.y*3.6576);
  float edge=max(.0001,fwidth(distanceToSeam));
  float textureNoise=fract(sin(dot(floor(saloon*312.),vec2(12.91,33.27)))*41373.)-.5;
  float worn=.033*cos(saloon.x*3.74+sin(saloon.y*9.738));
  diffuseColor.rgb*=.967+textureNoise*.191+worn-.5*(1.-smoothstep(.0002,.002+edge,distanceToSeam))*(1.-smoothstep(.001,.017,edge));`,
    )
}
function panel(k: Craft, x: number, z: number, yaw: number, w: number, h: number, crew: boolean) {
  const a = new Craft()
  const ports = crew && yaw === half && z === 0 ? [-w / 3, 0, w / 3] : []
  if (ports.length) a.put(aperture(w, h, 1.571 - h / 2, 0.258, ports), 0xdcd9cb, [0, h / 2, 0], [1, 1, 0.075])
  else a.box(crew ? 0xdcd9cb : chalk, 0, h / 2, 0, w, h, 0.075)
  a.box(crew ? 0x56645e : 0x543e32, 0, 0.067, 0, w, 0.128, 0.098)
  a.box(angle, 0, h - 0.051, 0, w, 0.102, 0.097)
  if (crew) {
    // Oil paint to the shoulder, where sleeves and kitbags rub, with a painted line above.
    a.box(0x9fa99d, 0, 0.13 + 0.53, 0, w, 1.06, 0.0775)
    a.box(0x56645e, 0, 1.204, 0, w, 0.03, 0.078)
  }
  const n = Math.ceil(w / (crew ? 0.912 : 0.129)),
    dx = w / n
  for (let j = 1; j < n; j++) {
    const at = -w / 2 + j * dx
    if (ports.some((u) => Math.abs(u - at) < 0.292)) continue
    a.box(crew ? eggshell : 0xac9f89, at, h / 2, 0, crew ? 0.058 : 0.003, h - 0.14, crew ? 0.118 : 0.077)
    if (crew)
      for (let i = 0; i < 13; i++)
        for (const side of sides)
          a.put(rivet, chalk, [at, 0.214 + 0.174 * i, side * 0.06], [0.01, 0.01, 0.01])
  }
  k.merge(a, x, 0, z, yaw)
}
function leaf(width: number, tint: Finish) {
  const a = new Craft()
  a.box(tint, 0, 1, 0.014, width, 1.99, 0.05)
  for (const s of sides) {
    const halfWidth = width * 0.5
    for (const d of sides) {
      a.box(chalk, d * (halfWidth - 0.049), 1, s * 0.031 + 0.014, 0.08, 1.986, 0.031)
      a.tube(brass, -d * (halfWidth - 0.061), 1.383, s * 0.032 + 0.014, 0.016, 0.129)
    }
    for (const h of [0.075, 0.811, 1.418, 1.942])
      a.box(chalk, 0, h, s * 0.031 + 0.014, width - 0.159, 0.084, 0.035)
    for (let i = 0; i < 12; i++) {
      const h = 1.499 + i * 0.032
      a.box(dark, 0, h, s * 0.027 + 0.014, width - 0.21, 0.023, 0.011)
      a.box(eggshell, 0, h + 0.009, s * 0.038 + 0.014, width - 0.194, 0.015, 0.02, 0, -0.334 * s)
    }
    const u = halfWidth - 0.122
    a.box(brass, u, 0.976, s * 0.049 + 0.014, 0.068, 0.224, 0.022)
    a.tube(dark, u, 0.986, s * 0.066 + 0.014, 0.027, 0.017, 1, 14, 0, half)
    a.rod(brass, [u, 0.992, s * 0.076 + 0.014], [u, 0.992, s * 0.125 + 0.014], 0.013)
    a.rod(brass, [u, 0.992, s * 0.125 + 0.014], [u - 0.131, 0.992, s * 0.125 + 0.014], 0.017)
    a.ball(brass, u - 0.133, 0.992, s * 0.125 + 0.014, 0.019)
    a.tube(dark, u, 0.917, s * 0.061 + 0.014, 0.009, 0.009, 1, 12, 0, half)
  }
  return a
}
function lamp(k: Craft, x: number, y: number, z: number) {
  k.tube(pipe, x, y - 0.021, z, 0.078, 0.042, 0.85, 14)
  k.tube(brass, x, y - 0.062, z, 0.044, 0.052, 1, 14)
  k.tube(0x829087, x, y - 0.107, z, 0.153, 0.059, 0.383, 26)
  k.ring(chalk, x, y - 0.136, z, 0.149, 0.009, half)
  k.ball(opal, x, y - 0.16, z, 0.079, 0.086, 0.079)
  k.ring(pipe, x, y - 0.224, z, 0.079, 0.006, half)
  for (let i = 0; i < 6; i++) {
    const c = Math.cos((i * pi) / 3),
      s = Math.sin((i * pi) / 3)
    k.rod(
      pipe,
      [x + 0.108 * c, y - 0.126, z + 0.108 * s],
      [x + 0.074 * c, y - 0.227, z + 0.074 * s],
      0.004,
      5,
    )
    k.rod(pipe, [x + 0.074 * c, y - 0.227, z + 0.074 * s], [x, y - 0.254, z], 0.004, 5)
  }
}
export function outside(k: Craft, f: Floor, root: T.Group, p: Place, crew: boolean) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  f.region = [-W + 0.06, W - 0.06, -L + 0.066, L - 0.073]
  Object.assign(f.spawn, { x: 0, z: L - 1.123, yaw: 0.049, pitch: -0.092 })
  k.box(crew ? '10/7/8' : lino, 0, -0.064, 0, W * 2, 0.128, 2 * L)
  k.box(chalk, 0, H + 0.056, 0, W * 2, 0.112, L * 2)
  for (const s of sides) {
    panel(k, 0, s * L, 0, 2 * W, H, crew)
    panel(k, s * W, 0, half, 2 * L, H, crew)
    k.box(0x616458, s * 0.604, 1.035, L - 0.063, 0.087, 2.07, 0.152)
    k.box(brass, s * 0.547, 1.017, L - 0.087, 0.023, 2.033, 0.065)
    for (let j = 0; j < 4; j++) k.tube(dark, s * 0.556, 0.214 + j * 0.511, L - 0.124, 0.021, 0.11)
  }
  k.box(0x616458, 0, 2.054, L - 0.064, 1.311, 0.093, 0.159)
  k.merge(leaf(1.084, 0xaaa995), 0, 0, L - 0.096, pi)
  k.box(enamel(crew ? 'E  DECK' : 'G  DECK'), 0, 1.227, L - 0.177, 0.453, 0.119, 0.023, pi)
  const n = Math.round((L * 2) / 0.731)
  for (let i = 1; i < n; i++) {
    const z = -L + (2 * L * i) / n
    k.box(0xd3d1c5, 0, H - 0.051, z, W * 2, 0.094, 0.069)
    k.box(eggshell, 0, H - 0.098, z, W * 2, 0.013, 0.098)
  }
  for (let i = -2; i < 3; i++) {
    const x = i * 0.074 - 0.426
    k.rod(i % 2 ? pipe : 0x90978a, [x, H - 0.167, -L], [x, H - 0.167, L], 0.031, 10)
    for (let j = -4; j <= 4; j++) k.tube(dark, x, H - 0.167, j * L * 0.2, 0.035, 0.023, 1, 12, 0, half)
  }
  for (let j = -4; j <= 4; j++) k.box(pipe, -0.431, H - 0.207, j * L * 0.2, 0.432, 0.012, 0.028)
  for (let j = -2; j <= 2; j++) lamp(k, 0.141, H - 0.113, j * L * 0.389)
  for (const s of sides) lit(root, 0.141, H - 0.508, s * L * 0.397, 2.231, 5.709, 0xffda9f)
  k.box(enamel(crew ? 'TRIMMERS' : 'THIRD CLASS'), 0, 1.684, -L + 0.071, 1.113, 0.249, 0.047)
  for (let i = -2; i <= 2; i++)
    k.rod(pipe, [i * 0.178 - 0.387, 0.877, -L + 0.093], [i * 0.178 - 0.387, H - 0.074, -L + 0.093], 0.024, 10)
  for (const y of [0.298, 0.536, 0.775]) {
    k.rod(pipe, [-0.735, y, -L + 0.113], [0.734, y, -L + 0.113], 0.023)
    for (let i = -8; i <= 8; i++) k.box(angle, i * 0.072, y, -L + 0.112, 0.047, 0.241, 0.155)
  }
  f.add(0, -L + 0.09, 1.58, 0.208)
}
export function sections(
  k: Craft,
  f: Floor,
  root: T.Group,
  p: Place,
  s: number,
  names: string[],
  crew: boolean,
) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  const count = names.length,
    d = (2 * L) / count,
    axis = 0.922
  const open = leaf(0.957, crew ? 0xbbc1b5 : 0xe6ded0)
  for (let j = 0; j < count; j++) {
    const z = -L + (j + 0.5) * d
    if (j) {
      const at = z - d / 2
      // Two entrances to one continuous seamen's room on the port side.
      if (!(crew && j === 2 && s < 0)) {
        panel(k, (s * (W + axis)) / 2, at, 0, W - axis, H, crew)
        f.add((s * (W + axis)) / 2, at, W - axis, 0.117)
      }
    }
    for (const q of sides) {
      const halfD = d / 2 - 0.556,
        u = z + q * (0.556 + halfD / 2)
      panel(k, s * axis, u, half, halfD, H, crew)
      f.add(s * axis, u, 0.131, halfD)
      k.box('0', axis * s, 1.033, z + q * 0.533, 0.151, 2.066, 0.067)
      k.box(brass, axis * s, 1.025, z + q * 0.498, 0.094, 2.05, 0.013)
    }
    // On the side of the door where the open leaf does not cover the wall.
    const plate = d / 2 - 0.556,
      fixtures = new Craft()
    workaday(
      fixtures,
      j * 3 + (s > 0 ? 1 : 0) + (crew ? 2 : 0),
      0,
      0.048,
      plate,
      `${crew ? 'F' : 'E'} ${j * 2 + (s > 0 ? 1 : 2)}`,
    )
    k.merge(fixtures, s * axis, 0, z - s * (0.556 + plate / 2), -s * half)
    k.box(chalk, s * axis, H / 2 + 1.012, z, 0.113, H - 2.024, 1.112)
    k.box('0', s * axis, 2.04, z, 0.151, 0.065, 1.144)
    k.box(enamel(names[j], true), s * 0.842, 2.17, z, 0.846, 0.157, 0.036, -s * half)
    // The door is held open on the corridor side, leaving the head of the berth free.
    k.merge(open, s * 0.806, 0, z + s * 1.064, -s * half)
    f.add(s * 0.788, z + s * 1.064, 0.252, 1.04)
    for (const y of [0.178, 0.986, 1.826]) k.tube(brass, s * 0.806, y, z + s * 0.561, 0.021, 0.114)
    if (crew) {
      for (const u of [2.437, 6.788]) {
        lamp(k, s * u, H - 0.118, z)
        lit(root, s * u, H - 0.568, z, 2.229, 5.444, 0xffdda7)
      }
    } else {
      lamp(k, s * 3.819, H - 0.118, z)
      lit(root, s * 3.819, H - 0.524, z, 2.375, 4.998, 0xffd8a1)
    }
    k.rod(pipe, [s * axis, H - 0.128, z], [s * (W - 0.033), H - 0.128, z], 0.011)
  }
}

export function port(k: Craft, f: Floor, x: number, z: number) {
  const a = new Craft()
  a.put(aperture(0.776, 0.785, 0, 0.258), eggshell, [0, 1.571, 0.063], [1, 1, 0.093])
  a.put(collar(0.341, 0.258), pipe, [0, 1.571, 0.133], [1, 1, 0.079])
  a.put(collar(0.302, 0.245), brass, [0, 1.571, 0.184], [1, 1, 0.055])
  a.tube(dayglass, 0, 1.571, 0.217, 0.25, 0.017, 1, 40, 0, half)
  a.ring(dark, 0, 1.571, 0.228, 0.246, 0.011)
  for (let i = 0; i < 18; i++) {
    const u = Math.cos((pi * i) / 9),
      v = Math.sin((pi * i) / 9)
    a.tube(dark, 0.278 * u, 1.571 + 0.278 * v, 0.221, 0.012, 0.016, 1, 6, 0, half)
  }
  for (const s of sides) {
    a.tube(brass, s * 0.311, 1.578, 0.211, 0.021, 0.154)
    a.rod(brass, [s * 0.311, 1.578, 0.211], [s * 0.344, 1.545, 0.281], 0.012)
    a.ball(dark, s * 0.344, 1.545, 0.281, 0.019)
  }
  k.merge(a, x, 0, z, -Math.sign(x) * half)
  f.add(x - Math.sign(x) * 0.144, z, 0.291, 0.766)
}
