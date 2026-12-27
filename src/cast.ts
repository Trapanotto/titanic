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
  // Height of a child against a grown-up.
  child?: number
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
  // Dressed for dinner, without hats.
  {
    coat: 0,
    face: 0,
    donor: 2,
    blend: 0.34,
    hair: 0x2c1f1a,
    hat: 'bare',
    jaw: 1.02,
    nose: 1.03,
    whiskers: true,
    jacket: 0x45464f,
    lower: 0x45464f,
  },
  {
    coat: 0,
    face: 5,
    donor: 0,
    blend: 0.3,
    hair: 0xa89c8e,
    hat: 'bare',
    jaw: 1.04,
    build: 1.07,
    whiskers: true,
    jacket: 0x3d3f49,
    lower: 0x3d3f49,
  },
  {
    coat: 1,
    face: 1,
    donor: 4,
    blend: 0.16,
    hair: 0x9a6a3c,
    hat: 'bare',
    jaw: 0.95,
    chin: 0.95,
    iris: 0x6f8a95,
    jacket: 0x5c3f4e,
    lower: 0x4a3340,
  },
  {
    coat: 1,
    face: 1,
    donor: 2,
    blend: 0.18,
    hair: 0x55301d,
    hat: 'bare',
    jaw: 0.98,
    nose: 1.03,
    build: 1.03,
    jacket: 0x5d6b66,
    lower: 0x3f4a47,
  },
  {
    coat: 0,
    face: 2,
    donor: 3,
    blend: 0.4,
    hair: 0x6b4227,
    hat: 'bare',
    jaw: 1.05,
    chin: 1.02,
    jacket: 0xa08a70,
    lower: 0x8d7a66,
  },
  {
    coat: 5,
    face: 4,
    donor: 0,
    blend: 0.35,
    hair: 0x3c2a22,
    hat: 'bare',
    jaw: 1.01,
    glasses: true,
    jacket: 0x7d8794,
    lower: 0x6f7783,
  },
  // More stewards: a fair one and one who has grown grey in service.
  {
    coat: 2,
    face: 3,
    donor: 2,
    blend: 0.2,
    hair: 0xa8804e,
    hat: 'bare',
    jaw: 0.98,
    brow: 0.95,
    nose: 0.96,
    eyes: 1.03,
    build: 0.98,
    iris: 0x7f98a6,
  },
  {
    coat: 2,
    face: 5,
    donor: 3,
    blend: 0.35,
    hair: 0x8d8378,
    hat: 'bare',
    jaw: 1.08,
    nose: 1.1,
    build: 1.09,
    whiskers: true,
  },
  // In white flannels, for the squash court.
  {
    coat: 4,
    face: 2,
    donor: 5,
    blend: 0.12,
    hair: 0x2a1c16,
    hat: 'bare',
    jacket: 0xe9e4d8,
    lower: 0xd8d0c0,
    build: 0.95,
  },
  {
    coat: 4,
    face: 0,
    donor: 3,
    blend: 0.35,
    hair: 0x8a5a34,
    hat: 'bare',
    jacket: 0xe4ddcc,
    lower: 0xcfc8ba,
    build: 0.99,
    whiskers: true,
  },
  // More ladies, so that nobody meets herself in the same room.
  {
    coat: 1,
    face: 1,
    donor: 0,
    blend: 0.12,
    hair: 0x5d2f1b,
    hat: 'bare',
    jaw: 0.95,
    brow: 0.97,
    eyes: 1.02,
    nose: 0.94,
    chin: 0.95,
    build: 0.97,
    iris: 0x6d7f5a,
    jacket: 0xc9b48a,
    lower: 0x8a6f4c,
  },
  {
    coat: 1,
    face: 1,
    donor: 3,
    blend: 0.18,
    hair: 0x9d9388,
    hat: 'bare',
    jaw: 1.06,
    brow: 1.03,
    eyes: 0.95,
    nose: 1.06,
    chin: 1.04,
    build: 1.08,
    jacket: 0x5a5463,
    lower: 0x4a4654,
  },
  {
    coat: 1,
    face: 1,
    donor: 4,
    blend: 0.15,
    hair: 0x3b2317,
    hat: 'plume',
    hatTone: 0x3d2f2b,
    ribbon: 0xb7a07c,
    jaw: 0.98,
    brow: 0.95,
    eyes: 0.98,
    nose: 1.02,
    chin: 0.97,
    build: 1.02,
    iris: 0x4d3a26,
    jacket: 0x7e8a6c,
    lower: 0x5f6b52,
  },
  // In a clean shirt, for everybody who does not stand before a furnace.
  {
    coat: 4,
    face: 4,
    donor: 2,
    blend: 0.2,
    hair: 0x5a3a22,
    hat: 'flat',
    jaw: 1.02,
    nose: 1.06,
    jacket: 0xccd2dc,
    lower: 0x59606d,
  },
  {
    coat: 4,
    face: 3,
    donor: 0,
    blend: 0.3,
    hair: 0x7b5a3a,
    hat: 'bare',
    jaw: 1.04,
    eyes: 0.98,
    build: 1.02,
    whiskers: true,
    jacket: 0xdcd2ba,
    lower: 0x6a5c4d,
  },
  // Two more ladies for a walk on deck, in moss green and in camel.
  {
    coat: 1,
    face: 1,
    donor: 2,
    blend: 0.14,
    hair: 0x7a4a28,
    hat: 'rose',
    hatTone: 0x4b4a32,
    jaw: 0.95,
    eyes: 0.99,
    nose: 0.98,
    chin: 0.97,
    jacket: 0x5f6644,
    lower: 0x41452f,
  },
  {
    coat: 1,
    face: 1,
    donor: 0,
    blend: 0.12,
    hair: 0x2b1b14,
    hat: 'sailor',
    hatTone: 0x2f2a28,
    jaw: 0.9,
    eyes: 1.05,
    nose: 0.91,
    chin: 0.92,
    jacket: 0x9a7c58,
    lower: 0x574434,
  },
  // Children: the soft features and the big head of a ten-year-old.
  {
    coat: 5,
    face: 2,
    donor: 1,
    blend: 0.5,
    hair: 0x6b4529,
    hat: 'flat',
    hatTone: 0x6a5a48,
    jaw: 0.87,
    brow: 0.95,
    nose: 0.8,
    eyes: 1.12,
    chin: 0.84,
    build: 0.94,
    child: 0.76,
    jacket: 0xa08a6c,
    lower: 0x7c6d5a,
  },
  {
    coat: 5,
    face: 2,
    donor: 1,
    blend: 0.36,
    hair: 0x94703f,
    hat: 'bare',
    jaw: 0.9,
    brow: 0.97,
    nose: 0.82,
    eyes: 1.1,
    chin: 0.86,
    build: 0.98,
    child: 0.7,
    jacket: 0x6d7f94,
    lower: 0x5b6470,
  },
  // Gentlemen in evening dress.
  {
    coat: 0,
    face: 4,
    donor: 2,
    blend: 0.3,
    hair: 0x2b2220,
    hat: 'bare',
    jaw: 1.02,
    nose: 1.04,
    build: 1.02,
    jacket: 0x42434b,
    lower: 0x42434b,
  },
  {
    coat: 0,
    face: 3,
    donor: 5,
    blend: 0.34,
    hair: 0x8c7a68,
    hat: 'bare',
    jaw: 1.05,
    brow: 1.03,
    build: 1.08,
    whiskers: true,
    jacket: 0x3a3b44,
    lower: 0x3a3b44,
  },
  {
    coat: 0,
    face: 2,
    donor: 0,
    blend: 0.18,
    hair: 0x7a4a26,
    hat: 'bare',
    jaw: 0.97,
    eyes: 1.03,
    build: 0.96,
    glasses: true,
    jacket: 0x46464c,
    lower: 0x46464c,
  },
  // Ladies in bottle green, old gold and a powdery blue.
  {
    coat: 1,
    face: 1,
    donor: 2,
    blend: 0.24,
    hair: 0x2f211a,
    hat: 'bare',
    jaw: 0.97,
    brow: 1.03,
    eyes: 1.04,
    nose: 0.97,
    iris: 0x4a3524,
    jacket: 0x3f6655,
    lower: 0x35554a,
  },
  {
    coat: 1,
    face: 1,
    donor: 5,
    blend: 0.16,
    hair: 0xb9ab97,
    hat: 'bare',
    jaw: 1.04,
    chin: 1.03,
    nose: 1.05,
    build: 1.06,
    iris: 0x6d8794,
    jacket: 0xa58a5c,
    lower: 0x7d6a4a,
  },
  {
    coat: 1,
    face: 1,
    donor: 0,
    blend: 0.18,
    hair: 0x8a4a24,
    hat: 'bare',
    jaw: 0.92,
    brow: 0.95,
    eyes: 1.06,
    chin: 0.92,
    build: 0.95,
    iris: 0x5f7f63,
    jacket: 0x8fa4b8,
    lower: 0x6d8096,
  },
]
export const children = [36, 37]
export const evening: Record<'guest' | 'lady', number[]> = {
  guest: [19, 20, 24, 38, 39, 40],
  lady: [21, 12, 30, 41, 42, 43, 29],
}
// Emigrants, in working clothes and without grand hats.
export const plain: Record<'guest' | 'lady', number[]> = { guest: [33, 23, 32, 24], lady: [22, 29, 21] }
// Indoors gentlemen carry their hats, ladies may keep theirs on.
export const daytime: Record<'guest' | 'lady', number[]> = {
  guest: [23, 8, 24, 20],
  lady: [22, 29, 12, 30, 10, 11],
}
const roster: Record<Role, number[]> = {
  guest: [0, 6, 5, 7, 8, 9, 0, 5, 8, 7, 6, 9, 0, 5, 7, 6],
  lady: [11, 34, 10, 31, 35, 13, 1, 12, 29, 30],
  steward: [2, 25, 14, 16, 26, 15],
  officer: [3, 17],
  worker: [4, 18],
}

