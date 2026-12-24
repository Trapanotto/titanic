import { plasterCeiling } from './ceilings.ts'
import * as T from 'three'
import { Craft, half, sides, pi, brass, cream, dayglass, light, lit } from './craft.ts'
import { border } from './joinery.ts'
import { enamel } from './yard.ts'
import { curve, plate, profile } from './secondTables.ts'
import { pattern } from './secondPatterns.ts'
import { bouquet } from './botany.ts'
import type { Floor } from './walk.ts'

const oak = '2',
  rail = '0',
  cut = 0x754329,
  edge = 0x985d34,
  shadow = 0x4b291b,
  eggshell = 0xf5ead3,
  ivory = 0xd3c4ac
const scroll = curve(
  [
    [0.022, 0, 0],
    [0.117, 0.019, 0],
    [0.188, 0.082, 0],
    [0.259, 0.078, 0],
    [0.288, 0.026, 0],
    [0.247, -0.034, 0],
    [0.208, -0.029, 0],
    [0.209, 0.009, 0],
    [0.242, 0.011, 0],
  ],
  0.013,
  16,
)
const jamb = profile(
  [
    [0.063, 0],
    [0.063, 0.032],
    [0.039, 0.066],
    [0.044, 0.082],
    [0.035, 0.12],
    [0.031, 1.08],
    [0.041, 1.096],
    [0.053, 1.137],
    [0.06, 1.145],
    [0.06, 1.17],
  ],
  12,
)
const mould = profile(
  [
    [0.127, 0],
    [0.134, 0.017],
    [0.116, 0.052],
    [0.089, 0.09],
    [0.095, 0.105],
    [0.084, 0.14],
    [0.084, 0.184],
    [0.094, 0.203],
    [0.071, 0.217],
    [0.075, 0.235],
    [0.065, 0.277],
    [0.065, 1],
  ],
  16,
)
const chiseled = (() => {
  const shape = new T.Shape()
  shape.moveTo(0, -0.49)
  shape.bezierCurveTo(-0.13, -0.13, -0.436, -0.33, -0.49, -0.102)
  shape.quadraticCurveTo(-0.319, -0.1, -0.16, 0.02)
  shape.quadraticCurveTo(-0.44, 0.01, -0.389, 0.29)
  shape.quadraticCurveTo(-0.22, 0.215, -0.167, 0.177)
  shape.quadraticCurveTo(-0.227, 0.371, 0, 0.502)
  shape.quadraticCurveTo(0.227, 0.371, 0.167, 0.177)
  shape.quadraticCurveTo(0.22, 0.215, 0.389, 0.29)
  shape.quadraticCurveTo(0.44, 0.01, 0.16, 0.02)
  shape.quadraticCurveTo(0.319, -0.1, 0.49, -0.102)
  shape.bezierCurveTo(0.436, -0.33, 0.13, -0.13, 0, -0.49)
  return new T.ExtrudeGeometry(shape, {
    depth: 0.047,
    bevelSize: 0.035,
    bevelThickness: 0.045,
    curveSegments: 2,
    bevelSegments: 1,
  })
})()
function cornice(a: Craft, w: number, H: number) {
  for (const [dy, h, dep, mat] of [
    [0.021, 0.064, 0.244, rail],
    [0.068, 0.04, 0.189, cut],
    [0.095, 0.022, 0.153, edge],
    [0.209, 0.21, 0.095, shadow],
    [0.317, 0.023, 0.141, cut],
    [0.346, 0.038, 0.18, rail],
    [0.377, 0.025, 0.153, edge],
    [0.408, 0.033, 0.113, rail],
  ] as const)
    a.box(mat, 0, H - dy, dep * 0.5, w, h, dep)
  const n = Math.round(w / 0.154),
    dx = w / n
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5 - n * 0.5) * dx
    a.box(oak, x, H - 0.206, 0.083, dx * 0.93, 0.189, 0.047)
    a.box(edge, x - dx * 0.437, H - 0.22, 0.121, 0.013, 0.17, 0.018)
    a.put(chiseled, edge, [x, H - 0.215, 0.111], [0.082, 0.147, 0.116])
    a.box(cut, x, H - 0.237, 0.123, 0.006, 0.086, 0.007)
    for (const s of sides) a.box(cut, x + s * dx * 0.2, H - 0.115, 0.064, dx * 0.244, 0.047, 0.111)
  }
}
function raised(a: Craft, x: number, y: number, z: number, w: number, h: number) {
  a.box(rail, x, y, z, w, h, 0.045)
  border(a, x, y, z + 0.02, w, h, shadow, 0.012)
  border(a, x, y, z + 0.032, w - 0.036, h - 0.036, edge, 0.024)
  border(a, x, y, z + 0.044, w - 0.07, h - 0.07, cut, 0.018)
  a.box(rail, x, y, z + 0.031, w - 0.128, h - 0.114, 0.025)
}
function dado(a: Craft, w: number) {
  a.box(rail, 0, 0.506, 0.023, w, 1.014, 0.062)
  a.box(cut, 0, 0.081, 0.071, w, 0.162, 0.113)
  a.box(edge, 0, 0.189, 0.079, w, 0.038, 0.073)
  a.box(rail, 0, 0.68, 0.086, w, 0.073, 0.122)
  a.box(edge, 0, 0.719, 0.102, w, 0.019, 0.11)
  for (const s of sides) raised(a, w * s * 0.25, 0.42, 0.056, w * 0.5 - 0.097, 0.328)
}
function section(a: Craft, x: number, w: number, H: number) {
  const b = new Craft()
  b.box(rail, 0, H / 2, -0.043, w, H, 0.12)
  dado(b, w)
  raised(b, 0, 1.704, 0.054, w - 0.179, 1.664)
  b.box(rail, w * 0.5 - 0.033, 1.667, 0.069, 0.059, 1.839, 0.105)
  b.box(edge, w * 0.5 - 0.033, 1.667, 0.123, 0.028, 1.839, 0.017)
  b.box(rail, 0, 0.799, 0.064, w, 0.137, 0.092)
  a.merge(b, x)
}

