import * as T from 'three'
import { onPhone } from './assets.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cast, daytime, enlist, evening, plain, type Member } from './cast.ts'
import { exchangeAt } from './dailyLife.ts'
import { clamp, group, pi, type Tick } from './craft.ts'
import { overKnees } from './lap.ts'
import { tailored } from './stillLife.ts'
import { dress } from './tailoring.ts'
import { diners, type Sitting } from './diners.ts'
import type { Seat } from './walk.ts'

// On a small screen buttons and fingers are lost sooner.
const sharp = onPhone() ? 0.6 : 1
type Spot = [x: number, z: number, role: 'guest' | 'lady']

// Near the place where a visit begins. Two in a row talk to each other.
// `table`: height of the cloth or top that the hands rest on. Otherwise they lie in the lap.
// `others`: the rest of the company, see diners.ts.
type Party = {
  spots: Spot[]
  dinner?: boolean
  drop?: number
  table?: number
  others?: Omit<Sitting, 'dinner'>
  // Who eats here, if not the company the hour suggests.
  cast?: Record<'guest' | 'lady', readonly number[]>
}
const parties: Record<string, Party> = {
  dining: {
    dinner: true,
    others: { count: 44, within: 24, party: 2.6 },
    table: 0.783,
    spots: [
      [5.4, 11.6, 'guest'],
      [6.5, 11.6, 'lady'],
      [5.4, 6.1, 'lady'],
      [6.5, 6.1, 'guest'],
      [1.9, 5.2, 'guest'],
      [2.9, 5.2, 'lady'],
    ],
  },
  restaurant: {
    others: { count: 26, within: 19, party: 2.4 },
    dinner: true,
    table: 0.763,
    spots: [
      [2.03, 2.25, 'lady'],
      [0.84, 2.25, 'guest'],
      [-0.74, 1.36, 'guest'],
      [-1.92, 1.36, 'lady'],
      [3.15, 3.19, 'guest'],
      [4.33, 3.19, 'lady'],
    ],
  },
  second: {
    dinner: true,
    others: { count: 62, within: 27, party: 2.6 },
    table: 0.768,
    spots: [
      [-1.2, 5.4, 'guest'],
      [-1.2, 4, 'lady'],
      [1.8, 5.4, 'lady'],
      [1.8, 4, 'guest'],
      [2.5, 5.4, 'guest'],
      [2.5, 4, 'lady'],
    ],
  },
  third: {
    table: 0.787,
    // Working people and emigrants. No grand hats.
    cast: plain,
    others: { count: 34, within: 20, party: 1.9 },
    spots: [
      [5.8, 7.8, 'guest'],
      [5.8, 6.4, 'guest'],
      [7, 7.8, 'lady'],
      [7, 6.4, 'guest'],
    ],
  },
  smoking: {
    others: { count: 16, within: 16, party: 2.4, men: true },
    dinner: true,
    drop: 0.05,
    spots: [
      [-8.98, 4.95, 'guest'],
      [-8.84, 3.49, 'guest'],
      [-6.64, 3.6, 'guest'],
      [-7.44, 2.43, 'guest'],
    ],
  },
  reception: {
    others: { count: 16, within: 16, party: 2.4 },
    drop: 0.04,
    spots: [
      [-0.6, 0.9, 'lady'],
      [0.6, 0.9, 'guest'],
      [-6.6, 1.5, 'lady'],
      [6.8, 1.3, 'guest'],
      // On the sofa beside the band.
      [-7.98, -7.17, 'lady'],
      [-7.42, -7.17, 'guest'],
    ],
  },
  lounge: {
    others: { count: 15, within: 16, party: 2.3 },
    drop: 0.04,
    spots: [
      [-1.3, -1, 'lady'],
      [1.3, -1, 'guest'],
      [-3.2, -1.4, 'guest'],
      [3.2, -1.4, 'lady'],
    ],
  },
  library: {
    others: { count: 13, within: 14, party: 2.3, desks: 7 },
    drop: 0.04,
    spots: [
      [-1, 0, 'lady'],
      [-2.7, 0, 'guest'],
      [2.2, -0.8, 'guest'],
      [2.7, 0, 'lady'],
    ],
  },
  paris: {
    drop: 0.03,
    table: 0.765,
    others: { count: 16, within: 17, party: 1.66 },
    spots: [
      [-0.9, 5, 'guest'],
      [-1.96, 5, 'lady'],
      [0.8, 3.33, 'lady'],
      [1.85, 3.33, 'guest'],
      [-0.9, -0, 'lady'],
      [-1.96, -0, 'guest'],
    ],
  },
  // The gentlemen's hour.
  pool: {
    spots: [
      [4.09, -0.23, 'guest'],
      [4.09, 0.71, 'guest'],
      [4.09, -3.09, 'guest'],
    ],
  },
  veranda: {
    others: { count: 5, within: 20, party: 1.7 },
    drop: 0.04,
    spots: [
      [8.1, -0.8, 'lady'],
      [9.5, -0.6, 'guest'],
      [4.1, -1.9, 'guest'],
      [4.1, -3.5, 'lady'],
    ],
  },
  writing: {
    others: { count: 6, within: 12, party: 1.9 },
    spots: [
      [-1.3, 3.3, 'lady'],
      [-3.3, 3.1, 'guest'],
      [1.1, 1.9, 'lady'],
    ],
  },
}
export function parlour(
  id: string,
  root: T.Object3D,
  seats: Seat[],
  ticks: Tick[],
  from: { x: number; z: number },
) {
  const party = parties[id]
  if (!party) return
  const { spots, drop, dinner, table = 0, others } = party
  const who = party.cast ?? (dinner ? evening : daytime)
  const eye = new T.Vector3(1e3, 0, 0)
  const known = seated(root, seats, ticks, spots, drop, who, table, eye)
  if (!others) return
  const rest = others.men ? { ...who, guest: [23, 19, 8, 24, 20] } : who
  diners(
    root,
    seats,
    ticks,
    from,
    { ...others, plain: !!party.cast },
    (g, id, identity, distant) => {
      const cloth = dress(g, cast[identity].coat, distant, identity)
      const hip = 0.585 - (drop ?? 0)
      const at = ease[id % 2 && !others.men ? 'lady' : 'guest']
      const pose = table ? poses[id % poses.length] : at[(others.men ? id : id >> 1) % at.length]
      sit(cloth, hip, id, pose.crossed, distant)
      cloth.base.rotation.set(...pose.base)
      settle(cloth)
      cloth.head.rotation.set(...pose.head)
      for (const joint of cloth.joints) hold(g, cloth.base, joint, pose, table, hip)
    },
    eye,
    rest,
    known,
  )
}

