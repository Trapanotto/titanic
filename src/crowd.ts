import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { beam } from './beam.ts'
import { half, pi, rng, sides } from './craft.ts'
import { fadeAt, filmFrame, shots } from './sequence.ts'

// Some 1,500 people were still aboard when the last boat left. The film shows
// them at a distance, as a crowd that thickens on the boat deck and drifts aft
// ahead of the water. All positions follow from film time. Changes in number
// happen only on a cut, so nobody appears or vanishes in view.
type Look = { coat: number; lower: number; hat: number; brim: number; skirt: boolean; belt: boolean }
const looks: Look[] = [
  { coat: 0x24262c, lower: 0x1c1d22, hat: 0x1b1b1f, brim: 0.13, skirt: false, belt: true },
  { coat: 0x4a3d33, lower: 0x26231f, hat: 0x4a4036, brim: 0.15, skirt: false, belt: false },
  { coat: 0x2f3438, lower: 0x24262b, hat: 0x33302c, brim: 0.12, skirt: false, belt: true },
  { coat: 0x4e2f33, lower: 0x3b262a, hat: 0x2c2023, brim: 0.24, skirt: true, belt: true },
  { coat: 0x39434e, lower: 0x2a323c, hat: 0x57483c, brim: 0.21, skirt: true, belt: false },
  { coat: 0x5d5346, lower: 0x37312a, hat: 0x3a2f27, brim: 0.12, skirt: false, belt: true },
]
function figure({ coat, lower, hat, brim, skirt, belt }: Look, n: number) {
  const parts: T.BufferGeometry[] = []
  const add = (g: T.BufferGeometry, color: number, at: number[], size = [1, 1, 1], turn = [0, 0, 0]) => {
    const tint = new T.Color(color),
      count = g.getAttribute('position').count
    g.applyMatrix4(
      new T.Matrix4().compose(
        new T.Vector3(...at),
        new T.Quaternion().setFromEuler(new T.Euler(turn[0], turn[1], turn[2])),
        new T.Vector3(...size),
      ),
    )
    g.setAttribute(
      'color',
      new T.Float32BufferAttribute(
        Array.from({ length: count * 3 }, (_, i) => [tint.r, tint.g, tint.b][i % 3]),
        3,
      ),
    )
    parts.push(g)
  }
  const tube = (top: number, bottom: number) => new T.CylinderGeometry(top, bottom, 1, 7, 1, true)
  if (skirt) add(tube(0.15, 0.29), lower, [0, 0.47, 0], [1, 0.94, 0.86])
  else
    for (const s of sides)
      add(tube(0.092, 0.068), lower, [s * 0.1, 0.43, 0.05 * s], [1, 0.86, 1], [-0.07 * s, 0, 0])
  // Coat skirts, chest, sloping shoulders.
  add(tube(0.165, 0.215), coat, [0, 0.9, 0], [1, 0.34, 0.72])
  add(tube(0.215, 0.165), coat, [0, 1.22, 0], [1, 0.36, 0.66])
  add(new T.SphereGeometry(1, 7, 4), coat, [0, 1.4, 0], [0.215, 0.09, 0.135])
  // Arms held in different ways: at rest, folded, reaching for a rail.
  const lift = [0.12, 0.85, 0.3, 0.7, 0.2, 1.25][n]
  for (const s of sides) {
    const bend = lift * (n % 2 && s < 0 ? 0.4 : 1)
    const elbow = [s * 0.27, 1.38 - 0.29 * Math.cos(bend * 0.6), 0.29 * Math.sin(bend * 0.6)]
    const hand = [
      s * (0.24 - 0.12 * bend),
      elbow[1] - 0.27 * Math.cos(bend * 1.5),
      elbow[2] + 0.27 * Math.sin(bend * 1.5),
    ]
    for (const [a, b, r] of [
      [[s * 0.22, 1.39, 0], elbow, 0.062],
      [elbow, hand, 0.05],
    ] as [number[], number[], number][]) {
      const from = new T.Vector3(...a),
        d = new T.Vector3(...b).sub(from)
      const g = new T.CylinderGeometry(r * 0.9, r, 1, 5, 1, true)
      g.scale(1, d.length(), 1)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()))
      const mid = from.addScaledVector(d, 0.5)
      add(g, coat, mid.toArray())
    }
    add(new T.OctahedronGeometry(0.052), 0xb58c72, hand)
  }
  if (belt)
    for (const s of sides) {
      add(new T.BoxGeometry(0.33, 0.36, 0.075), 0xbdb39c, [0, 1.2, s * 0.155])
      add(new T.BoxGeometry(0.07, 0.05, 0.3), 0xbdb39c, [s * 0.115, 1.42, 0])
    }
  add(tube(0.052, 0.06), 0xb08a70, [0, 1.5, 0.005], [1, 0.12, 1])
  add(new T.SphereGeometry(1, 7, 5), 0xb58c72, [0, 1.635, 0.012], [0.082, 0.112, 0.095])
  add(new T.SphereGeometry(1, 6, 4), 0x33251d, [0, 1.66, -0.018], [0.09, 0.1, 0.095])
  add(new T.CylinderGeometry(1, 1, 1, 9), hat, [0, 1.71, 0.01], [brim, 0.018, brim])
  add(new T.CylinderGeometry(0.84, 1, 1, 8), hat, [0, 1.76, 0], [0.095, 0.1, 0.1])
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))
}