const windowShape = (() => {
  const s = new T.Shape()
  s.moveTo(0.274, -0.205)
  s.lineTo(0.274, 0.205)
  s.quadraticCurveTo(0.223, 0.346, 0, 0.359)
  s.quadraticCurveTo(-0.223, 0.346, -0.274, 0.205)
  s.lineTo(-0.274, -0.205)
  s.quadraticCurveTo(-0.223, -0.346, 0, -0.359)
  s.quadraticCurveTo(0.223, -0.346, 0.274, -0.205)
  return new T.ShapeGeometry(s, 8)
})()
function windowPair(w: number, H: number) {
  const a = new Craft()
  a.box(rail, 0, H / 2, -0.046, w, H, 0.128)
  dado(a, w)
  for (const s of sides) {
    const x = 0.511 * s
    a.box(rail, x, 1.648, 0.022, 0.996, 1.159, 0.058)
    for (const [z, scale, mat] of [
      [0.055, 1.23, shadow],
      [0.063, 1.18, brass],
      [0.066, 1.066, cut],
      [0.071, 1, dayglass],
    ] as const)
      a.put(windowShape, mat, [x, 1.592, z], [scale, scale, 1])
    for (const d of sides) {
      a.box(cut, x, 1.592 + d * 0.425, 0.061, 0.116, 0.041, 0.038)
      a.tube(brass, x, 1.592 + d * 0.413, 0.096, 0.015, 0.13, 1, 10, 0, 0, half)
      a.box(brass, x - s * 0.311, 1.592 + d * 0.154, 0.071, 0.031, 0.03, 0.018)
      a.box(brass, x + s * 0.316, 1.592 + d * 0.154, 0.071, 0.031, 0.03, 0.018)
    }
    raised(a, x, 0.88, 0.052, 0.734, 0.199)
    a.box(oak, x, 2.414, 0.086, 1.025, 0.326, 0.108)
    a.box(edge, x, 2.244, 0.126, 1.039, 0.031, 0.078)
    for (const d of sides) {
      a.put(scroll, edge, [x, 2.389, 0.153], [1, 1, 1.17], [0, d < 0 ? pi : 0, 0])
      a.put(chiseled, edge, [x + d * 0.372, 2.383, 0.147], [0.139, 0.182, 0.143], [0, 0, -d * 1.29])
      a.put(chiseled, edge, [x + d * 0.09, 2.376, 0.149], [0.079, 0.163, 0.128], [0, 0, -d * 0.53])
    }
    for (let i = 0; i < 18; i++) a.box(edge, x + (i - 8.5) * 0.0564, 2.596, 0.149, 0.027, 0.056, 0.036)
  }
  for (const x of [-1.004, 0, 1.004]) {
    a.box(shadow, x, 1.667, 0.034, x === 0 ? 0.118 : 0.187, 1.192, 0.101)
    for (const dx of x === 0 ? [0] : [-0.055, 0.055]) a.put(jamb, oak, [x + dx, 1.075, 0.144])
    a.box(rail, x, 1.062, 0.116, 0.19, 0.085, 0.173)
    a.box(rail, x, 2.223, 0.106, 0.19, 0.079, 0.173)
    a.put(chiseled, edge, [x, 0.937, 0.165], [0.147, 0.159, 0.172])
    a.put(chiseled, edge, [x, 0.792, 0.146], [0.088, 0.134, 0.139])
    a.put(chiseled, edge, [x, 2.231, 0.191], [0.123, 0.117, 0.107])
  }
  for (const x of [-1, 1]) {
    const d = (w - 2.18) / 2
    a.box(rail, x * (1.09 + d / 2), 1.66, 0.061, d, 1.913, 0.083)
    raised(a, x * (1.09 + d / 2), 1.705, 0.091, d - 0.069, 1.627)
  }
  a.box(oak, 0, 1.053, 0.104, 2.204, 0.086, 0.177)
  a.box(edge, 0, 1.103, 0.109, 2.235, 0.026, 0.211)
  a.box(rail, 0, 2.527, 0.102, 2.204, 0.086, 0.148)
  return a
}
function entrance(a: Craft, H: number) {
  a.box(rail, 0, 1.021, 0.021, 1.096, 2.038, 0.105)
  for (const s of sides) {
    a.box(rail, s * 0.606, 1.034, 0.074, 0.112, 2.075, 0.127)
    a.box(edge, s * 0.648, 1.034, 0.139, 0.017, 2.075, 0.032)
    raised(a, 0.229 * s, 1.391, 0.083, 0.382, 0.977)
    raised(a, 0.229 * s, 0.467, 0.083, 0.382, 0.606)
  }
  for (const y of [0.244, 1.026, 1.855]) a.tube(brass, -0.539, y, 0.119, 0.014, 0.146)
  // Meets the wall on either side, or daylight shows through the joints.
  a.box(rail, 0, (H + 2.04) * 0.5, 0.042, 1.36, H - 2.04, 0.101)
  a.box(rail, 0, 2.109, 0.099, 1.393, 0.158, 0.127)
  a.box(edge, 0, 2.184, 0.112, 1.437, 0.022, 0.171)
  a.box(enamel('D DECK'), 0, 2.362, 0.113, 0.792, 0.188, 0.04)
  a.box(brass, 0.457, 1.017, 0.124, 0.071, 0.212, 0.03)
  a.rod(brass, [0.457, 1.05, 0.134], [0.457, 1.05, 0.213], 0.015)
  a.rod(brass, [0.457, 1.05, 0.213], [0.337, 1.05, 0.213], 0.015)
  a.ball(brass, 0.337, 1.05, 0.213, 0.022)
  a.tube(shadow, 0.457, 0.964, 0.142, 0.009, 0.008, 1, 12, 0, half)
}
const spandrel = (() => {
  const shape = new T.Shape()
  shape.moveTo(-0.591, 0.16)
  shape.lineTo(-0.591, 0.571)
  shape.lineTo(0.591, 0.571)
  shape.lineTo(0.591, 0.16)
  shape.bezierCurveTo(0.459, 0.61, -0.459, 0.61, -0.591, 0.16)
  return new T.ExtrudeGeometry(shape, {
    curveSegments: 24,
    bevelSize: 0.011,
    bevelThickness: 0.013,
    bevelSegments: 2,
    depth: 0.032,
  })
})()
function sideboard(k: Craft, f: Floor, H: number) {
  const front = -4.219,
    rear = -8.77,
    span = front - rear
  for (const s of sides) {
    const side = new Craft()
    for (let j = -2; j <= 2; j++) section(side, (j * span) / 5, span / 5, H)
    cornice(side, span, H)
    k.merge(side, s * 1.059, 0, (front + rear) * 0.5, s * half)
  }
  const a = new Craft()
  section(a, -0.53, 1.06, H)
  section(a, 0.53, 1.06, H)
  cornice(a, 2.12, H)
  k.merge(a, 0, 0, rear, pi)
  const b = new Craft()
  b.box(rail, 0, H * 0.5, -0.053, 2.12, H, 0.19)
  b.box('0/2/1', 0, 0.542, 0.181, 2.166, 1.084, 0.574)
  b.box(rail, 0, 0.054, 0.201, 2.234, 0.109, 0.575)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.518
    raised(b, x, 0.461, 0.463, 0.454, 0.569)
    raised(b, x, 0.876, 0.463, 0.455, 0.188)
    b.ball(brass, x, 0.872, 0.55, 0.025)
    b.ball(brass, x + (i % 2 === 0 ? 1 : -1) * 0.15, 0.585, 0.55, 0.023)
  }
  b.box('36', 0, 1.067, 0.217, 2.264, 0.065, 0.632)
  b.box(rail, 0, 1.777, 0.088, 2.074, 1.547, 0.119)
  border(b, 0, 1.83, 0.141, 1.237, 1.158, cut, 0.091)
  border(b, 0, 1.83, 0.181, 1.127, 1.061, brass, 0.019)
  b.glass(0, 1.832, 0.195, 1.119, 1.057)
  b.put(spandrel, rail, [0, 1.83, 0.209])
  for (const s of sides) {
    b.put(chiseled, edge, [s * 0.491, 2.316, 0.258], [0.132, 0.16, 0.106], [0, 0, s * 0.793])
    b.put(scroll, edge, [s * 0.319, 2.362, 0.256], [0.559, 0.548, 0.548], [0, s < 0 ? pi : 0, 0])
  }
  for (const s of sides) {
    b.put(jamb, rail, [s * 0.795, 1.103, 0.188], [1.63, 1.194, 1.63])
    b.put(chiseled, edge, [s * 0.764, 2.487, 0.213], [0.263, 0.213, 0.214])
    for (let j = 0; j < 9; j++) {
      const y = 1.108 + j * 0.013
      b.tube(0xf5ede1, s * 0.72, y, 0.366, 0.129, 0.016, 1.08)
      if (j === 8) b.put(plate, pattern('china'), [s * 0.72, y + 0.001, 0.366])
      else b.tube(0x305574, s * 0.72, y + 0.008, 0.366, 0.14, 0.003)
    }
  }
  bouquet(b, 0, 1.102, 0.362)
  cornice(b, 2.12, H)
  k.merge(b, 0, 0, front)
  f.add(0, (rear + front + 0.357) * 0.5, 2.488, span + 0.789)
}
function fittings(k: Craft, f: Floor, W: number, L: number, H: number) {
  const a = new Craft(),
    b = new Craft(),
    c = new Craft()
  for (let j = 0; j < 22; j++) section(a, ((j - 10.5) * W) / 11, W / 11, H)
  for (const s of sides) {
    const w = (W - 0.665) / 11
    for (let j = 0; j < 11; j++) section(b, s * (0.665 + (j + 0.5) * w), w, H)
  }
  entrance(b, H)
  cornice(a, W * 2, H)
  cornice(b, W * 2, H)
  k.merge(a, 0, 0, -L)
  k.merge(b, 0, 0, L, pi)
  const pair = windowPair((L * 2) / 7, H)
  for (let j = -3; j <= 3; j++) c.merge(pair, (j * L * 2) / 7)
  cornice(c, L * 2, H)
  for (const s of sides) {
    k.merge(c, s * W, 0, 0, -s * half)
    for (let j = -3; j <= 3; j++)
      for (const d of sides) {
        const z = (j * L * 2) / 7 + d * 0.511
        k.put(halo, glow, [s * (W - 1.322), 0.012, z], [4.7, 1.83, 1], [-half, 0, 0])
        k.put(halo, glow, [s * (W - 0.229), 1.59, z], [1.84, 2.24, 1], [0, -s * half, 0])
      }
  }
  sideboard(k, f, H)
}