// Who is in a room already. The next one is somebody who is not, if there is anybody.
const present = new WeakMap<object, Map<number, number>>()
export function enlist(room: object, options: readonly number[], from: number) {
  let here = present.get(room)
  if (!here) present.set(room, (here = new Map()))
  let identity = options[from % options.length]
  for (let i = 1; i < options.length; i++) {
    const other = options[(from + i) % options.length]
    if ((here.get(other) ?? 0) < (here.get(identity) ?? 0)) identity = other
  }
  here.set(identity, (here.get(identity) ?? 0) + 1)
  return identity
}

// 'clean': sailors and clerks, no stokers.
export type Company = 'dinner' | 'plain' | 'clean' | false
export function casting(room: object, seed = 0, kind: Company = false) {
  const counts = new Map<Role, number>()
  return (role: Role) => {
    const options =
      kind && (role === 'guest' || role === 'lady')
        ? (kind === 'dinner' ? evening : kind === 'plain' ? plain : roster)[role]
        : kind && role === 'worker'
          ? [32, 33]
          : roster[role]
    const next = counts.get(role) ?? seed
    counts.set(role, next + 1)
    return enlist(room, options, next)
  }
}

// Re-dye the jacket, sleeves and skirt in linear light. Preserve the painted
// shading and seams of the source cloth, including its light/dark variation.
const dyed = new WeakMap<T.MeshStandardMaterial, Map<number, T.MeshStandardMaterial>>()
// Which cloth a dyed one was cut from.
export const origins = new WeakMap<T.Material, { original: T.MeshStandardMaterial; tint?: number }>()
// One cloth for every dye. The colour comes with the vertices, at half its
// strength, and an alpha of zero says that there is one.
const wardrobes = new WeakMap<T.MeshStandardMaterial, T.MeshStandardMaterial>()
export function wardrobe(original: T.MeshStandardMaterial) {
  let m = wardrobes.get(original)
  if (m) return m
  wardrobes.set(original, (m = original.clone()))
  m.vertexColors = true
  m.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `if(vColor.a<.5){
        float l = dot(diffuseColor.rgb,vec3(.384,.457,.159));
        // White cloth is clean. The coal dust of the painted shirt stays off it.
        l = mix(l,mix(.54,l,.36),step(.9,min(vColor.r,min(vColor.g,vColor.b))*2.));
        diffuseColor.rgb=vColor.rgb*2.*mix(vec3(l),diffuseColor.rgb,.094);
      } else diffuseColor.rgb*=vColor.rgb;`,
    )
  }
  m.customProgramCacheKey = () => original.customProgramCacheKey() + '-wardrobe'
  return m
}
export function fabric(original: T.MeshStandardMaterial, tint?: number) {
  origins.set(original, { original })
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
        l = mix(l,mix(.54,l,.36),step(.9,min(diffuse.r,min(diffuse.g,diffuse.b))));
        diffuseColor.rgb=diffuse*mix(vec3(l),dye,.094);
      }
      #include <color_fragment>`,
      )
    }
    m.customProgramCacheKey = () => original.customProgramCacheKey() + '-dyed'
    palette.set(tint, m)
    origins.set(m, { original, tint })
  }
  return palette.get(tint)!
}