export const passengerModels = () => looks.map(figure)

type Person = {
  // Film time of the cut on which this person is first and last seen.
  from: number
  until: number
  x: number
  y: number
  z: number
  // Where they end up, when they set off and how fast they climb.
  goal: number
  leave: number
  pace: number
  yaw: number
  phase: number
  size: number
}
const sheer = (x: number) => 1.65 * Math.pow(Math.abs(x) / 134.53, 4)
const boat = 18.44,
  promenade = 15.35
// Keep the fold of the tear clear once the hull parts.
export const tear = -26
export function population() {
  const rand = rng(1500),
    people: Person[] = []
  const person = (p: Partial<Person> & { x: number; y: number; z: number }): void => {
    people.push({
      from: 21,
      until: 99,
      goal: p.x,
      leave: 99,
      pace: 0,
      yaw: rand() * 2 * pi - pi,
      phase: rand() * 40,
      size: 0.93 + rand() * 0.12,
      ...p,
    })
  }
  // On the boat deck in knots of two to five, most of them near the boats.
  for (let i = 0; i < 104; i++) {
    const cx = -74 + 134 * rand(),
      s = rand() > 0.5 ? 1 : -1,
      cz = 9.5 + rand() * 0.5
    const from = [21, 28, 35, 35, 42][Math.floor(rand() * 5)]
    const aft = cx < -30 ? cx : -30 - rand() * 45
    const leave = 34 + 9 * rand() + (cx < 0 ? 5 : 0),
      pace = 1.5 + rand() * 1.1
    for (let j = 0; j < 2 + rand() * 4; j++)
      person({
        x: cx + (rand() - 0.5) * 1.9,
        y: boat,
        z: s * (cz + (rand() - 0.3) * 0.9),
        from,
        goal: aft + (rand() - 0.5) * 2.4,
        leave: leave + rand() * 1.5,
        pace: pace * (0.94 + rand() * 0.12),
      })
  }
  // Along the open rail between the two groups of davits, looking down.
  for (let i = 0; i < 74; i++) {
    const s = rand() > 0.5 ? 1 : -1
    person({
      x: -31 + rand() * 54,
      y: boat,
      z: s * (13.05 + rand() * 0.3),
      from: rand() > 0.5 ? 21 : 35,
      until: 48,
      yaw: (s > 0 ? 0 : pi) + (rand() - 0.5) * 0.8,
    })
  }
  // One deck below, half hidden by the bulwark and stanchions.
  for (let i = 0; i < 120; i++) {
    const s = rand() > 0.5 ? 1 : -1,
      x = -76 + rand() * 118
    person({
      x,
      y: promenade,
      z: s * (12.2 + rand() * 1.1),
      from: rand() > 0.6 ? 21 : 35,
      goal: Math.min(x, -30 - rand() * 44),
      leave: 36 + rand() * 9,
      pace: 1.4 + rand(),
      yaw: (s > 0 ? 0 : pi) + (rand() - 0.5) * 1.3,
    })
  }
  // The after decks fill as the bow goes down.
  for (let i = 0; i < 420; i++) {
    const x = -80 - 49 * rand() ** 0.85
    const edge = beam(x) - 0.75
    const rail = rand() > 0.42
    const s = rand() > 0.5 ? 1 : -1
    const z = rail ? s * (edge - rand() * 0.5) : (rand() * 2 - 1) * (edge - 1)
    // Leave the companionway, the hatch and the mast free.
    if (!rail && Math.abs(z) < 2.6) continue
    person({
      x,
      y: 12.2 + sheer(x),
      z,
      from: [28, 35, 42, 42, 48, 48, 54.94][Math.floor(rand() * 7)],
      yaw: rail ? (s > 0 ? 0 : pi) + (rand() - 0.5) : rand() * 2 * pi - pi,
    })
  }
  for (const [i, p] of people.entries()) {
    keepDry(p, (i * 0.618) % 1)
    // Whoever has hold of the rail lasts longer than the others.
    const grip = 24 + 62 * ((i * 0.382) % 1) ** 0.8 + (Math.abs(p.z) > beam(p.x) - 1.4 ? 30 : 0)
    // The film does not show anybody fall. Whoever could not hold on is no longer
    // in the picture when it cuts to the rising stern.
    if (steepest > grip) p.until = Math.min(p.until, rising)
  }
  return people
}
// The last wide shot of the stern, and how steep its deck becomes there.
const rising = shots.find(([from]) => from >= 61)![0]
const steepest = Math.max(...[0, 2, 4, 5.9].map((s) => Math.abs(filmFrame(rising + s).stern[1])))
// Where the sea stands on a deck of the bow, as film time goes by. Everything
// ahead of it is under water.
const tick = 0.5
const shoreline = (h: number) =>
  Array.from({ length: 49 }, (_, i) => {
    const [y, trim] = filmFrame(31 + i * tick).bow,
      a = (trim * pi) / 180
    return trim > -0.5 ? 999 : -18 - (y + Math.cos(a) * h) / Math.sin(a)
  })
