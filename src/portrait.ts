import * as T from 'three'
import { bonnet } from './millinery.ts'
import landmarks from './landmarks.json' with { type: 'json' }
import { brass, costumes, Craft, half, pi, rng, sides } from './craft.ts'

// MediaPipe canonical topology (Apache 2.0). Coordinates are in cm.
// Each vertex is registered to a separate set of measured portrait coordinates.
const faces = new Map<number, T.BufferGeometry>()
const skin = new T.MeshStandardMaterial({ map: costumes[2], roughness: 0.84, side: T.DoubleSide })
const pixels: Uint8ClampedArray[] = []
export function coordinate(side: number, center: number, v: number, offset: number) {
  if (!pixels[side]) {
    const img = costumes[side].image as HTMLImageElement
    if (!img.naturalWidth) return center + offset
    const c = document.createElement('canvas')
    c.width = c.height = 1254
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(img, 0, 0)
    pixels[side] = g.getImageData(0, 0, 1254, 1254).data
  }
  const data = pixels[side]
  // Restrict texture coordinates to the cloth. Keep space for the mip footprint.
  const inside = (x: number) => {
    const i = (Math.round(v) * 1254 + x) * 4
    return data[i + 1] < Math.max(data[i], data[i + 2]) * 1.137 + 4
  }
  const x = Math.round(center + offset)
  const test = (u: number) => inside(u) && inside(u - 3) && inside(u + 3)
  for (let j = 0; j < 56; j++) {
    if (test(x - j)) return x - j
    if (test(x + j)) return x + j
  }
  return center + offset
}
function face(id: number) {
  if (faces.has(id)) return faces.get(id)!
  const g = new T.BufferGeometry()
  const pos: number[] = [],
    uv: number[] = [],
    indices = landmarks.f.flat()
  for (const [i, [x, y, z]] of landmarks.v.entries()) {
    const [u, v] = landmarks.uv[id][i]
    const scale = id === 1 ? 0.97 : id === 5 ? 1.054 : 1
    pos.push(x * 0.0101 * scale, 0.101 + y * 0.0103, z * 0.0106 + 0.038)
    uv.push(u / 1536, 1 - v / 1024)
  }
  // Round the temples back into the hairline and close the lower jaw.
  const ring = landmarks.rings[0]
  let last = ring
  for (let j = 1; j <= 6; j++) {
    const angle = (j * pi) / 12
    const next = ring.map((i) => {
      const idx = pos.length / 3,
        x = pos[i * 3],
        y = pos[i * 3 + 1] - 0.101,
        z = pos[i * 3 + 2]
      pos.push(x * Math.cos(angle), 0.101 + y * Math.cos(angle), z * Math.cos(angle) - 0.108 * Math.sin(angle))
      uv.push(uv[i * 2], uv[i * 2 + 1] + (y < 0 ? -0.003 : 0.005))
      return idx
    })
    for (let i = 0; i < ring.length; i++) {
      const a = (i + 1) % ring.length
      indices.push(last[a], last[i], next[i], last[a], next[i], next[a])
    }
    last = next
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  // Morph corresponding upper and lower eyelid vertices towards a common crease.
  const closed = pos.slice()
  for (const [upper, lower] of [
    [246, 7],
    [161, 163],
    [160, 144],
    [159, 145],
    [158, 153],
    [157, 154],
    [173, 155],
    [398, 382],
    [384, 381],
    [385, 380],
    [386, 374],
    [387, 373],
    [388, 390],
    [466, 249],
  ]) {
    for (let a = 0; a < 3; a++) {
      const edge = pos[upper * 3 + a] * 0.23 + pos[lower * 3 + a] * 0.77
      closed[upper * 3 + a] = edge
      closed[lower * 3 + a] = edge
    }
  }
  g.morphAttributes.position = [new T.Float32BufferAttribute(closed, 3)]
  g.setIndex(indices)
  g.computeVertexNormals()
  faces.set(id, g)
  return g
}
const hats = new Map<number, T.Group>()
export function portrait(head: T.Group, id: number, distant = false) {
  const surface = new T.Mesh(face(id), skin)
  surface.castShadow = surface.receiveShadow = true
  head.add(surface)
  if (distant) {
    // The silhouette is still a solid articulated model beyond the close-up range.
    const k = new Craft()
    const hair = id === 5 ? 0x918679 : 0x331c15
    k.ball(hair, 0, 0.119, -0.031, 0.083, 0.109, 0.094)
    if (id !== 2) {
      const c = [0x211d1c, 0xa3845e, 0, 0x141829, 0x4c4238, 0xdac29a][id]
      k.tube(
        c,
        0,
        0.181,
        0.007,
        id === 1 ? 0.237 : id === 5 ? 0.153 : 0.124,
        0.012,
        1,
        18,
        0,
        0,
        id === 1 ? -0.116 : 0,
      )
      k.tube(c, 0, 0.224, 0, id === 1 ? 0.121 : 0.102, 0.085, 0.956, 16)
      k.tube(id === 1 ? 0x621d29 : 0x191b24, 0, 0.206, 0, id === 1 ? 0.123 : 0.103, 0.025, 1, 16)
    }
    k.bake(head)
    return () => {}
  }
  // Small accessories share rigid geometry across all copies of a character.
  if (!hats.has(id)) {
    const k = new Craft(),
      lady = id === 1,
      rand = rng(41 + id)
    const hair = lady ? '27/2/1' : [0x57321d, 0x321e17, 0x271915, 0x432e26, 0x523222, 0xbdb3a0][id]
    const colour = [0x211d1c, 0xc1a477, 0x1a1514, 0x121b2a, 0x4b3e32, 0xd5b384][id]
    k.ball(0xb57d65, 0, 0.018, -0.018, 0.055, 0.072, 0.067)
    k.ball(hair, 0, 0.131, -0.032, 0.081, 0.096, 0.091)
    k.ball(hair, 0, 0.19, 0.016, 0.076, 0.041, 0.068)
    for (const s of sides) {
      k.ball(id === 4 ? 0xb3785b : 0xcf9379, s * 0.077, 0.099, 0.013, 0.012, 0.029, 0.016)
      k.ball(0xbb795e, s * 0.085, 0.1, 0.017, 0.005, 0.017, 0.009)
      if (lady) k.ball(0xeee4c4, s * 0.083, 0.076, 0.018, 0.006)
      for (let i = 0; i < 9; i++)
        k.ball(
          hair,
          s * (0.064 + 0.009 * Math.sin(i * 0.31)),
          0.175 - i * 0.005,
          0.039 - i * 0.008,
          0.014,
          0.023,
          0.03,
        )
    }
    for (let i = 0; i < 25; i++) {
      const angle = rand() * pi * 2
      k.ball(
        hair,
        0.068 * Math.sin(angle),
        0.183 + rand() * 0.021,
        0.059 * Math.cos(angle) + 0.009,
        0.016,
        0.019,
        0.016,
      )
    }
    if (lady) {
      k.ball(hair, 0, 0.107, -0.113, 0.064, 0.06, 0.047)
      for (let i = 0; i < 23; i++)
        k.ball(
          hair,
          0.051 * Math.sin(i * 0.28),
          0.105 + 0.041 * Math.cos(i * 0.28),
          -0.137,
          0.014,
          0.017,
          0.015,
        )
    }
    if (id !== 2 && !lady) {
      const w = [0.131, 0.208, 0, 0.111, 0.104, 0.153][id]
      const y = id === 4 ? 0.165 : 0.178
      const crown = [0.081, 0.095, 0, 0.067, 0.055, 0.069][id]
      k.tube(id === 5 ? '25/9/2' : colour, 0, y, 0.01, w, 0.009, 1, 52, 0, 0, 0, id === 3 ? 1.21 : 1.06)
      k.tube(
        id === 5 ? '25/7/1' : colour,
        0,
        y + crown * 0.44,
        0.001,
        0.098,
        crown * 0.87,
        id === 3 ? 1.16 : 0.966,
        48,
        0,
        0,
        0,
        1.16,
      )
      k.ball(colour, 0, y + crown * 0.87, 0, id === 3 ? 0.114 : 0.094, id === 0 ? 0.023 : 0.012, 0.111)
      k.tube(lady ? 0x6a192d : 0x211c1a, 0, y + 0.023, 0.001, 0.1, 0.032, 1, 48, 0, 0, 0, 1.16)
      if (id === 3) {
        k.ball(brass, 0, y + 0.038, 0.121, 0.015, 0.018, 0.004)
        k.rod(brass, [-0.065, y + 0.015, 0.096], [0.065, y + 0.015, 0.096], 0.003)
      }
      if (id === 5 || lady) {
        for (let i = 0; i < 7; i++)
          k.ring(i % 2 ? 0xba9055 : 0xc6a56d, 0, y + 0.004, 0.01, w - 0.005 * i, 0.002, half)
        for (let i = 0; i < 6; i++)
          k.ring(0xc9aa74, 0, y + 0.041 + i * 0.004, 0.001, 0.096 - i * 0.00031, 0.0016, half)
      }
    }
    if (id === 0 || id === 5) k.ring(colour, 0, 0.178, 0.01, id === 0 ? 0.128 : 0.153, 0.003, half)
    const g = new T.Group()
    k.bake(g)
    if (lady) bonnet(g)
    hats.set(id, g)
  }
  head.add(hats.get(id)!.clone())
  return (t: number) => {
    const gap = t % 4.617
    surface.morphTargetInfluences![0] = Math.max(0, 1 - Math.abs(gap - 0.118) / 0.097)
  }
}