const glow = new T.ShaderMaterial({
  uniforms: { night: dayglass.uniforms.night, haze: dayglass.uniforms.haze, t: dayglass.uniforms.t },
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: `varying vec2 v; varying vec3 wp;
 void main(){
   v=uv*2.-1.;
   vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
   wp=w.xyz;
   gl_Position=projectionMatrix*viewMatrix*w;
 }`,
  fragmentShader: `varying vec2 v; varying vec3 wp; uniform float night,haze,t;
 void main(){
   float r=length(v);
   float shine=pow(max(1.-r,0.),1.95);
   if(wp.y>2.8) gl_FragColor=vec4(1.,.86,.67,shine*.44);
   else{
     float waves=sin(wp.x*6.+wp.z*2.+t*1.1)*sin(wp.z*11.-t*1.26);
     float strength=(.319+.024*waves)*(1.-night)*(1.-haze*.6);
     gl_FragColor=vec4(.738,.893,1.,strength*shine);
   }
 }`,
})
const halo = new T.PlaneGeometry()
const bulb = profile(
  [
    [0, -0.158],
    [0.023, -0.151],
    [0.038, -0.122],
    [0.037, -0.094],
    [0.023, -0.072],
    [0.018, -0.054],
  ],
  14,
)
function lighting(k: Craft, f: Floor, root: T.Group, L: number, H: number) {
  const lamp = new Craft()
  lamp.tube(shadow, 0, -0.061, 0, 0.069, 0.032, 0.416, 16)
  lamp.tube(brass, 0, -0.078, 0, 0.067, 0.006, 1, 16)
  lamp.tube(cut, 0, -0.012, 0, 0.059, 0.024, 1.21, 16)
  lamp.tube(brass, 0, -0.031, 0, 0.022, 0.029, 2.09, 12)
  lamp.tube(brass, 0, -0.048, 0, 0.024, 0.026, 1, 12)
  lamp.put(bulb, light, [0, 0, 0])
  lamp.put(halo, glow, [0, -0.006, 0], [1.517, 1.517, 1], [half, 0, 0])
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      if (!i && j < 0) continue
      const x = i * 3.913,
        z = j * 3.089
      k.merge(lamp, x, H, z)
    }
  for (const s of sides) {
    const x = s * 6.799
    k.box('0/1/12', x, H - 0.11, 0, 0.204, 0.222, L * 2)
    k.box(rail, x, H - 0.207, 0, 0.262, 0.031, L * 2)
    k.box(rail, x, H - 0.022, 0, 0.342, 0.048, L * 2)
    k.box(edge, x, H - 0.184, 0, 0.235, 0.022, L * 2)
    for (const z of [-4.68, -1.56, 1.56, 4.68, 7.8]) {
      k.put(mould, ivory, [x, 0, z], [1, 0.483, 1])
      k.tube(cream, x, 1.407, z, 0.064, 2.554, 1.039, 16)
      k.put(mould, ivory, [x, H - 0.263, z], [1.08, 0.355, 1.08], [pi, 0, 0])
      for (let j = 0; j < 9; j++) {
        const t = (j * 2 * pi) / 9
        k.put(
          chiseled,
          eggshell,
          [x + Math.sin(t) * 0.103, H - 0.362, z + Math.cos(t) * 0.103],
          [0.086, 0.157, 0.069],
          [-0.16, t, 0],
        )
      }
      k.box(eggshell, x, H - 0.249, z, 0.319, 0.052, 0.319)
      k.tube(brass, x, 0.136, z, 0.079, 0.019, 1, 16)
      f.add(x, z, 0.266, 0.266)
    }
  }
  for (const x of [-11.739, -3.913, 3.913, 11.739])
    for (const z of [-6.178, 6.178]) lit(root, x, 2.06, z, 5.18, 12.1, 0xffdfc5)
}

export function hall(k: Craft, f: Floor, root: T.Group, W: number, L: number, H: number) {
  k.box(pattern('linoleum'), 0, -0.064, 0, 2 * W, 0.128, 2 * L)
  // White boarded panels between the deck beams, lit by the lamps under them.
  const at: [number, number][] = []
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i || j >= 0) at.push([i * 3.913, j * 3.089])
  k.box(
    plasterCeiling('panels', 2 * W, 2 * L, [1.3, 1.03], { at, drop: 0.42, base: 0.7, power: 0.9 }),
    0,
    H + 0.048,
    0,
    2 * W,
    0.096,
    2 * L,
  )
  for (let j = -4; j <= 3; j++) {
    const z = (j + 0.5) * 3.089
    if (Math.abs(z) > L - 0.2) continue
    k.box(cream, 0, H - 0.06, z, 2 * W, 0.13, 0.17)
    k.box(cream, 0, H - 0.128, z, 2 * W, 0.018, 0.26)
  }
  fittings(k, f, W, L, H)
  lighting(k, f, root, L, H)
}
