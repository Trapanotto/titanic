import * as T from 'three'
import type { Role } from './itinerary.ts'

// Face and coat index the registered portraits and garment patterns. Their
// identities are independent. Alter the actual mesh proportions in addition
// to selecting a cut, a fabric and a style of hair or headwear.
export type Member = {
  coat: number
  face: number
  donor?: number
  blend?: number
  hair: number
  build?: number
  jaw?: number
  brow?: number
  nose?: number
  eyes?: number
  chin?: number
  complexion?: number
  iris?: number
  jacket?: number
  lower?: number
  hat: 'bowler' | 'straw' | 'fedora' | 'sailor' | 'plume' | 'rose' | 'peaked' | 'flat' | 'bare'
  hatTone?: number
  ribbon?: number
  glasses?: boolean
  whiskers?: boolean
}
export const cast: Member[] = [
  { coat: 0, face: 0, hair: 0x724523, hat: 'bowler', jaw: 1.08, nose: 1.08, brow: 0.94, whiskers: true },
  { coat: 1, face: 1, hair: 0x4b2617, hat: 'plume', jaw: 0.91, eyes: 1.03, nose: 0.93, chin: 0.93 },
  { coat: 2, face: 2, hair: 0x36211c, hat: 'bare', brow: 1.02, chin: 0.94, build: 0.97 },
  { coat: 3, face: 3, hair: 0x60361f, hat: 'peaked', jaw: 1.08, brow: 1.02, build: 1.046, whiskers: true },
  { coat: 4, face: 4, hair: 0x4e2d18, hat: 'flat', jaw: 1.053, eyes: 1.055, nose: 1.16, build: 1.062 },
  {
    coat: 5,
    face: 5,
    hair: 0xd9ccba,
    hat: 'straw',
    jaw: 1.018,
    nose: 1.14,
    chin: 1.03,
    build: 1.05,
    whiskers: true,
  },
  {
    coat: 5,
    face: 2,
    donor: 0,
    blend: 0.24,
    hair: 0x593221,
    hat: 'fedora',
    hatTone: 0x594639,
    jacket: 0xb39b86,
    lower: 0x9b8d7d,
    glasses: true,
    eyes: 0.956,
    jaw: 0.916,
    brow: 0.94,
    nose: 1.05,
    build: 0.96,
  },
  {
    coat: 0,
    face: 5,
    donor: 3,
    blend: 0.23,
    hair: 0xc3ac93,
    hat: 'bowler',
    hatTone: 0x473329,
    jaw: 1.067,
    brow: 1.042,
    eyes: 1.026,
    build: 1.112,
    glasses: true,
    whiskers: true,
    jacket: 0xb6cce4,
    lower: 0xbcc2cc,
  },
  {
    coat: 5,
    face: 3,
    donor: 0,
    blend: 0.37,
    hair: 0x6e3825,
    hat: 'bare',
    jaw: 1.07,
    brow: 1.03,
    eyes: 1.018,
    nose: 1.19,
    chin: 0.96,
    whiskers: true,
    jacket: 0x9bb19d,
    lower: 0x768472,
  },
  {
    coat: 0,
    face: 2,
    donor: 4,
    blend: 0.28,
    hair: 0x34211b,
    hat: 'straw',
    ribbon: 0x601921,
    jaw: 1.03,
    eyes: 1.04,
    nose: 1.034,
    chin: 1.075,
    build: 1.018,
    complexion: 0xedd4bc,
    iris: 0x90a1a4,
  },
  {
    coat: 1,
    face: 1,
    donor: 2,
    blend: 0.23,
    hair: 0x823d21,
    hat: 'rose',
    hatTone: 0x233647,
    ribbon: 0x93b5b9,
    jaw: 1.012,
    brow: 0.959,
    chin: 1.045,
    eyes: 0.944,
    nose: 1.04,
    iris: 0x77939e,
    jacket: 0x58778a,
    lower: 0x5d9fb5,
    build: 1.055,
  },
  {
    coat: 1,
    face: 1,
    donor: 4,
    blend: 0.22,
    hair: 0x877064,
    hat: 'sailor',
    hatTone: 0x593745,
    ribbon: 0xd9b995,
    jaw: 1.11,
    build: 1.087,
    brow: 1.06,
    nose: 1.09,
    glasses: true,
    eyes: 1.048,
    jacket: 0xbb9e96,
    lower: 0xc295b9,
  },
  {
    coat: 1,
    face: 1,
    donor: 2,
    blend: 0.29,
    hair: 0x2c1813,
    hat: 'bare',
    jaw: 0.917,
    brow: 0.94,
    chin: 0.88,
    nose: 0.96,
    build: 0.939,
    complexion: 0xecccb2,
    iris: 0x542f12,
    jacket: 0xeae0cd,
    lower: 0x688b78,
  },
  {
    coat: 1,
    face: 1,
    hair: 0xb98442,
    hat: 'rose',
    hatTone: 0x6c3b24,
    ribbon: 0xe3c8a1,
    jaw: 0.96,
    brow: 1.018,
    chin: 0.962,
    nose: 1.048,
    eyes: 0.959,
    iris: 0x879558,
    jacket: 0x8c5145,
    lower: 0x9e5747,
  },
  {
    coat: 2,
    face: 0,
    donor: 3,
    blend: 0.16,
    hair: 0x7a4525,
    hat: 'bare',
    jaw: 1.107,
    eyes: 0.961,
    whiskers: true,
    build: 1.059,
    brow: 1.032,
  },
  {
    coat: 2,
    face: 4,
    donor: 2,
    blend: 0.38,
    hair: 0x4b3425,
    hat: 'bare',
    jaw: 0.942,
    eyes: 1.066,
    chin: 0.99,
    nose: 1.135,
    glasses: true,
  },
  {
    coat: 2,
    face: 2,
    donor: 3,
    blend: 0.26,
    hair: 0x29201b,
    hat: 'bare',
    jaw: 1.057,
    brow: 0.964,
    chin: 1.045,
    eyes: 0.93,
    nose: 1.069,
    build: 1.053,
    complexion: 0xead7c3,
  },
  { coat: 3, face: 0, hair: 0x704522, hat: 'peaked', jaw: 1.03, nose: 1.055, chin: 0.97, whiskers: true },
  {
    coat: 4,
    face: 3,
    donor: 4,
    blend: 0.22,
    hair: 0x48271d,
    hat: 'bare',
    jaw: 1.053,
    eyes: 0.954,
    build: 1.036,
    whiskers: true,
  },
]
const roster: Record<Role, number[]> = {
  guest: [0, 6, 5, 7, 8, 9, 0, 5, 8, 7, 6, 9, 0, 5, 7, 6],
  lady: [11, 10, 1, 13, 12, 1, 11, 10],
  steward: [2, 14, 16, 15, 14, 2, 15, 16],
  officer: [3, 17],
  worker: [4, 18],
}