// Where a wrist is: outwards from the middle, above the table and forward of
// the chair, or in the lap. How it is turned, and what the fingers hold.
type Hand = {
  at: [out: number, up: number, forward: number]
  lap?: boolean
  inward?: number
  pitch?: number
  roll?: number
  pole?: [number, number, number]
  curl?: number
  prop?: 'cup' | 'fork' | 'knife' | 'book' | 'cigar' | 'glass'
}
type Pose = {
  base: [number, number, number]
  head: [number, number, number]
  right: Hand
  left: Hand
  // Busy alone, with only a glance now and then for the neighbour.
  alone?: boolean
  // One knee over the other.
  crossed?: boolean
}
const lap: Hand = { at: [0.07, 0.125, 0.19], lap: true, inward: 0.95, pitch: 0.12 }
const poses: Pose[] = [
  // Cutting the meat.
  {
    base: [0.16, 0, 0],
    head: [0.36, 0.05, 0],
    right: { at: [0.15, 0.1, 0.27], inward: 0.62, pitch: 0.42, roll: 0.35, curl: 0.8, prop: 'knife' },
    left: { at: [0.16, 0.11, 0.26], inward: 0.6, pitch: 0.45, roll: 0.3, curl: 0.8, prop: 'fork' },
  },
  // A cup on the way to the mouth.
  {
    base: [0.03, 0.06, 0],
    head: [0.02, 0.16, 0.02],
    right: { at: [0.14, 0.27, 0.19], inward: 0.85, pitch: -0.25, roll: 1.35, curl: 0.75, prop: 'cup' },
    left: { at: [0.2, 0.034, 0.27], inward: 0.75, pitch: 0.06 },
  },
  // Chin in hand, elbow on the table.
  {
    base: [0.27, -0.05, -0.06],
    head: [-0.12, -0.3, 0.13],
    right: { at: [0.105, 0.28, 0.25], inward: 0.5, pitch: -1.15, curl: 0.7, pole: [0.25, -1, 0.75] },
    left: { at: [0.1, 0.034, 0.32], inward: 1.2, pitch: 0.05 },
  },
  // Turned to the neighbour and explaining something.
  {
    base: [0.05, 0.36, 0],
    head: [0.02, 0.62, 0.05],
    right: { at: [0.17, 0.17, 0.3], inward: 0.35, pitch: -0.45, roll: 0.9, curl: 0.15 },
    left: { at: [0.24, 0.034, 0.24], inward: 0.5, pitch: 0.06 },
  },
  // Leaning back to listen, hands in the lap.
  {
    base: [-0.07, -0.16, 0],
    head: [0.05, -0.55, -0.07],
    right: lap,
    left: { ...lap, at: [0.065, 0.145, 0.2] },
  },
  // Bending to the plate with the fork.
  {
    base: [0.29, 0.03, 0],
    head: [0.3, 0, 0.03],
    right: { at: [0.13, 0.17, 0.3], inward: 0.95, pitch: 0.35, roll: 0.6, curl: 0.8, prop: 'fork' },
    left: { at: [0.19, 0.034, 0.3], inward: 0.9, pitch: 0.06 },
  },
  // Forearms folded on the edge of the table.
  {
    base: [0.2, -0.1, 0],
    head: [-0.06, -0.42, 0],
    right: { at: [0.05, 0.036, 0.3], inward: 1.35, pitch: 0.04 },
    left: { at: [0.07, 0.062, 0.26], inward: 1.35, pitch: 0.04 },
  },
  // One hand by the cup, the other in the lap, a look along the table.
  {
    base: [0.04, 0.12, 0.03],
    head: [0.08, 0.46, -0.04],
    right: { at: [0.16, 0.06, 0.31], inward: 0.3, pitch: 0.1, roll: 1.1, curl: 0.55 },
    left: { ...lap, at: [0.13, 0.12, 0.17], inward: 0.3 },
  },
]
// In an easy chair, measured from the seat.
const reading: Pose = {
  base: [0.02, 0, 0],
  head: [0.42, 0, 0],
  right: {
    at: [0.115, 0.215, 0.27],
    lap: true,
    inward: 0.25,
    pitch: -0.55,
    roll: 0.95,
    curl: 0.55,
    prop: 'book',
  },
  left: { at: [0.115, 0.215, 0.27], lap: true, inward: 0.25, pitch: -0.55, roll: 0.95, curl: 0.55 },
  alone: true,
}
const ease: Record<'guest' | 'lady', Pose[]> = {
  lady: [
    // Tea, with the saucer hand in the lap.
    {
      base: [0.04, 0.05, 0],
      head: [0.06, 0.1, 0.03],
      right: {
        at: [0.13, 0.33, 0.21],
        lap: true,
        inward: 0.85,
        pitch: -0.25,
        roll: 1.35,
        curl: 0.75,
        prop: 'cup',
      },
      left: { ...lap, at: [0.06, 0.135, 0.2] },
    },
    reading,
    // Hands folded to one side, head tilted.
    {
      base: [0.02, 0.1, 0.04],
      head: [0.03, 0.2, 0.09],
      right: { ...lap, at: [0.02, 0.15, 0.2], inward: 1.1 },
      left: { ...lap, at: [0.13, 0.13, 0.17], inward: 0.9 },
    },
  ],
  guest: [
    // Knees crossed, a cigar beside the ear.
    {
      base: [-0.04, 0, 0],
      head: [0.04, 0, -0.04],
      right: { at: [0.23, 0.33, 0.2], lap: true, inward: 0.3, pitch: -1, curl: 0.35, prop: 'cigar' },
      left: { ...lap, at: [0.09, 0.16, 0.21], inward: 0.6 },
      crossed: true,
    },
    // Leaning forward, elbows towards the knees, fingers together.
    {
      base: [0.26, 0, 0],
      head: [-0.12, 0, 0],
      right: { ...lap, at: [0.045, 0.17, 0.33], inward: 0.8, pitch: 0.2 },
      left: { ...lap, at: [0.045, 0.145, 0.34], inward: 0.9, pitch: 0.2 },
    },
    { ...reading, crossed: true },
    // A glass on the knee.
    {
      base: [-0.05, 0, 0.03],
      head: [0.05, 0, 0],
      right: {
        at: [0.14, 0.17, 0.27],
        lap: true,
        inward: 0.45,
        pitch: 0,
        roll: 1.4,
        curl: 0.7,
        prop: 'glass',
      },
      left: { ...lap, at: [0.13, 0.12, 0.18], inward: 0.35 },
    },
  ],
}
const leafy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide })
const silver = new T.MeshStandardMaterial({ color: 0xc9c9c4, metalness: 0.8, roughness: 0.3 }),
  tumbler = new T.MeshStandardMaterial({
    color: 0xb06a2c,
    roughness: 0.08,
    transparent: true,
    opacity: 0.5,
    side: T.DoubleSide,
  }),
  glaze = new T.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.28, side: T.DoubleSide })
