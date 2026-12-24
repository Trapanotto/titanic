import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, half, pi } from './craft.ts'
import type { Role } from './itinerary.ts'

// What people who stand or walk about do with their hands. Places are given
// from the hip, for the right side: out from the middle, up, and forward.
export type Grip = {
  at: [out: number, up: number, forward: number]
  inward: number
  pitch: number
  roll?: number
  curl?: number
  pole?: [number, number, number]
  // Holds something and does not let go of it to wave or point.
  firm?: boolean
}
export type Stance = {
  right?: Grip
  left?: Grip
  prop?: (keyof typeof things)[]
  // Rests on the ground, so only for those who stay where they are.
  still?: boolean
}

export function tint(g: T.BufferGeometry, colour: number) {
  const c = new T.Color(colour),
    list = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < list.length; i += 3) c.toArray(list, i)
  return g.setAttribute('color', new T.BufferAttribute(list, 3))
}
export const painted = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.75,
  side: T.DoubleSide,
})
const bright = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.32 })
const glazed = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, side: T.DoubleSide })

const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number) =>
  tint(new T.BoxGeometry(w, h, d).translate(x, y, z), c)
const tube = (a: number, b: number, h: number, x: number, y: number, z: number, c: number, n = 14) =>
  tint(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c)
const lathe = (points: [number, number][], x: number, y: number, z: number, c: number, n = 24) =>
  tint(
    new T.LatheGeometry(
      points.map(([r, h]) => new T.Vector2(r, h)),
      n,
    ).translate(x, y, z),
    c,
  )
const cup = (x: number, z: number) => [
  lathe(
    [
      [0, 0.004],
      [0.045, 0.006],
      [0.068, 0.014],
    ],
    x,
    0,
    z,
    0xeee6d6,
  ),
  lathe(
    [
      [0.018, 0.01],
      [0.026, 0.024],
      [0.036, 0.062],
      [0.033, 0.062],
      [0.026, 0.03],
      [0, 0.028],
    ],
    x,
    0,
    z,
    0xeee6d6,
  ),
  tube(0.031, 0.031, 0.002, x, 0.052, z, 0x3c1c0c),
]

