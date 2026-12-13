import * as T from 'three'
import { Craft, brass, half, pi, sides, finish, type Finish, type XYZ } from './craft.ts'
import type { Member } from './cast.ts'

const crystal = new T.MeshPhysicalMaterial({
  color: 0xbfd8e6,
  roughness: 0.09,
  opacity: 0.036,
  transparent: true,
  depthWrite: false,
  clearcoat: 0.21,
})
export function spectacles(k: Craft, m: Member) {
  const tone = m.face === 4 ? 0x807566 : brass
  const rim = (m.eyes ?? 1) * 0.0318
  for (const s of sides) {
    const lens = (a: number): XYZ => [
      s * (rim + 0.022 * Math.cos(a)),
      0.126 + 0.0185 * Math.sin(a),
      0.099 - 0.004 * Math.cos(a),
    ]
    for (let i = 0; i < 44; i++) k.rod(tone, lens((pi * i) / 22), lens((pi * (i + 1)) / 22), 0.00102, 6)
    k.ball(crystal, rim * s, 0.126, 0.099, 0.0218, 0.0183, 0.0028)
    const temples: XYZ[] = [
      lens(0),
      [s * 0.063, 0.127, 0.093],
      [s * 0.077, 0.131, 0.083],
      [s * 0.081, 0.132, 0.027],
      [s * 0.081, 0.128, 0.001],
      [s * 0.079, 0.117, -0.005],
      [s * 0.078, 0.101, -0.006],
    ]
    for (let j = 1; j < temples.length; j++) k.rod(tone, temples[j - 1], temples[j], 0.00102, 6)
    k.ball(tone, s * 0.064, 0.127, 0.093, 0.0022)
    k.rod(tone, lens(pi), [s * 0.006, 0.133, 0.104], 0.00126)
    k.rod(tone, [s * 0.006, 0.133, 0.104], [0, 0.134, 0.106], 0.00126)
  }
}