function tint(g: T.BufferGeometry, colour: number) {
  const c = new T.Color(colour),
    list = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < list.length; i += 3) c.toArray(list, i)
  return g.setAttribute('color', new T.BufferAttribute(list, 3))
}
function joinBook() {
  const parts: T.BufferGeometry[] = []
  for (const s of [-1, 1]) {
    for (const [w, h, d, y, c] of [
      [0.112, 0.17, 0.003, -0.0065, 0x5a2320],
      [0.105, 0.16, 0.01, 0, 0xe3d8ba],
    ])
      parts.push(tint(new T.BoxGeometry(w, d, h).translate((s * w) / 2, y, 0).rotateZ(s * 0.22), c))
    // Lines of type.
    for (let i = 0; i < 11; i++)
      parts.push(
        tint(
          new T.BoxGeometry(i % 5 === 4 ? 0.05 : 0.082, 0.0004, 0.0032)
            .translate(s * 0.054, 0.0053, -0.062 + i * 0.0118)
            .rotateZ(s * 0.22),
          0x7d7362,
        ),
      )
  }
  return mergeGeometries(parts)!
}
function joinCigar() {
  return mergeGeometries([
    tint(new T.CylinderGeometry(0.0062, 0.0055, 0.095, 10), 0x5b3a20),
    tint(new T.CylinderGeometry(0.006, 0.0062, 0.012, 10).translate(0, 0.053, 0), 0xb0aaa0),
    tint(new T.CylinderGeometry(0.0066, 0.0066, 0.009, 10).translate(0, -0.022, 0), 0xb4852f),
  ])!
}
const props = {
  cup: new T.LatheGeometry(
    [
      [0, 0],
      [0.021, 0],
      [0.023, 0.006],
      [0.034, 0.022],
      [0.04, 0.056],
      [0.0375, 0.056],
      [0.031, 0.022],
      [0, 0.008],
    ].map(([x, y]) => new T.Vector2(x, y - 0.03)),
    16,
  ),
  // An open book, its covers just showing round the pages.
  book: joinBook(),
  cigar: joinCigar(),
  glass: new T.LatheGeometry(
    [
      [0, 0],
      [0.033, 0],
      [0.036, 0.085],
      [0.0335, 0.085],
      [0.031, 0.008],
      [0, 0.008],
    ].map(([x, y]) => new T.Vector2(x, y - 0.045)),
    20,
  ),
  // Along +Z from the palm to the plate.
  fork: new T.CapsuleGeometry(0.0045, 0.16, 2, 6)
    .scale(1, 1, 0.6)
    .rotateX(pi / 2)
    .translate(0, 0, 0.05),
  knife: new T.CapsuleGeometry(0.0055, 0.19, 2, 6)
    .scale(1, 1, 0.45)
    .rotateX(pi / 2)
    .translate(0, 0, 0.055),
}
const fingers = new T.Vector3()
function hold(g: T.Object3D, base: T.Object3D, joint: Arm, pose: Pose, table: number, hip: number) {
  const { s } = joint
  const wrist: T.Object3D & { morphTargetInfluences?: number[] } = joint.wrist
  const hand = s < 0 ? pose.right : pose.left
  const { at, lap: low, inward = 0.32, pitch = 0.06, roll = 0, pole, curl = 0.22, prop } = hand
  const spot = new T.Vector3(s * at[0], (low ? hip : table) + at[1], at[2])
  restHand(joint, base, spot, inward, pitch, roll, pole)
  if (wrist.morphTargetInfluences) wrist.morphTargetInfluences[0] = curl
  if (!prop) return
  const thing = new T.Mesh(
    props[prop],
    { cup: glaze, glass: tumbler, book: leafy, cigar: leafy, fork: silver, knife: silver }[prop],
  )
  fingers.set(-s * Math.sin(inward) * Math.cos(pitch), -Math.sin(pitch), Math.cos(inward) * Math.cos(pitch))
  thing.position.copy(spot).addScaledVector(fingers, 0.085)
  if (prop === 'cup') thing.position.addScaledVector(fingers, 0.035).y += 0.012
  else if (prop === 'glass') thing.position.y += 0.012
  else if (prop === 'book') {
    // Between both hands, facing the reader.
    thing.position.set(0, spot.y + 0.085, spot.z + 0.055)
    thing.rotation.x = -0.65
  } else if (prop === 'cigar') {
    thing.position.y += 0.012
    thing.rotation.set(0.9, 0, s * 0.35)
  } else {
    thing.position.y -= 0.018
    thing.lookAt(thing.position.x - s * 0.35, thing.position.y - 0.42, thing.position.z + 0.85)
  }
  g.add(thing)
  // From here on it goes where the hand goes.
  wrist.attach(thing)
}

