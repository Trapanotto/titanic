import * as T from 'three'
import { cast } from './cast.ts'
import { complexion, features, expression } from './expression.ts'
import { details } from './profile.ts'
import { roundProfile } from './jaw.ts'
import { onPhone } from './assets.ts'
import { spectacles, hat } from './outfitter.ts'
import { bonnet } from './millinery.ts'
import { portraitData } from './portraitData.ts'
import source from './landmarks.json' with { type: 'json' }
import { brass, costumes, Craft, pi, sides } from './craft.ts'

// MediaPipe canonical topology (Apache 2.0). Coordinates are in cm.
// Each vertex is registered to a separate set of measured portrait coordinates.
const landmarks = portraitData(source)
const faces = new Map<number, T.BufferGeometry>()
// The tailor only samples a few horizontal seams. Keep their cloth masks
// instead of retaining two complete RGBA copies of the costume photographs.
const atlasWidth = 1254
class Cloth {
  readonly rows = new Map<number, Uint8Array>()
  readonly pixels = new Uint16Array(atlasWidth)
  readonly width: number
  constructor(width: number) {
    this.width = width
    const scale = width / atlasWidth
    for (let i = 0; i < atlasWidth; i++) this.pixels[i] = (i + 0.5) * scale
  }
}
const seams = new WeakMap<HTMLImageElement, Cloth>()
let scan: CanvasRenderingContext2D | undefined
function clothRow(img: HTMLImageElement, { rows, width }: Cloth, y: number) {
  const cached = rows.get(y)
  if (cached) return cached
  if (!scan) {
    const c = document.createElement('canvas')
    c.width = atlasWidth
    c.height = 1
    scan = c.getContext('2d', { willReadFrequently: true })!
  }
  scan.clearRect(0, 0, width, 1)
  scan.drawImage(img, 0, -y)
  const data = scan.getImageData(0, 0, width, 1).data
  const mask = new Uint8Array(width)
  for (let x = 0; x < width; x++) {
    const i = x * 4
    mask[x] = Number(data[i + 1] < Math.max(data[i], data[i + 2]) * 1.137 + 4)
  }
  rows.set(y, mask)
  return mask
}
export function coordinate(side: number, center: number, v: number, offset: number) {
  const img = costumes[side].image as HTMLImageElement
  let cloth = seams.get(img)
  if (!cloth) {
    if (!img?.naturalWidth) return center + offset
    seams.set(img, (cloth = new Cloth(img.naturalWidth)))
  }
  // The mobile atlas is smaller. Sample its native pixels but return the
  // original design coordinates used by the mesh and its seam clearance.
  const pixel = cloth.pixels
  const y = pixel[Math.round(v)]
  if (y === undefined) return center + offset
  const row = clothRow(img, cloth, y)
  // Restrict texture coordinates to the cloth. Keep space for the mip footprint.
  const x = Math.round(center + offset)
  const test = (u: number) => row[pixel[u]] && row[pixel[u - 3]] && row[pixel[u + 3]]
  for (let j = 0; j < 56; j++) {
    if (test(x - j)) return x - j
    if (j && test(x + j)) return x + j
  }
  return center + offset
}
function face(identity: number, distant: boolean) {
  const key = identity * 2 + Number(distant)
  const member = cast[identity],
    id = member.face
  if (faces.has(key)) return faces.get(key)!
  const g = new T.BufferGeometry()
  const pos: number[] = [],
    uv: number[] = [],
    secondary: number[] = [],
    indices = landmarks.f.slice()
  const primary = landmarks.uv[id]
  const donor = landmarks.uv[member.donor ?? id]
  // The outer jaw and the more local changes to cheek, lower lip and
  // bridge use independent falloffs. Preserve central eye and lip seams.
  const length = 1 + 0.061 * Math.cos(identity * 2.13 + 0.29)
  const cheekbone = Math.sin(identity * 8.624 + 0.94)
  const cupid = Math.cos(identity * 7.17 - 1.52)
  const flare = Math.sin(identity * 3.717 + 1.5)
  const cheekWidth = 1 + (id === 1 ? 0.039 : 0.018) * cheekbone
  const forehead = Math.sin(identity * 4.793)
  for (let i = 0; i < landmarks.v.length / 3; i++) {
    const x = landmarks.v[3 * i],
      y = landmarks.v[3 * i + 1],
      z = landmarks.v[3 * i + 2]
    const u = primary[2 * i],
      v = primary[2 * i + 1]
    const u2 = donor[2 * i],
      v2 = donor[2 * i + 1]
    const scale = id === 1 ? 0.968 : id === 5 ? 1.037 : 1
    const f = (center: number, width: number) => Math.exp(-(((y - center) / width) ** 2))
    const jaw = f(-6.64, 2.89),
      brow = f(5.45, 3.29)
    const eye = f(2.68, 1.57) * Math.exp(-(((Math.abs(x) - 3.11) / 1.75) ** 2))
    const nose = f(-0.73, 2.26) * Math.exp(-((x / 1.13) ** 2))
    const chin = f(-9.32, 2.188)
    const cheek = f(-0.34, 2.83) * Math.exp(-(((Math.abs(x) - 4.47) / 2.74) ** 2))
    const mouth = f(-4.24, 1.46) * Math.exp(-((x / 3.14) ** 4))
    const tip = f(-1.34, 1.09) * Math.exp(-((x / 1.84) ** 2))
    const breadth =
      scale *
      (1 +
        jaw * ((member.jaw ?? 1) - 1.04) +
        brow * ((member.brow ?? 1) - 1) +
        eye * ((member.eyes ?? 1) - 1) +
        cheek * (cheekWidth - 1) +
        0.083 * mouth * cupid +
        0.119 * tip * flare)
    const px =
      x * 0.0101 * breadth + 0.00071 * nose * cheekbone + Math.sign(x) * (id === 2 ? 0.00105 : 0.00207) * eye
    const py =
      0.101 +
      y * 0.01033 +
      (0.009 - (length - 1) * 0.056) * chin +
      eye * (y - 2.66) * 0.00084 +
      0.0018 * tip * cupid +
      0.0016 * cheek * flare +
      mouth * (0.00045 * x * cheekbone + 0.00052 * x * x) +
      (id === 1 ? 0.00037 * flare * (Math.abs(x) - 3.1) * eye : 0)
    const pz =
      0.038 +
      z * 0.0106 +
      0.028 * nose * ((member.nose ?? 1) - 1) +
      chin * ((member.chin ?? 1) * 0.037 - 0.039) -
      0.0028 * jaw +
      0.0017 * eye +
      0.0032 * cheek * cheekbone +
      0.0017 * mouth * flare +
      0.0018 * brow * forehead
    // Slight mastoid depression directly below the root of the ear.
    // Keeps the cheek mesh behind the concha across different builds.
    const concha = Math.abs(x) > 6.5 ? Math.exp(-((y / 2.35) ** 2 + ((z + 2.49) / 1.91) ** 2)) : 0
    pos.push(px - Math.sign(x) * 0.00247 * concha, py, pz)
    uv.push(u / 1536, 1 - v / 1024)
    secondary.push(u2 / 1536, 1 - v2 / 1024, (member.blend ?? 0) * (1 - 0.95 * eye))
  }
  // Round the temples back into the hairline and close the lower jaw.
  const ring = landmarks.rings[0]
  let last = ring
  const count = distant ? 6 : 14
  for (let j = 1; j <= count; j++) {
    const angle = (j * pi) / (2 * count)
    const next = ring.map((i) => {
      const idx = pos.length / 3,
        x = pos[i * 3],
        y = pos[i * 3 + 1] - 0.101,
        z = pos[i * 3 + 2]
      // The underside turns under the chin first, then rises into the
      // digastric triangle. The broad mandibular angle meets the ear.
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const jaw = T.MathUtils.smoothstep(-y, 0.024, 0.069)
      const under = jaw * Math.exp(-((x / 0.044) ** 2))
      const d = 0.106 - 0.007 * jaw
      const throat = Math.exp(-(((angle - 0.59) / 0.26) ** 2))
      const py =
        0.101 + y * c + under * (0.007 * Math.sin(2 * angle) - 0.003 * Math.sin(4 * angle) - 0.0065 * throat)
      pos.push(x * c * (1 - 0.14 * jaw * s), py, z * c - d * s)
      const nearEar = Math.abs(x) > 0.052
      const shift = nearEar ? Math.min(38, s * 53) : s * 13
      const v = primary[2 * i + 1]
      const u = primary[2 * i]
      uv.push((u - Math.sign(x) * shift) / 1536, 1 - (v + Math.min(13, s * 19)) / 1024)
      secondary.push(secondary[i * 3], secondary[i * 3 + 1], secondary[i * 3 + 2] * Math.max(0, 1 - s * 2.72))
      return idx
    })
    for (let i = 0; i < ring.length; i++) {
      const a = (i + 1) % ring.length
      indices.push(last[a], last[i], next[i], last[a], next[i], next[a])
    }
    last = next
  }
  if (!distant) roundProfile(pos, uv, secondary, indices)
  features(g, pos, uv, secondary, indices, identity, distant)
  g.setIndex(indices)
  g.computeVertexNormals()
  faces.set(key, g)
  return g
}
const hats = new Map<number, T.Group>()
export function portrait(head: T.Group, identity: number, distant = false) {
  const member = cast[identity],
    id = member.coat
  const surface = new T.Mesh(face(identity, distant), complexion(identity))
  surface.castShadow = surface.receiveShadow = true
  head.add(surface)
  if (distant) {
    // The silhouette is still a solid articulated model beyond the close-up range.
    const k = new Craft()
    // A ball for the hair passes on a phone. On a large screen it looks like a bathing cap.
    if (onPhone()) k.ball(member.hair, 0, 0.119, -0.031, 0.083, 0.109, 0.094)
    else details(head, identity, face(identity, false))
    if (member.hat !== 'bare') {
      const c = member.hatTone ?? [0x211d1c, 0xa3845e, 0, 0x141829, 0x4c4238, 0xdac29a][id]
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
  details(head, identity, surface.geometry)
  head.add(headwear(identity))
  return expression(surface, member.face, identity)
}
// Small accessories share rigid geometry across all copies of a character.
export function headwear(identity: number, [ex, ey, ez] = [0.0755, 0.0665, 0.021]) {
  const member = cast[identity],
    id = member.coat
  if (!hats.has(identity)) {
    const k = new Craft(),
      lady = id === 1
    const colour = [0x211d1c, 0xc1a477, 0x1a1514, 0x121b2a, 0x4b3e32, 0xd5b384][id]
    if (lady) {
      for (const s of sides) {
        k.ball(0xeee4c4, s * ex, ey, ez, 0.0048)
        k.ball(brass, s * ex, ey + 0.006, ez, 0.0022)
      }
    }
    if (member.glasses) spectacles(k, member)
    if (member.hat !== 'bare' && !lady && id !== 3) hat(k, member, identity)
    if (id === 3) {
      const y = 0.178
      k.tube(colour, 0, y, 0.01, 0.111, 0.009, 1, 52, 0, 0, 0, 1.21)
      k.tube(colour, 0, y + 0.029, 0.001, 0.098, 0.058, 1.16, 48, 0, 0, 0, 1.16)
      k.ball(colour, 0, y + 0.058, 0, 0.114, 0.012, 0.111)
      k.tube(0x211c1a, 0, y + 0.023, 0.001, 0.1, 0.032, 1, 48, 0, 0, 0, 1.16)
      k.ring(brass, 0, y + 0.041, 0.131, 0.017, 0.002)
      for (let j = 0; j <= 16; j++) {
        const a0 = (j - 8) * 0.062,
          a1 = a0 + 0.061
        const point = (a: number): [number, number, number] => [
          0.109 * Math.sin(a),
          y + 0.016 + 0.024 * a * a,
          0.128 * Math.cos(a),
        ]
        k.rod(brass, point(a0), point(a1), 0.0023)
      }
      k.ball(brass, 0, y + 0.038, 0.129, 0.015, 0.018, 0.004)
      k.rod(brass, [-0.065, y + 0.015, 0.096], [0.065, y + 0.015, 0.096], 0.003)
    }
    const g = new T.Group()
    k.bake(g)
    if (lady && member.hat !== 'bare') bonnet(g, member)
    hats.set(identity, g)
  }
  return hats.get(identity)!.clone()
}