type Thing = { parts: [T.Material, T.BufferGeometry[]][]; at: [number, number, number] }
const once = <V>(make: () => V) => {
  let made: V | undefined
  return () => (made ??= make())
}
const things = {
  // Carried on the spread fingers of the left hand.
  tray: once((): Thing => ({
    at: [0.2, 0.243, 0.3],
    parts: [
      [
        bright,
        [
          lathe(
            [
              [0, 0],
              [0.165, 0],
              [0.185, 0.013],
              [0.188, 0.011],
              [0.168, -0.004],
              [0, -0.004],
            ],
            0,
            0,
            0,
            0xc9c8c2,
            36,
          ),
        ],
      ],
      [
        glazed,
        [
          lathe(
            [
              [0.035, 0],
              [0.06, 0.02],
              [0.064, 0.05],
              [0.045, 0.082],
              [0.02, 0.09],
              [0.012, 0.1],
              [0, 0.108],
            ],
            -0.07,
            0.002,
            0.03,
            0xeee6d6,
          ),
          tint(
            new T.CylinderGeometry(0.007, 0.014, 0.075, 10).rotateZ(-0.85).translate(0.012, 0.055, 0.03),
            0xeee6d6,
          ),
          tint(new T.TorusGeometry(0.028, 0.0055, 8, 16).translate(-0.142, 0.05, 0.03), 0xeee6d6),
          ...cup(0.085, 0.045),
          ...cup(0.02, -0.095),
        ],
      ],
    ],
  })),
  // A lady's bag, hung from the wrist.
  bag: once((): Thing => ({
    at: [0.1, -0.07, 0.215],
    parts: [
      [
        painted,
        [
          tint(new T.SphereGeometry(1, 20, 12).scale(0.085, 0.062, 0.03).translate(0, -0.03, 0), 0x2e2420),
          box(0.13, 0.012, 0.024, 0, 0.024, 0, 0x9a7a3c),
          tint(
            new T.TorusGeometry(0.052, 0.0045, 7, 20, pi).scale(1, 2.6, 1).translate(0, 0.03, 0),
            0x2e2420,
          ),
        ],
      ],
    ],
  })),
  // Over the arm of a steward.
  cloth: once((): Thing => {
    const g = new T.PlaneGeometry(0.19, 0.62, 14, 24),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        v = p.getY(i),
        r = 0.055,
        bend = r * half
      // Over the forearm, then straight down on both sides.
      const over = Math.min(Math.abs(v), bend) / r,
        drop = Math.max(0, Math.abs(v) - bend)
      const fold = 0.007 * Math.sin(x * 55 + v * 4) * Math.min(1, drop * 9)
      p.setXYZ(
        i,
        x * (1 - 0.35 * drop),
        r * Math.cos(over) - drop,
        Math.sign(v) * (r * Math.sin(over) + 0.004) * (1 - 0.35 * Math.min(1, drop * 5)) + fold,
      )
    }
    g.computeVertexNormals()
    return { at: [0.125, 0.13, 0.13], parts: [[painted, [tint(g, 0xe4ddcc)]]] }
  }),
  cane: once((): Thing => ({
    at: [0.27, 0, 0.27],
    parts: [
      [
        painted,
        [
          tube(0.0115, 0.0085, 0.87, 0, 0.445, 0, 0x2a1710),
          tube(0.0125, 0.0125, 0.03, 0, 0.865, 0, 0xb9b4a6),
          tint(new T.SphereGeometry(0.021, 14, 10).translate(0, 0.895, 0), 0x3a2116),
        ],
      ],
    ],
  })),
  shovel: once((): Thing => ({
    at: [0.33, 0, 0.27],
    parts: [
      [
        painted,
        [
          tube(0.016, 0.018, 1.0, 0, 0.75, 0, 0x7a5a38),
          box(0.15, 0.022, 0.024, 0, 1.25, 0, 0x7a5a38),
          box(0.26, 0.3, 0.012, 0, 0.16, 0, 0x34343a),
          box(0.26, 0.05, 0.05, 0, 0.3, 0.012, 0x34343a),
        ],
      ],
    ],
  })),
  // Rolled, in the fist.
  paper: once((): Thing => ({
    at: [0.235, -0.055, 0.2],
    parts: [
      [
        painted,
        [
          tint(
            new T.CylinderGeometry(0.0155, 0.0155, 0.3, 14, 1).rotateX(1.05).translate(0, -0.01, 0.03),
            0xc4baa0,
          ),
          // The inner sheets slip out a little at the ends.
          tint(
            new T.CylinderGeometry(0.0115, 0.0115, 0.316, 12, 1)
              .rotateX(1.05)
              .translate(0.001, -0.007, 0.034),
            0x9f967f,
          ),
          // Pages overlap along the roll, and a wrapper holds them.
          tint(
            new T.BoxGeometry(0.0016, 0.298, 0.01)
              .translate(0.0158, 0, 0.002)
              .rotateX(1.05)
              .translate(0, -0.01, 0.03),
            0x8d8674,
          ),
          tint(
            new T.CylinderGeometry(0.0163, 0.0163, 0.036, 14, 1, true)
              .rotateX(1.05)
              .translate(0, 0.0174, 0.0777),
            0x7c8a94,
          ),
        ],
      ],
    ],
  })),
  cigar: once((): Thing => ({
    at: [0.185, 0.375, 0.285],
    parts: [
      [
        painted,
        [
          tint(new T.CylinderGeometry(0.006, 0.0055, 0.09, 10).rotateX(1.2).translate(0, 0, 0.02), 0x5b3a20),
          tint(
            new T.CylinderGeometry(0.0058, 0.006, 0.01, 10).rotateX(1.2).translate(0, 0.018, 0.066),
            0xb0aaa0,
          ),
        ],
      ],
    ],
  })),
  // Letters for the post, or the list of the day.
  bundle: once((): Thing => ({
    at: [0, 0.1, 0.32],
    parts: [
      [
        painted,
        [
          ...Array.from({ length: 6 }, (_, i) =>
            box(
              0.19 - 0.004 * (i % 3),
              0.007,
              0.115,
              0.003 * Math.sin(i * 4),
              i * 0.0075,
              0.004 * Math.cos(i * 3),
              [0xe4dac0, 0xb59569, 0xdfd5bb][i % 3],
            ),
          ),
          box(0.004, 0.05, 0.119, 0, 0.02, 0, 0x7d5f3a),
        ],
      ],
    ],
  })),
}