const target = new T.Vector3(),
  shoulder = new T.Vector3(),
  reach = new T.Vector3(),
  bend = new T.Vector3(),
  upper = new T.Vector3(),
  fore = new T.Vector3()
const alongHand = new T.Vector3(0, 1, 0)
const turned = new T.Quaternion(),
  twist = new T.Quaternion(),
  palm = new T.Matrix4()
type Arm = { s: number; arm: T.Object3D; elbow: T.Object3D; wrist: T.Object3D }
// Two bones from the shoulder to a point given in the frame of the chair. The
// palm faces down and the fingers point forward, turned in by `inward`.
export function restHand(
  { s, arm, elbow, wrist }: Arm,
  base: T.Object3D,
  at: T.Vector3,
  inward: number,
  pitch: number,
  // Turns the palm inwards. Where the elbow points, seen from the shoulder.
  roll = 0,
  pole?: readonly [number, number, number],
) {
  base.updateMatrix()
  turned.copy(base.quaternion).invert()
  target.copy(at).sub(base.position).applyQuaternion(turned)
  shoulder.copy(arm.position)
  reach.copy(target).sub(shoulder)
  const a = elbow.position.length(),
    b = wrist.position.length(),
    d = Math.min(reach.length(), (a + b) * 0.995)
  reach.normalize()
  // Elbows hang down and slightly out.
  if (pole) bend.set(s * pole[0], pole[1], pole[2])
  else bend.set(s * 0.55, -1, -0.35)
  bend.addScaledVector(reach, -bend.dot(reach)).normalize()
  const along = (a * a - b * b + d * d) / (2 * d)
  upper
    .copy(reach)
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)))
  fore.copy(reach).multiplyScalar(d).sub(upper).normalize()
  upper.normalize()
  arm.quaternion.setFromUnitVectors(bend.copy(elbow.position).normalize(), upper)
  fore.applyQuaternion(twist.copy(arm.quaternion).invert())
  bend.copy(wrist.position).normalize()
  elbow.quaternion.setFromUnitVectors(bend, fore)
  // The forearm shares the turn of the hand, as radius and ulna do.
  elbow.quaternion.multiply(twist.setFromAxisAngle(bend, s * 0.55))
  // Local -Y runs along the fingers, +Z towards the thumb.
  const level = Math.cos(pitch)
  upper.set(s * Math.sin(inward) * level, Math.sin(pitch), -Math.cos(inward) * level).normalize()
  fore.set(-s * Math.cos(inward), 0, -Math.sin(inward))
  bend.crossVectors(upper, fore).normalize()
  fore.crossVectors(bend, upper)
  wrist.quaternion.setFromRotationMatrix(palm.makeBasis(bend, upper, fore)).premultiply(turned)
  if (roll) wrist.quaternion.multiply(twist.setFromAxisAngle(alongHand, s * roll))
  wrist.quaternion.premultiply(twist.copy(arm.quaternion).multiply(elbow.quaternion).invert())
}