const shores = new Map([18.44, 15.35].map((h) => [h, shoreline(h)]))
// Nobody waits for the water. They set off while it is still some way off and
// run as fast as it takes to stay ahead, the ones by the bow first.
function keepDry(p: Person, nerve: number) {
  const shore = shores.get(p.y)
  if (!shore) return
  const wet = (q: Person) =>
    shore.some((edge, i) => {
      const t = 31 + i * tick
      return t < Math.min(q.until, 54.94) && q.x - walked(q, t) > edge - 3
    })
  if (!wet(p)) return
  // On a sinking ship there is only one way to go.
  p.goal = Math.min(p.goal, -30 - nerve * 42)
  const first = shore.findIndex((edge) => p.x > edge - 3)
  p.leave = Math.min(p.leave, 31 + first * tick - 3 - 5 * nerve)
  p.pace = Math.max(p.pace, 1.8)
  while (wet(p) && p.pace < 5) p.pace += 0.2
  while (wet(p) && p.leave > 24) p.leave -= 0.5
}

function walked(p: Person, t: number) {
  const run = Math.max(0, p.x - p.goal),
    away = Math.max(0, t - p.leave)
  const travel = p.pace * (away - 0.8 * (1 - Math.exp(-away / 0.8)))
  return run * (1 - Math.exp(-((travel / Math.max(run, 0.01)) ** 1.6)))
}
export function crowd(fore: T.Group, aft: T.Group) {
  const people = population()
  // Each variant is drawn once for either half of the ship.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
  const models = passengerModels()
  const parts = [fore, aft].map((part) =>
    models.map((g) => {
      const m = new T.InstancedMesh(g, material, Math.ceil(people.length / looks.length) + 1)
      m.position.x = 18
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      m.visible = false
      m.count = 0
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      // Seen by the film camera and its shadows, never by the water's mirror.
      m.layers.set(1)
      m.userData.crowd = true
      part.add(m)
      return m
    }),
  )
  const inverse = [new T.Quaternion(), new T.Quaternion()],
    lean = new T.Quaternion(),
    turn = new T.Quaternion(),
    upright = new T.Quaternion(),
    sway = new T.Euler(),
    up = new T.Vector3(0, 1, 0),
    at = new T.Vector3(),
    size = new T.Vector3(),
    m = new T.Matrix4()
  return (t: number | null, frame?: ReturnType<typeof filmFrame>) => {
    const active = t !== null && !!frame && t >= 21 && t < 67
    for (const list of parts)
      for (const mesh of list) {
        mesh.visible = active
        mesh.count = 0
      }
    if (!active) return
    fore.updateMatrix()
    aft.updateMatrix()
    inverse[0].copy(fore.quaternion).invert()
    inverse[1].copy(aft.quaternion).invert()
    for (const [i, p] of people.entries()) {
      if (t < p.from || t >= p.until) continue
      // Walk at an even pace, easing in and out of it over a second or so.
      const run = Math.max(0, p.x - p.goal)
      const away = Math.max(0, t - p.leave)
      const gone = walked(p, t)
      const x = p.x - gone
      if (t >= 54.94 && p.x - walked(p, 54.94) > tear) continue
      const walking = run > 0 ? fadeAt(0, 1.4, away) * fadeAt(0, 2.2, run - gone) : 0
      const half2 = x > -18 ? 0 : 1
      const step = t * 5.6 * (0.9 + p.pace * 0.12) + p.phase
      const yaw = p.yaw + (-half - p.yaw) * walking + 0.16 * Math.sin(t * 0.31 + p.phase) * (1 - walking)
      // Bodies stay close to the vertical while the deck tilts under them.
      turn.setFromAxisAngle(up, yaw)
      lean.setFromEuler(sway.set(0.025 * Math.sin(step) + 0.07 * walking * Math.max(0, p.pace - 1.6), 0, 0.022 * Math.sin(t * 0.7 + p.phase * 3)))
      upright.copy(inverse[half2]).multiply(turn).multiply(lean)
      at.set(x, p.y + walking * 0.025 * Math.abs(Math.sin(step)), p.z)
      const mesh = parts[half2][i % looks.length]
      if (mesh.count >= mesh.instanceMatrix.count) continue
      mesh.setMatrixAt(mesh.count++, m.compose(at, upright, size.setScalar(p.size)))
    }
    for (const list of parts) for (const mesh of list) mesh.instanceMatrix.needsUpdate = true
  }
}