// Shape both the lip and the crown from curved sections. Raise the sides
// on a bowler, pinch the front of a felt crown and fold a cap over its peak.
const headgear = new Map<number, T.BufferGeometry>()
// Pieced herringbone wool, darker along the eight panel seams.
const tweed = new T.MeshStandardMaterial({ color: 0x634d39, roughness: 0.84, side: T.DoubleSide })
tweed.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 weave;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
  weave=uv;`,
    )
  shader.fragmentShader =
    'varying vec2 weave;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
  float tile=abs(fract(weave.x*8.)-.5);
  float stripe=abs(fract(weave.x*91.)-.5);
  float pattern=weave.y*195.+stripe*3.;
  float grain=fract(sin(dot(floor(weave*vec2(1180.,510.)),vec2(12.9898,78.233)))*43758.545);
  float seam=1.-smoothstep(.47,.497,tile);
  float stitch=smoothstep(.432,.465,tile)*smoothstep(.2,.4,fract(weave.y*44.));
  float visible=1.-smoothstep(.17,.94,fwidth(weave.x)*154.);
  diffuseColor.rgb*=.68+.37*seam+visible*(.13*sin(pattern*6.283)+.39*(grain-.5)+.33*stitch);
  `,
    )
}
export function hat(k: Craft, m: Member, identity: number) {
  const straw = m.hat === 'straw',
    flat = m.hat === 'flat',
    fedora = m.hat === 'fedora'
  const material: Finish = straw ? '25/8/2' : (m.hatTone ?? (flat ? 0x513b2b : 0x2d2621))
  const band = m.ribbon ?? (straw ? 0x2a221b : 0x1d1817)
  const y = flat ? 0.174 : 0.183
  const w = straw ? 0.149 : fedora ? 0.155 : flat ? 0.104 : 0.136
  if (!headgear.has(identity)) {
    const g = new T.BufferGeometry()
    const p: number[] = [],
      uv: number[] = [],
      indices: number[] = []
    // Radius, height, longitudinal depth
    const crown: XYZ[] = straw
      ? [
          [0.102, 0, 1.142],
          [0.101, 0.057, 1.14],
          [0.099, 0.065, 1.14],
          [0.094, 0.069, 1.14],
          [0.001, 0.069, 1.14],
        ]
      : fedora
        ? [
            [0.103, 0, 1.16],
            [0.102, 0.034, 1.16],
            [0.094, 0.072, 1.164],
            [0.09, 0.095, 1.19],
            [0.085, 0.102, 1.2],
            [0.072, 0.105, 1.17],
            [0.064, 0.101, 1.17],
            [0.043, 0.082, 1.21],
            [0.001, 0.08, 1.22],
          ]
        : flat
          ? [
              [0.088, 0, 1.14],
              [0.108, 0.018, 1.184],
              [0.114, 0.029, 1.21],
              [0.109, 0.043, 1.2],
              [0.093, 0.062, 1.18],
              [0.06, 0.071, 1.14],
              [0.001, 0.074, 1.12],
            ]
          : [
              [0.104, 0, 1.13],
              [0.104, 0.034, 1.13],
              [0.103, 0.053, 1.13],
              [0.1, 0.066, 1.14],
              [0.092, 0.076, 1.144],
              [0.075, 0.086, 1.156],
              [0.057, 0.093, 1.14],
              [0.036, 0.097, 1.14],
              [0.001, 0.098, 1.14],
            ]
    const profile: XYZ[] = [
      [0.099, -0.006, 1.13],
      [w * 0.96, -0.007, 1.066],
      [w, -0.005, 1.061],
      [w, 0.001, 1.061],
      [w * 0.969, 0.003, 1.06],
      [0.103, 0.003, 1.138],
      ...crown,
    ]
    const count = flat ? 128 : 76
    for (const [i, [r, h, d]] of profile.entries())
      for (let j = 0; j <= count; j++) {
        const angle = (j / count) * pi * 2 + pi,
          s = Math.sin(angle),
          c = Math.cos(angle)
        const lip =
          i < 6 && !flat
            ? (straw ? 0 : fedora ? 0.018 * s * s - 0.008 * c : 0.033 * s ** 4) *
              Math.max(0, (r - 0.104) / (w - 0.104))
            : 0
        const crease = fedora
          ? Math.exp(-(((Math.abs(s) - 0.54) / 0.32) ** 2)) * Math.max(0, c) * Math.max(0, h) * 0.28
          : 0
        const tip = flat && i < 6 ? 0.031 * Math.max(0, c) ** 2 : 0
        const v = p.length / 3
        const gather =
          flat && i > 6
            ? Math.min(0.0036, r * 0.37) *
              (0.31 * Math.cos(8 * angle) - Math.max(0, Math.cos(8 * angle)) ** 8 - 0.15 * Math.sin(14 * angle))
            : 0
        const slope = flat ? c * r * 0.167 + s * r * 0.063 + (0.0018 * Math.sin(angle * 3) * r) / 0.111 : 0
        p.push((r - crease + gather) * s, h + lip - slope + gather * 0.81, (r - crease + gather) * d * c + tip)
        uv.push(j / count, i / profile.length)
        if (i && j) indices.push(v - count - 2, v - count - 1, v, v - count - 2, v, v - 1)
      }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    headgear.set(identity, g)
  }
  const fabric = flat ? tweed : finish(material)
  fabric.side = T.DoubleSide
  k.put(headgear.get(identity)!, fabric, [0, y, 0.001], [1, 1, 1])
  if (flat) {
    k.ball(0x503e2c, 0, y + 0.076, 0, 0.008, 0.005, 0.008)
    return
  }
  const r = straw ? 0.103 : 0.106
  k.tube(band, 0, y + 0.018, 0.001, r, 0.031, 0.996, 68, 0, 0, 0, 1.14)
  k.tube(band, 0, y + 0.034, 0.001, r + 0.0004, 0.002, 1, 68, 0, 0, 0, 1.14)
  k.box(band, r, 0.019 + y, -0.018, 0.009, 0.021, 0.044)
  k.box(band, r + 0.004, 0.018 + y, -0.013, 0.004, 0.031, 0.011)
  if (straw)
    for (let i = 0; i < 7; i++)
      k.ring(0xc4a267, 0, y + 0.038 + i * 0.004, 0.001, 0.099 - 0.0004 * i, 0.0018, half)
}