// The lap stays on the chair, however the back leans.
const settle = ({ base, skirt }: ReturnType<typeof dress>) => skirt?.quaternion.copy(base.quaternion).invert()

export function sit(
  { base, skirt, joints }: ReturnType<typeof dress>,
  hip: number,
  id: number,
  crossed = false,
  distant = false,
) {
  base.position.set(0, hip, -0.07)
  if (skirt)
    for (const cloth of skirt.children)
      if (cloth instanceof T.Mesh) {
        cloth.geometry = overKnees(cloth.geometry, distant)
        cloth.morphTargetInfluences = undefined
      }
  for (const { s, leg, knee, ankle } of joints) {
    leg.position.set(s * 0.092, hip - 0.014, -0.07)
    leg.rotation.set(-1.49, s * 0.07, 0)
    // Ladies keep their feet under the hem.
    knee.rotation.x = skirt ? 1.72 : 1.4 + 0.12 * Math.sin(id * 3 + s)
    ankle.rotation.x = skirt ? -0.2 : 0.09
    if (!crossed || skirt) continue
    if (s > 0) {
      leg.rotation.set(-1.72, -0.3, 0)
      knee.rotation.x = 1.3
      ankle.rotation.x = 0.3
    } else leg.rotation.y = 0.02
  }
}