const low: Grip = { at: [0.045, 0.085, 0.185], inward: 1.05, pitch: 0.22, curl: 0.35 }
const stances: Record<string, Stance> = {
  none: {},
  behind: {
    right: { at: [0.035, -0.02, -0.19], inward: 1.45, pitch: 0.15, curl: 0.5, pole: [0.75, -0.6, -1] },
    left: { at: [0.045, 0.02, -0.175], inward: 1.45, pitch: 0.15, curl: 0.5, pole: [0.75, -0.6, -1] },
  },
  folded: { right: low, left: { ...low, at: [0.05, 0.105, 0.18] } },
  crossed: {
    right: { at: [-0.075, 0.27, 0.185], inward: 1.5, pitch: -0.15, curl: 0.25, pole: [1, -0.8, 0.1] },
    left: { at: [-0.06, 0.225, 0.2], inward: 1.5, pitch: -0.1, curl: 0.3, pole: [1, -0.8, 0.1] },
  },
  tray: {
    left: {
      at: [0.2, 0.2, 0.215],
      inward: 0.05,
      pitch: -0.12,
      roll: 3,
      curl: 0.05,
      pole: [0.3, -1, -0.2],
      firm: true,
    },
    right: { at: [0.05, 0.02, -0.18], inward: 1.4, pitch: 0.15, curl: 0.5, pole: [0.75, -0.6, -1] },
    prop: ['tray'],
  },
  cloth: {
    left: { at: [0.045, 0.12, 0.21], inward: 1.25, pitch: 0.02, curl: 0.4, firm: true },
    right: { at: [0.035, -0.02, -0.19], inward: 1.45, pitch: 0.15, curl: 0.5, pole: [0.75, -0.6, -1] },
    prop: ['cloth'],
  },
  bag: {
    left: { at: [0.115, 0.055, 0.18], inward: 0.85, pitch: 0.15, curl: 0.5, firm: true },
    right: { ...low, at: [0.02, 0.1, 0.2] },
    prop: ['bag'],
  },
  cane: {
    right: { at: [0.265, -0.02, 0.19], inward: 0.05, pitch: 0.3, curl: 0.75, firm: true },
    prop: ['cane'],
    still: true,
  },
  shovel: {
    right: { at: [0.32, 0.21, 0.19], inward: 0.1, pitch: 0, roll: 1.4, curl: 0.95, firm: true },
    prop: ['shovel'],
    still: true,
  },
  paper: {
    right: { at: [0.235, -0.04, 0.12], inward: 0.1, pitch: 0.35, roll: 1.35, curl: 0.95, firm: true },
    prop: ['paper'],
  },
  cigar: {
    right: { at: [0.19, 0.29, 0.25], inward: 0.35, pitch: -0.95, curl: 0.4, firm: true },
    left: { at: [0.05, 0.02, -0.18], inward: 1.4, pitch: 0.15, curl: 0.5, pole: [0.75, -0.6, -1] },
    prop: ['cigar'],
  },
  bundle: {
    right: { at: [0.115, 0.095, 0.235], inward: 0.35, pitch: 0, roll: 2.2, curl: 0.45, firm: true },
    left: { at: [0.115, 0.095, 0.235], inward: 0.35, pitch: 0, roll: 2.2, curl: 0.45, firm: true },
    prop: ['bundle'],
  },
}
export type Bearing = keyof typeof stances
const standing: Record<Role, string> = {
  steward: 'cloth behind tray cloth',
  guest: 'cane behind cigar paper crossed',
  lady: 'bag folded bag',
  officer: 'behind',
  worker: 'crossed none behind',
}
const walking: Record<Role, string> = {
  steward: 'tray cloth',
  guest: 'behind paper none',
  lady: 'bag folded bag none',
  officer: 'behind none',
  worker: 'none',
}
export function bearing(role: Role, id: number, moves: boolean): Stance {
  const list = (moves ? walking : standing)[role].split(' ')
  return stances[list[Math.floor((Math.sin(id * 12.99) * 0.5 + 0.5) * 9973) % list.length]]
}
export const stanceNamed = (name: string | Stance) => (typeof name === 'string' ? stances[name] : name)

// `base` is the trunk, which carries what the hands hold. A stick stands on
// the ground.
export function equip(body: T.Object3D, base: T.Object3D, stance: Stance) {
  for (const name of stance.prop ?? []) {
    const { at, parts } = things[name]()
    const side = stance.right?.firm && !stance.left?.firm ? -1 : 1
    const held = group(stance.still ? body : base, at[0] * side, at[1], at[2])
    if (name === 'cloth') held.rotation.y = 0.75
    for (const [material, list] of parts) {
      const mesh = new T.Mesh(joined(list), material)
      mesh.castShadow = mesh.receiveShadow = true
      held.add(mesh)
    }
  }
}
const pieces = new Map<T.BufferGeometry[], T.BufferGeometry>()
function joined(list: T.BufferGeometry[]) {
  let g = pieces.get(list)
  if (!g) pieces.set(list, (g = mergeGeometries(list)!))
  return g
}