export function casting(seed = 0) {
  const counts = new Map<Role, number>()
  return (role: Role) => {
    const options = roster[role]
    const next = counts.get(role) ?? seed
    counts.set(role, next + 1)
    return options[next % options.length]
  }
}

// Re-dye the jacket, sleeves and skirt in linear light. Preserve the painted
// shading and seams of the source cloth, including its light/dark variation.
const dyed = new WeakMap<T.MeshStandardMaterial, Map<number, T.MeshStandardMaterial>>()
export function fabric(original: T.MeshStandardMaterial, tint?: number) {
  if (!tint) return original
  if (!dyed.has(original)) dyed.set(original, new Map())
  const palette = dyed.get(original)!
  if (!palette.has(tint)) {
    const m = original.clone()
    m.color.setHex(tint).multiplyScalar(1.65)
    m.onBeforeCompile = (shader, renderer) => {
      original.onBeforeCompile(shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `{
        vec3 dye = diffuseColor.rgb / max(diffuse,vec3(.00001));
        float l = dot(dye,vec3(.384,.457,.159));
        diffuseColor.rgb=diffuse*mix(vec3(l),dye,.094);
      }
      #include <color_fragment>`,
      )
    }
    m.customProgramCacheKey = () => original.customProgramCacheKey() + '-dyed'
    palette.set(tint, m)
  }
  return palette.get(tint)!
}
