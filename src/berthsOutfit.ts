import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, half, sides, dark, cream, rng, type Finish, type XYZ } from './craft.ts'
import { luggage } from './joinery.ts'
import { props } from './clutterProps.ts'
import type { Floor } from './walk.ts'

const steel = new T.MeshStandardMaterial({ color: 0x878883, metalness: 0.51, roughness: 0.47 })
const enamel = new T.MeshStandardMaterial({ color: 0xdcdac9, metalness: 0.23, roughness: 0.35 })
const tick = new RoundedBoxGeometry(0.649, 0.115, 1.903, 2, 0.041)
// Joined top and underside with a pinched seam, woven ripples and stuffed centre.
function padded(cushion: boolean) {
  const g = new T.BufferGeometry(),
    vertices: number[] = [],
    faces: number[] = [],
    uv: number[] = []
  const N = 24,
    M = cushion ? 17 : 24
  const wide = cushion ? 0.269 : 0.334,
    long = cushion ? 0.182 : 0.691
  for (const side of [1, -1])
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const a = (2 * i) / N - 1,
          b = (2 * j) / M - 1
        const contact = (1 - a * a) * (1 - b * b)
        const volume = cushion ? contact ** 0.459 : ((1 - a ** 14) * (1 - b ** 18)) ** 0.363
        const wrinkle =
          0.0037 * Math.sin(b * 17 + a * 6) +
          0.0026 * Math.sin(19 * a + 4 * b) +
          0.0022 * Math.sin(31 * b - 13 * a) * a ** 4
        const pucker = Math.cos(26 * b + 1.42 * a) * a ** 6 + Math.sin(22 * a - b) * b ** 6
        const x = wide * a * (1 - (cushion ? 0.057 : 0.011) * b ** 4) + 0.002 * Math.cos(b * 17) * a ** 4
        const z = long * b * (1 - (cushion ? 0.094 : 0.013) * a ** 4) + 0.003 * Math.sin(17 * a) * b ** 6
        const puff = cushion ? 0.101 * volume * (1 - 0.166 * contact) : 0.062 * volume + 0.009 * (1 - a * a)
        const y = wrinkle + 0.004 * pucker + side * puff * (side > 0 ? 1 : 0.831)
        vertices.push(x, y, z)
        uv.push(i / N, j / M)
        if (i && j) {
          const u = vertices.length / 3 - 1,
            v = u - N - 1
          if (side > 0) faces.push(v - 1, u - 1, v, u - 1, u, v)
          else faces.push(v - 1, v, u - 1, u - 1, v, u)
        }
      }
  g.setIndex(faces)
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
const pillow = padded(true)
const cover = padded(false)
const roll = new RoundedBoxGeometry(0.598, 0.048, 0.303, 2, 0.024)
const sheet = new RoundedBoxGeometry(0.662, 0.038, 0.137, 2, 0.019)
const bolt = new T.SphereGeometry(1, 6, 5)
const metal = 0x535959
const fabrics = new Map<number, T.Material>()
function fabric(tint: number) {
  if (!fabrics.has(tint)) {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const a = c.getContext('2d')!,
      rand = rng(9891)
    a.fillStyle = '#dfdfdf'
    a.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i++) {
      a.fillStyle = i % 2 ? '#ffffffe1' : '#bcbcbcce'
      a.fillRect(i, 0, 1, 256)
      a.fillStyle = i % 2 ? '#ffffff7a' : '#a6a6a647'
      a.fillRect(0, i, 256, 1)
    }
    for (let i = 0; i < 6000; i++) {
      a.fillStyle = rand() > 0.5 ? '#fff4' : '#25170a2a'
      a.fillRect(rand() * 256, rand() * 256, 1 + rand() * 4, 1)
    }
    const map = new T.CanvasTexture(c)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 8
    map.repeat.set(3, 5)
    fabrics.set(
      tint,
      new T.MeshStandardMaterial({ color: tint, map, bumpMap: map, bumpScale: 0.012, roughness: 0.94 }),
    )
  }
  return fabrics.get(tint)!
}
const woolMaterials = new Map<string, T.Material>()
function striped(tint: number, ink: number) {
  const key = tint + '/' + ink
  if (!woolMaterials.has(key)) {
    const material = fabric(tint).clone()
    material.onBeforeCompile = (shader) => {
      shader.uniforms.stripe = { value: new T.Color(ink) }
      shader.vertexShader =
        'varying float warp;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          warp=uv.y+.0017*sin(uv.x*19.); `,
        )
      shader.fragmentShader =
        'varying float warp;uniform vec3 stripe;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float d=min(min(abs(warp-.163)-.004,abs(warp-.19)-.006),min(abs(warp-.871)-.016,abs(warp-.903)-.004));
          float aa=max(.0003,fwidth(warp));
          diffuseColor.rgb=mix(stripe*.79,diffuseColor.rgb,smoothstep(-aa,aa,d));`,
        )
    }
    woolMaterials.set(key, material)
  }
  return woolMaterials.get(key)!
}
const belongings = [
  ['shawl', 'shawlGrey', 'bear', 'knitting', 'cap', 'bundle', 'scarf', 'book', 'coat', 'shawlGreen', 'news'],
  ['cap', 'book', 'news', 'pipe', 'coat', 'scarf', 'letters', 'towel', 'cards', 'bundle'],
] as const
const palettes = [0xb0a88e, 0x8b948e, 0xab9984, 0x8f887c, 0x737976, 0x939d9f]
export const bunkWidth = 0.75,
  bunkLength = 2.018
export function pair(
  k: Craft,
  f: Floor,
  x: number,
  z: number,
  yaw: number,
  access: number,
  index: number,
  crew: boolean,
) {
  const a = new Craft(),
    rand = rng(977 * index + 318),
    angle = Math.abs(Math.sin(yaw)) > 0.5
  const rail = crew ? steel : enamel
  for (const s of sides)
    for (const d of sides) {
      const u = s * 0.348,
        v = d * 0.978
      a.tube(rail, u, 0.923, v, 0.023, 1.831, 1, 12)
      a.tube(metal, u, 0.035, v, 0.031, 0.066, 1, 10)
      a.tube(rail, u, 0.009, v, 0.048, 0.018, 1, 12)
      a.ball(rail, u, 1.834, v, 0.028)
      for (const h of [0.365, 1.362]) {
        a.tube(rail, u, h, v, 0.03, 0.121, 1, 10)
        a.tube(metal, u + s * 0.028, h, v, 0.013, 0.016, 1, 6, 0, 0, half)
      }
    }
  for (const [level, h] of [0.361, 1.358].entries()) {
    const cloth = palettes[(index * 2 + level) % palettes.length]
    const bedding = crew ? cloth : 0xdbd5c2
    const nick = crew ? 0x333c40 : index % 3 === 0 ? 0x812f25 : 0x2f454b
    for (const s of sides) {
      a.box(rail, s * 0.348, h, 0, 0.027, 0.124, 1.944)
      a.box(rail, s * 0.34, h + 0.065, 0, 0.041, 0.018, 1.937)
      a.box(rail, 0, h + 0.115, s * 0.974, 0.696, 0.341, 0.021)
      for (const b of [-0.046, 0.134, 0.281, 0.43])
        a.rod(rail, [-0.35, h + b, s * 0.977], [0.35, h + b, s * 0.977], 0.015)
      for (let j = -5; j <= 5; j++) {
        const u = j * 0.055
        a.tube(metal, u, h + 0.185, s * 0.988, 0.015, 0.004, 1, 9, 0, half)
        a.tube(rail, u, h + 0.357, s * 0.977, 0.007, 0.146, 1, 6)
      }
      for (let i = 0; i < 5; i++)
        a.put(bolt, metal, [s * 0.362, h, -0.847 + 0.419 * i], [0.008, 0.008, 0.008])
    }
    for (let i = -8; i <= 8; i++) a.box(metal, 0, h - 0.03, i * 0.112, 0.696, 0.02, 0.031)
    a.put(tick, fabric(0xeee0c1), [0, h + 0.031, 0])
    a.put(cover, striped(bedding, nick), [0, h + 0.081, 0.258])
    a.put(
      pillow,
      fabric(crew ? 0xdfd2b5 : 0xfff3dd),
      [(rand() - 0.5) * 0.07, h + 0.155, -0.701],
      [1, 1, 1],
      [0, (rand() - 0.5) * 0.257, 0],
    )
    a.put(sheet, fabric(0xf9f0d9), [0, h + 0.151, -0.371])
    if (rand() > 0.36) {
      const folded = fabric(index % 2 ? 0x9a8b6c : 0x596569)
      const askew = (rand() - 0.5) * 0.5,
        off = (rand() - 0.5) * 0.1
      for (let j = 0; j < 2; j++)
        a.put(roll, folded, [off, h + 0.184 + 0.043 * j, 0.531], [1, 1, 1], [0, askew * (1 - 0.3 * j), 0])
    }
    // Whoever sleeps here has left something on the cover. Not in every bunk.
    const left = belongings[crew ? 1 : 0]
    for (const z of [-0.12, 0.23])
      if (rand() > 0.5)
        a.merge(
          props[left[Math.floor(rand() * left.length)]](),
          (rand() - 0.5) * 0.16,
          h + 0.153,
          z,
          rand() * 6.3,
          0.9,
        )
    // A jacket over the end of the bed.
    if (rand() > 0.62) {
      const wool = fabric([0x3a3f47, 0x4d4236, 0x5a5348, 0x2e3a3a][Math.floor(rand() * 4)])
      const at = (rand() - 0.5) * 0.24
      a.put(towel, wool, [at, h + 0.27, 1.004], [1.62, 0.93, 0.9], [0, 0, 0.03])
      a.put(towel, wool, [at, h + 0.33, 0.951], [1.58, 0.6, 0.9], [0, 0, -0.02])
      a.box(wool, at, h + 0.45, 0.977, 0.36, 0.028, 0.075)
      a.put(towel, wool, [at - 0.15, h + 0.22, 1.024], [0.42, 1.12, 1], [0, 0, 0.09])
    }
    for (const s of sides) {
      if (s === access && !level) continue
      a.rod(rail, [0.348 * s, h + 0.277, -0.977], [0.348 * s, h + 0.277, 0.403], 0.016)
      a.rod(rail, [0.348 * s, h + 0.277, 0.403], [0.348 * s, h + 0.065, 0.403], 0.015)
      a.rod(rail, [0.348 * s, h + 0.065, -0.547], [0.348 * s, h + 0.277, -0.547], 0.011)
      a.ball(rail, 0.348 * s, h + 0.277, 0.403, 0.019)
    }
  }
  // Two footboard rungs rather than a ladder projecting into the alley.
  for (const h of [0.869, 1.121]) a.rod(rail, [-0.349, h, 0.977], [0.349, h, 0.977], 0.018)
  if (index % 4 !== 1) {
    const l = new Craft()
    luggage(l, 0, 0, 0, index % 3 === 0)
    a.merge(l, 0, 0, (rand() - 0.5) * 0.87, access * half, 0.89)
  }
  if (crew && index % 3 === 1) {
    // A personal cloth draped over the footboard.
    const rag = fabric(index % 4 === 2 ? 0x766149 : 0xc5c0ac)
    const at = ((index % 3) - 1) * 0.129
    a.put(towel, rag, [at, 0.632, 1.001], [1.143, 0.894, 1])
    a.put(towel, rag, [at, 0.694, 0.952], [1.143, 0.578, 1])
    a.box(rag, at, 0.803, 0.974, 0.256, 0.029, 0.073)
    for (const h of [0.489, 0.514]) a.box(metal, at, h, 1.021, 0.25, 0.008, 0.004)
  }
  a.seats.push({ x: access * 0.274, z: -0.041, yaw: -access * half, pitch: -0.16 })
  a.shade(0, 0, 1.58, 2.81)
  k.merge(a, x, 0, z, yaw)
  f.add(x, z, angle ? bunkLength : bunkWidth, angle ? bunkWidth : bunkLength)
}

const basin = new T.LatheGeometry(
  [
    [0, 0],
    [0.112, 0.001],
    [0.151, 0.019],
    [0.193, 0.061],
    [0.219, 0.126],
    [0.231, 0.134],
    [0.23, 0.144],
    [0.214, 0.144],
    [0.185, 0.075],
    [0.153, 0.042],
    [0.113, 0.024],
    [0, 0.022],
  ].map((a) => new T.Vector2(...a)),
  34,
)
const spout = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    [
      [0, 0.14, -0.143],
      [0, 0.233, -0.143],
      [0, 0.253, -0.107],
      [0, 0.255, -0.022],
      [0, 0.232, 0.009],
      [0, 0.204, 0.01],
    ].map((p) => new T.Vector3(...(p as XYZ))),
  ),
  14,
  0.012,
  10,
  false,
)
const water = new T.MeshStandardMaterial({ color: 0x749891, roughness: 0.14, metalness: 0.51 })
const white = new T.MeshStandardMaterial({ color: 0xe9e4d5, roughness: 0.18 })
const towel = new RoundedBoxGeometry(0.224, 0.39, 0.036, 2, 0.016)
export function station(
  k: Craft,
  f: Floor,
  x: number,
  z: number,
  yaw: number,
  crew: boolean,
  waterLevel = false,
) {
  const a = new Craft(),
    work: Finish = crew ? steel : '0'
  a.box(work, 0, 0.768, 0, 0.83, 0.068, 0.574)
  a.box(work, 0, 0.896, -0.244, 0.822, 0.255, 0.054)
  a.put(basin, white, [0, 0.8, 0.02], [1.085, 1, 0.96])
  a.put(spout, brass, [0, 0.8, 0.021])
  a.tube(brass, 0, 0.941, -0.122, 0.025, 0.18)
  a.rod(brass, [-0.094, 1.026, -0.122], [0.094, 1.026, -0.122], 0.01)
  a.tube(white, 0, 1.045, -0.122, 0.026, 0.025)
  a.tube(dark, 0, 0.826, 0.037, 0.026, 0.009)
  a.tube(brass, 0, 0.643, 0, 0.033, 0.211)
  a.rod(brass, [0, 0.55, 0], [0, 0.55, -0.273], 0.033)
  if (waterLevel) a.tube(water, 0, 0.884, 0.02, 0.201, 0.004, 1, 36, 0, 0, 0, 0.887)
  for (const s of sides) {
    a.tube(metal, 0.373 * s, 0.373, 0.236, 0.019, 0.751)
    a.rod(metal, [s * 0.365, 0.377, 0.23], [s * 0.365, 0.727, -0.231], 0.016)
    a.tube(steel, 0.373 * s, 0.021, 0.236, 0.029, 0.041)
  }
  a.box('1', 0, 1.488, -0.244, 0.526, 0.721, 0.064)
  a.glass(0, 1.488, -0.209, 0.459, 0.658)
  a.box(work, 0, 1.097, -0.184, 0.716, 0.04, 0.189)
  // Every shelf holds something else, in another order.
  const rand = rng(Math.round(x * 131 + z * 717) >>> 0)
  rand()
  const bottles = [0x36594a, 0x70432a, cream, 0x31405c, 0x8a7a5c]
  for (let j = 0; j < 3; j++) {
    if (rand() < 0.3) continue
    const u = j * 0.097 - 0.25 + (rand() - 0.5) * 0.04,
      h = 0.06 + 0.1 * rand()
    a.tube(bottles[Math.floor(rand() * 5)], u, 1.12 + h / 2, -0.163, 0.02 + 0.014 * rand(), h, 1, 14)
    a.tube(rand() > 0.5 ? brass : dark, u, 1.126 + h, -0.163, 0.013, 0.025)
  }
  a.ball(0xcdbea2, 0.304, 0.829, 0.162, 0.063, 0.029, 0.044)
  a.rod(brass, [0.403, 0.697, 0.286], [0.403, 0.697, -0.17], 0.012)
  a.put(towel, fabric(0xdcd6bf), [0.416, 0.512, 0.057], [1, 1, 1], [0, half, 0])
  for (const h of [0.356, 0.37]) a.box(0x834235, 0.435, h, 0.057, 0.002, 0.006, 0.214)
  if (!crew)
    for (const q of sides) {
      const u = q * 0.659
      for (const d of sides) {
        const x = u + d * 0.174
        a.tube(brass, x, 1.58, -0.246, 0.034, 0.042, 1, 14, 0, half)
        a.rod(brass, [x, 1.58, -0.225], [x, 1.58, -0.158], 0.013)
      }
      a.rod(brass, [u - 0.194, 1.58, -0.157], [u + 0.194, 1.58, -0.157], 0.011)
      const fabricWhite = fabric(q > 0 ? 0xe7d7b1 : 0xf7f2db)
      a.put(towel, fabricWhite, [u, 1.308, -0.143], [1.216, 1.514, 1])
      a.put(towel, fabricWhite, [u, 1.414, -0.172], [1.213, 0.882, 1])
      for (let i = -3; i < 4; i++) {
        a.put(
          towel,
          fabricWhite,
          [u + i * 0.038, 1.306 + 0.006 * Math.cos(i * 3), -0.128],
          [0.191, 1.468, 0.717],
        )
      }
      for (const y of [1.05, 1.076]) a.box(q > 0 ? 0x73443b : 0x415356, u, y, -0.113, 0.267, 0.006, 0.004)
    }
  a.tube(enamel, 0.244, 1.17, -0.135, 0.044, 0.107, 0.972, 18)
  a.tube(dark, 0.244, 1.224, -0.135, 0.038, 0.002)
  a.rod('0', [0.241, 1.176, -0.124], [0.277, 1.303, -0.111], 0.006)
  a.box(cream, 0.276, 1.298, -0.105, 0.016, 0.027, 0.011)
  a.shade(0, 0, 1.141, 1.024)
  k.merge(a, x, 0, z, yaw)
  const angle = Math.abs(Math.sin(yaw)) > 0.5
  f.add(x, z, angle ? 0.59 : 0.881, angle ? 0.881 : 0.59)
}

export function locker(k: Craft, f: Floor, x: number, z: number, yaw: number, n: number) {
  const a = new Craft()
  a.box(0x554e40, 0, 0.959, 0, n * 0.329, 1.898, 0.423)
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) * 0.5) * 0.329
    for (const h of [0.534, 1.436]) {
      a.box(0x777663, u, h, 0.222, 0.316, 0.881, 0.042)
      for (let j = 0; j < 6; j++) {
        a.box(0x232b26, u, h + 0.243 + 0.024 * j, 0.244, 0.191, 0.015, 0.006)
        a.box(0x868374, u, h + 0.246 + 0.024 * j, 0.251, 0.197, 0.011, 0.012, 0, 0.356)
      }
      a.box(brass, u, h + 0.12, 0.249, 0.104, 0.055, 0.014)
      a.box(cream, u, h + 0.12, 0.259, 0.09, 0.039, 0.007)
      a.box(steel, u + 0.105, h - 0.087, 0.27, 0.037, 0.118, 0.049)
      a.ring(brass, u + 0.1, h - 0.099, 0.311, 0.021, 0.005)
      a.box(metal, u + 0.1, h - 0.137, 0.309, 0.043, 0.053, 0.023)
    }
  }
  a.shade(0, 0, n * 0.53, 0.873)
  k.merge(a, x, 0, z, yaw)
  const angle = Math.abs(Math.sin(yaw)) > 0.5
  f.add(x, z, angle ? 0.622 : n * 0.329, angle ? n * 0.329 : 0.622)
}
