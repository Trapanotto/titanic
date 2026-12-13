import * as T from 'three'
import { Craft, pi, rng, type XYZ } from './craft.ts'

// A regular cloth surface, parameterised across the width and then from
// the head towards the foot. Its UVs stay on the fabric through each fold.
function textile(name: string, nx: number, nz: number, at: (u: number, v: number) => XYZ) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / nz
      positions.push(...at(u, v))
      uv.push(u, 1 - v)
      const p = j * (nx + 1) + i
      if (i && j) indices.push(p - nx - 2, p - 1, p, p - nx - 2, p, p - nx - 1)
    }
  const g = new T.BufferGeometry()
  g.name = 'Linen / ' + name
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
// Cylindrical perimeter with squared corners, gathered side seams and
// a depressed centre on each end of the feather pillow.
const edge = (t: number) => (Math.abs(t) < 1e-6 ? 0 : Math.sign(t) * Math.pow(Math.abs(t), 0.414))
export const pillow = textile('feather pillow', 48, 16, (u, v) => {
  const a = pi * 2 * u,
    h = (v - 0.5) * pi,
    b = Math.sin(h)
  const radius = Math.pow(Math.cos(h), 0.61) * (1 - 0.041 * Math.exp(-180 * b * b))
  const x = radius * edge(Math.cos(a)),
    z = radius * edge(Math.sin(a))
  const corners = Math.pow(x * z, 4)
  // Whole periods keep the two copies of the UV seam coincident.
  const pinch = 0.009 * Math.sin(15 * a + 4 * h) * Math.sin(9 * a - 3 * h) * radius
  return [x * 0.411, b * (0.109 - 0.032 * corners) + pinch + 0.036 * corners, z * 0.229]
})

function woven(name: string, base: number, accent: number, plaid = false) {
  const a = new T.Color(base).convertLinearToSRGB(),
    b = new T.Color(accent).convertLinearToSRGB(),
    c = new T.Color()
  const trim = new T.Color(0xb3884e).convertLinearToSRGB()
  const width = 256,
    height = 128
  const data = new Uint8Array(width * height * 4),
    random = rng(137)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const stripe = (p: number) =>
        p < 6 ? 0.88 : p < 10 ? 0.16 : p < 14 ? 0.7 : p > 45 && p < 49 ? 0.37 : 0
      const fibre = 0.94 + 0.047 * Math.sin(((x - 2 * y) * pi) / 2) + 0.09 * random()
      const tint = plaid
        ? (stripe((2 * x) % 64) + stripe((2 * y) % 64)) / 2
        : stripe(Math.abs(2 * y - 29)) * 0.88
      c.copy(a).lerp(b, tint).multiplyScalar(fibre)
      if (plaid && ((2 * x + 26) % 64 < 2 || (2 * y + 26) % 64 < 2)) c.lerp(trim, 0.64)
      const i = (y * width + x) * 4
      data[i] = Math.min(255, c.r * 255)
      data[i + 1] = Math.min(255, c.g * 255)
      data[i + 2] = Math.min(255, c.b * 255)
      data[i + 3] = 255
    }
  const map = new T.DataTexture(data, width, height)
  map.name = name
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 8
  map.needsUpdate = true
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.93,
    bumpMap: map,
    bumpScale: 0.0016,
    side: T.DoubleSide,
  })
}
const swatches = new Map<string, T.Material>()
function swatch(name: string, base: number, accent: number, plaid = false) {
  if (!swatches.has(name)) swatches.set(name, woven(name, base, accent, plaid))
  return swatches.get(name)!
}
function ripples(x: number, z: number) {
  return (
    0.007 * Math.sin(11 * x + 5 * z) * Math.cos(18 * z - 4 * x) +
    Math.pow(Math.abs(x), 3) * 0.011 * Math.sin(52 * z + 8 * x) +
    0.002 * Math.sin(29 * x + 13 * z)
  )
}
const quilt = textile('tucked cover', 24, 18, (u, v) => {
  const x = u * 2 - 1,
    z = 2 * v - 1
  return [
    0.474 * x,
    0.153 +
      ripples(x, z) +
      0.014 * (1 - x * x) * (1 - z * z) -
      0.065 * Math.pow(x, 18) -
      0.052 * Math.pow(z, 14),
    0.399 + 0.556 * z,
  ]
})
const cuff = textile('folded sheet', 26, 9, (u, v) => {
  const x = 2 * u - 1
  return [
    0.47 * x,
    0.16 +
      0.017 * Math.sin(pi * v) +
      ripples(x, -1) * 0.55 -
      0.064 * Math.pow(x, 16) -
      0.04 * Math.pow(1 - v, 8),
    -0.242 + 0.228 * v + 0.005 * Math.cos(x * 11),
  ]
})
const blanket = textile('travel rug', 32, 14, (u, v) => {
  const x = 2 * u - 1
  return [
    x * 0.432,
    0.195 + ripples(x, v) - 0.032 * x ** 12 - 0.018 * Math.pow(2 * v - 1, 8),
    0.653 + 0.427 * (v - 0.5) + 0.011 * Math.sin(x * 5),
  ]
})
export const towel = textile('hung towel', 24, 16, (u, v) => {
  const x = 2 * u - 1
  return [
    x * (0.116 + 0.034 * v),
    -v * 0.571 + 0.011 * Math.sin(x * 11) * v,
    0.039 + 0.019 * Math.cos(x * 11 + v) + 0.017 * v * v,
  ]
})
export function hangingTowel(k: Craft, x: number, y: number, z: number) {
  k.put(towel, swatch('Damask towel', 0xf1e5ca, 0x34496a), [x, y, z])
}
export function dressBerth(k: Craft, x: number, y: number, z: number, kind: string, variation: number) {
  const first = kind === 'class1' || kind === 'officers'
  k.put(quilt, first ? '32' : kind === 'crew' ? 0x879485 : 0xe7decd, [x, y, z])
  k.put(cuff, swatch('Hemstitched sheet', 0xfff7e3, 0xc8b79f), [x, y, z])
  if (first || variation % 3 === 2) return
  const rug =
    variation % 2 === 0
      ? swatch('Bottle green', 0x233f36, 0xa4a888, true)
      : swatch('Claret', 0x6e2d2b, 0xccaf7c, true)
  k.put(blanket, rug, [x, y, z])
}