// Guests on chairs that are already there. They share cloth, faces and hair
// with the people who walk about. The detailed figure is only shown nearby.
function seated(
  root: T.Object3D,
  seats: Seat[],
  ticks: Tick[],
  spots: Spot[],
  drop = 0,
  who: Record<'guest' | 'lady', readonly number[]> = daytime,
  table = 0,
  eye = new T.Vector3(),
) {
  const dressed = { guest: 0, lady: 0 },
    lounging = { guest: 0, lady: 0 },
    start = Math.round(Math.abs(spots[0][0] * 7 + spots[0][1] * 3))
  const people: { g: T.Group; seat: Seat; identity: number }[] = []
  for (const [id, [x, z, role]] of spots.entries()) {
    let seat: Seat | undefined
    for (const s of seats)
      if (!s.taken && (!seat || Math.hypot(s.x - x, s.z - z) < Math.hypot(seat.x - x, seat.z - z))) seat = s
    if (!seat) return people
    seat.taken = true
    const options = who[role]
    const identity = enlist(root, options, dressed[role]++)
    const member: Member = cast[identity]
    const g = group(root, seat.x, 0, seat.z)
    g.rotation.y = seat.yaw + pi
    g.userData.role = role
    g.userData.identity = identity
    g.userData.seated = true
    people.push({ g, seat, identity })
    // Two on one sofa turn their knees towards each other.
    const mate = id % 2 ? people[id - 1] : undefined
    if (mate && !table && Math.hypot(mate.seat.x - seat.x, mate.seat.z - seat.z) < 1.5)
      for (const [one, other] of [
        [g, mate.g],
        [mate.g, g],
      ]) {
        const a =
          Math.atan2(other.position.x - one.position.x, other.position.z - one.position.z) - one.rotation.y
        one.rotation.y += clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.24, 0.24)
      }
    const near = group(g),
      far = group(g)
    const full = dress(near, member.coat, false, identity),
      reduced = dress(far, member.coat, true, identity)
    near.visible = false
    // Chairs and tables hide these shadows from afar. Each would be drawn again.
    far.traverse((o) => (o.castShadow = false))
    const hip = 0.585 - drop
    // Everyone at a table is busy with something else. Couples who talk are
    // left out of the poses that turn away.
    const own = ease[role as 'guest' | 'lady']
    let pose = table ? poses[[1, 6, 0, 2, 7, 5][id % 6]] : own[(lounging[role]++ + start) % own.length]
    // The first two are company for each other, not two readers in a row.
    if (!table && id < 2) while (pose.alone) pose = own[(lounging[role]++ + start) % own.length]
    for (const [g, cloth] of [
      [near, full],
      [far, reduced],
    ] as const) {
      sit(cloth, hip, id, pose.crossed, cloth === reduced)
      cloth.base.rotation.set(pose.base[0], 0, 0)
      settle(cloth)
      for (const joint of cloth.joints) hold(g, cloth.base, joint, pose, table, hip)
    }
    let attention = 0,
      turn = 0,
      contact = 0
    g.userData.watch = (dx: number, dy: number, dz: number, dt: number) => {
      eye.set(g.position.x - dx, 0, g.position.z - dz)
      const d = Math.hypot(dx, dz)
      far.visible = d > (far.visible ? 6.5 : 7.5) * sharp
      near.visible = !far.visible
      // Some thirty pieces become a handful of draws.
      tailored(near.visible ? near : far).swap(true)
      const diff = Math.atan2(-dx, -dz) - g.rotation.y
      const bearing = Math.atan2(Math.sin(diff), Math.cos(diff))
      const close = d < 2.1 && Math.abs(bearing) < 1.4 && Math.abs(dy) < 1.4
      contact = close ? contact + dt : 0
      const k = 1 - Math.exp(-dt * 4)
      // A glance up, then back to the company at the table.
      const engage = close && contact % 11 < 4
      attention += (Number(engage) - attention) * k
      turn += ((engage ? clamp(bearing, -1, 1) : 0) - turn) * k
    }
    const pair = id ^ 1
    const spot = new T.Vector3()
    let turnOf = id,
      idle = 0
    // Nobody sits quite straight.
    const slouch = 0.045 * Math.sin(identity * 2.3 + id * 1.7)
    const update: Tick = (t, dt) => {
      // Whoever breathes across the room on a phone does so every other picture.
      if (sharp < 1 && far.visible && ++turnOf % 2) {
        idle += dt
        return
      }
      dt += idle
      idle = 0
      const { base, head, joints, blink } = near.visible ? full : reduced
      const mate = people[pair]
      const beat = t * 0.95 + id * 2.9
      const beside = mate && Math.hypot(mate.seat.x - seat!.x, mate.seat.z - seat!.z) < 2.7
      const talk = beside && !pose.alone ? exchangeAt(t, id, pair, seat!.x + mate.seat.x) : undefined
      const voice = (talk?.voice ?? 0) * (1 - attention)
      const nod = (talk?.nod ?? 0) * (1 - attention)
      let toward = 0
      if (mate) {
        const a = Math.atan2(mate.seat.x - seat!.x, mate.seat.z - seat!.z) - g.rotation.y
        toward = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.85, 0.85)
      }
      const company = !beside
        ? 0
        : pose.alone
          ? Math.max(0, Math.sin(t * 0.23 + id) * 5 - 4.2)
          : 0.8 + 0.2 * Math.sin(beat * 0.4)
      const aside = toward * company * (1 - attention)
      const breathe = Math.sin(beat * 1.5)
      base.rotation.set(
        pose.base[0] + 0.03 * Math.sin(beat * 0.31) + 0.008 * breathe,
        pose.base[1] * 0.5 + 0.26 * (aside + turn),
        pose.base[2] * 0.6 + slouch,
      )
      settle(near.visible ? full : reduced)
      head.rotation.set(
        pose.head[0] * 0.8 * (1 - attention) + 0.13 * nod + 0.02 * breathe - 0.2 * attention,
        0.75 * (aside + turn),
        0.04 * Math.sin(beat * 0.7) + pose.head[2],
      )
      blink(
        beat,
        0.3 * (aside + turn),
        -0.25 * attention,
        Math.max(attention, Math.abs(aside)),
        dt,
        voice,
        (talk?.smile ?? 0) * (1 - attention),
      )
      for (const { s, arm, elbow, wrist } of joints) {
        const gesture = s === (id % 2 ? 1 : -1) ? voice * (0.5 + 0.5 * Math.sin(beat * 1.8)) : 0
        const hand = s < 0 ? pose.right : pose.left
        // Whoever holds something keeps it still while talking.
        const free = hand.prop || hand.pole ? 0.2 * gesture : gesture
        spot.set(
          s * (hand.at[0] + 0.03 * free),
          (hand.lap ? hip : table) + hand.at[1] + 0.09 * free,
          hand.at[2] - 0.02 * free,
        )
        restHand(
          { s, arm, elbow, wrist },
          base,
          spot,
          hand.inward ?? 0.32,
          (hand.pitch ?? 0.06) - 0.3 * free,
          hand.roll,
          hand.pole,
        )
        if (wrist.morphTargetInfluences) wrist.morphTargetInfluences[0] = hand.curl ?? 0.22 - 0.1 * free
      }
    }
    ticks.push(update)
  }
  return people
}
