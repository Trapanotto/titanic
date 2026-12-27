import * as T from 'three'
import { onPhone } from './assets.ts'
import { cast } from './cast.ts'
import { Craft, brass, group, lantern, pi, rng } from './craft.ts'
import { statue } from './figure.ts'
import { restHand, sit } from './seated.ts'
import { dress } from './tailoring.ts'
import { idle, lag } from './evacuation.ts'
import { fadeAt } from './sequence.ts'
import { paced } from './temporal.ts'

// The last shot comes within a few metres of two boats. The people in them are
// those from the tour, with real faces and cloth: each look is posed once and
// then drawn for every seat it takes. All but a few watch the ship go: how far a
// look turns its head decides how the person sits.
const cork = 0x8f8674,
  canvas = 0x8d8371,
  rug = [0x5d4c44, 0x47525a, 0x5a5f50]
const hip = 0.56
type Look = {
  identity: number
  pose: 'row' | 'lap' | 'huddle' | 'turned'
  belt?: boolean
  blanket?: number
  head: [number, number]
}
const looks: Look[] = [
  // Oarsmen turn to the side on which the ship lies, see `pose`.
  { identity: 4, pose: 'row', belt: true, head: [0.02, 0.92] },
  { identity: 18, pose: 'row', head: [-0.02, 0.74] },
  { identity: 0, pose: 'row', head: [0.06, 0.5] },
  { identity: 0, pose: 'huddle', belt: true, head: [0.2, 0.15] },
  { identity: 6, pose: 'turned', blanket: 0, head: [-0.05, -0.6] },
  { identity: 29, pose: 'lap', belt: true, head: [0.02, 0.7] },
  { identity: 11, pose: 'huddle', blanket: 1, head: [0.24, -0.2] },
  { identity: 1, pose: 'turned', belt: true, head: [0, 0.55] },
  { identity: 30, pose: 'lap', blanket: 2, head: [0.12, -0.65] },
]
export function bowLight(k: Craft) {
  k.tube(0x705340, 3.337, 1.57, 0, 0.016, 1.08, 1, 6)
  k.tube(brass, 3.337, 2.082, 0, 0.092, 0.045, 1, 10)
  k.ball(lantern, 3.337, 2.18, 0, 0.058, 0.091, 0.058)
  k.tube(brass, 3.337, 2.274, 0, 0.077, 0.063, 0.57, 9)
}
const oarsmen = 3,
  men = [3, 4],
  ladies = [5, 6, 7, 8]
// The middle of the place where the stern goes under.
const grave = new T.Vector3(-44, 0, -15)
const twist = 0.38
// Soaked, dusty or simply old: nobody's coat has quite the same black.
const dyes = [
  [1, 1, 1],
  [0.78, 0.8, 0.9],
  [1.12, 0.94, 0.78],
  [0.7, 0.62, 0.58],
  [0.86, 0.94, 0.86],
]
const at = new T.Vector3()

function pose(
  model: T.Group,
  { identity, pose, belt, blanket, head }: Look,
  id: number,
  distant: boolean,
  side: number,
) {
  const aside = pose === 'row' ? head[1] * side : head[1]
  const cloth = dress(model, cast[identity].coat, distant, identity)
  sit(cloth, hip, id)
  const { base, joints } = cloth
  base.rotation.set(
    { row: 0.2, lap: 0.07, huddle: 0.42, turned: 0.05 }[pose],
    pose === 'turned' ? Math.sign(aside) * twist : pose === 'row' ? aside * 0.24 : 0,
    0.03 * Math.sin(id * 5),
  )
  // The face stays level however far the back is bent.
  cloth.head.rotation.set(head[0] - base.rotation.x * 0.55, aside, 0.05 * Math.sin(id * 3))
  for (const joint of joints) {
    const { s } = joint
    if (pose === 'row') at.set(s * 0.13, hip + 0.3, 0.47)
    else if (pose === 'huddle') at.set(s * -0.03, hip + 0.2 + s * 0.02, 0.36)
    else if (pose === 'turned') at.set(s * 0.12, hip + 0.1, 0.24)
    else at.set(s * 0.05, hip + 0.13 + s * 0.012, 0.2)
    restHand(joint, base, at, pose === 'huddle' ? 1 : 0.4, pose === 'row' ? -0.1 : 0.12)
  }
  const k = new Craft()
  if (belt) {
    base.add(vest(distant))
    for (const s of [-1, 1]) {
      k.rod(canvas, [s * 0.1, 0.42, 0.15], [s * 0.112, 0.512, 0], 0.017, 6)
      k.rod(canvas, [s * 0.112, 0.512, 0], [s * 0.1, 0.42, -0.15], 0.017, 6)
    }
  }
  k.bake(base)
  if (blanket !== undefined) base.add(shawl(rug[blanket], distant))
}

// Slabs of cork sewn into canvas, in two rows, tied under the arms.
function vest(distant: boolean) {
  const n = distant ? 24 : 72,
    rows = distant ? 8 : 24
  const pos: number[] = [],
    index: number[] = []
  const pad = (v: number) => Math.min(1, Math.abs(Math.sin(v * pi)) * 1.7) ** 0.6
  for (let i = 0; i <= rows; i++) {
    const v = i / rows
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * 2 * pi,
        front = Math.abs(Math.cos(a)) ** 0.7
      const hem = Math.min(1, Math.sin(v * pi) * 5)
      const thick = hem * (0.012 + 0.036 * front * pad(v * 2) * pad((j / n) * 8))
      const slope = 0.012 * Math.sin(v * pi)
      // Broad in front and behind, drawn in at the sides.
      pos.push(
        Math.sin(a) * (0.158 + slope + thick * 0.5),
        0.165 + 0.29 * v,
        Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.62 * (0.128 + slope + thick),
      )
      if (i && j) {
        const p = pos.length / 3 - 1
        index.push(p - n - 2, p - n - 1, p, p - n - 2, p, p - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return new T.Mesh(g, new T.MeshStandardMaterial({ color: cork, roughness: 0.93, side: T.DoubleSide }))
}

// A steamer rug over the shoulders, open in front, in heavy folds.
function shawl(colour: number, distant: boolean) {
  const n = distant ? 20 : 64,
    rows = distant ? 6 : 18
  const pos: number[] = [],
    index: number[] = []
  for (let i = 0; i <= rows; i++) {
    const v = i / rows
    for (let j = 0; j <= n; j++) {
      const a = (j / n - 0.5) * 2 * (pi - 0.42 + 0.3 * (1 - v)),
        fold = Math.sin(a * 8 + 1.1 * Math.sin(v * 4 + a)) * 0.017 * v + Math.sin(a * 3 + v * 5) * 0.012
      // From the collar out over the shoulders, then straight down.
      const over = Math.sin(Math.min(1, v * 2.6) * pi * 0.5)
      const w = 0.09 + 0.205 * over + 0.045 * v + fold,
        d = 0.095 + 0.125 * over + 0.06 * v + fold
      pos.push(Math.sin(a) * w, 0.525 - 0.06 * over - 0.43 * v * v ** 0.3, -Math.cos(a) * d + 0.005)
      if (i && j) {
        const p = pos.length / 3 - 1
        index.push(p - n - 2, p - n - 1, p, p - n - 2, p, p - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return new T.Mesh(g, new T.MeshStandardMaterial({ color: colour, roughness: 0.96, side: T.DoubleSide }))
}

type Rider = {
  look: number
  dye: number[]
  x: number
  y: number
  z: number
  yaw: number
  size: number
  phase: number
  // The oar in this person's hands, and whether the head sinks at the end.
  oar?: [j: number, h: number]
  bows: boolean
}
function seating(boat: number, index: number, bearing: number) {
  const random = rng(77 + boat * 31),
    riders: Rider[] = []
  let last = [-1, -1]
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 1.016
    for (const s of Math.abs(x) < 2.3 ? [-1, 0, 1] : [-1, 1]) {
      // An oarsman sits just before each of the oars that are out.
      const j = i - 2,
        rows = s !== 0 && j >= 0 && j < 4 && !idle(index, j, s)
      let look = rows ? (i + (s > 0 ? 1 : 0)) % oarsmen : 0
      while (!rows) {
        const from = random() < 0.36 ? men : ladies
        look = from[Math.floor(random() * from.length)]
        if (!last.includes(look)) break
      }
      last = [last[1], look]
      const { head, pose } = looks[look]
      const gaze = head[1] + (pose === 'turned' ? Math.sign(head[1]) * twist : 0)
      // Some hide their faces or look after the people next to them.
      const away = random() < 0.14
      const seat = Math.cos(bearing - gaze - pi / 2) > 0 ? pi / 2 : -pi / 2
      riders.push({
        look,
        dye: dyes[Math.floor(random() * dyes.length)],
        x: rows ? (j - 1.5) * 1.089 + 0.47 : x + (random() - 0.5) * 0.12,
        y: 0.8 + 0.32 * (x / 4.57) ** 2 - hip + 0.07,
        z: s * (Math.abs(x) < 2.3 ? 0.53 : 0.32) + (random() - 0.5) * 0.05,
        // Oarsmen sit with their backs to the lantern in the bow.
        yaw: rows ? -pi / 2 : away ? seat + (random() - 0.5) * 0.7 : bearing - gaze + (random() - 0.5) * 0.24,
        size: 0.96 + random() * 0.07,
        phase: random() * 40,
        oar: rows ? [j, s] : undefined,
        bows: !rows && random() < 0.5,
      })
    }
  }
  return riders
}

export function survivors(ship: T.Object3D) {
  const root = group(ship)
  const sets: {
    own: Rider[]
    boat: number
    matrix: T.InstancedBufferAttribute
    was: T.InstancedBufferAttribute
  }[] = []
  const lights = [0, 1].map(() => group(root))
  function build(boats: { g: T.Object3D; index: number }[]) {
    for (const [boat, { g, index }] of boats.entries()) {
      const k = new Craft()
      bowLight(k)
      k.bake(lights[boat])
      lights[boat].traverse((o) => o.layers.set(1))
      const distant = onPhone() || boat > 0
      g.updateWorldMatrix(true, false)
      const wreck = g.worldToLocal(grave.clone()),
        bearing = Math.atan2(wreck.x, wreck.z)
      const riders = seating(boat, index, bearing)
      // Seen by a man who looks aft, along -x.
      const side = Math.sign(Math.sin(bearing + pi / 2))
      for (const [id, look] of looks.entries()) {
        const own = riders.filter((r) => r.look === id)
        if (!own.length) continue
        const model = new T.Group()
        pose(model, look, id, distant, side)
        const matrix = new T.InstancedBufferAttribute(new Float32Array(own.length * 16), 16)
        matrix.setUsage(T.DynamicDrawUsage)
        const was = new T.InstancedBufferAttribute(new Float32Array(own.length * 16), 16)
        was.setUsage(T.DynamicDrawUsage)
        const color = new T.InstancedBufferAttribute(new Float32Array(own.flatMap((r) => r.dye)), 3)
        for (const { geometry, material, cloth } of statue(model)) {
          geometry.setAttribute('was', was)
          const mesh = new T.InstancedMesh(geometry, material, 0)
          mesh.instanceMatrix = matrix
          mesh.count = own.length
          if (cloth) mesh.instanceColor = color
          mesh.frustumCulled = false
          mesh.castShadow = !!cloth
          mesh.receiveShadow = true
          // Seen by the film camera, never by the water's mirror.
          mesh.layers.set(1)
          root.add(mesh)
          paced.add(mesh)
        }
        sets.push({ own, boat, matrix, was })
      }
    }
  }
  const place = new T.Matrix4(),
    turn = new T.Quaternion(),
    angles = new T.Euler(0, 0, 0, 'YXZ'),
    spot = new T.Vector3(),
    size = new T.Vector3()
  // `stroke`: the angle of the oars of a boat, which its oarsmen follow.
  return (boats: { g: T.Object3D; stroke: number; index: number }[] | null, t = 0) => {
    root.visible = !!boats
    if (!boats) return
    if (!sets.length) build(boats)
    for (const [i, { g }] of boats.entries()) {
      lights[i].position.copy(g.position)
      lights[i].quaternion.copy(g.quaternion)
      lights[i].scale.copy(g.scale)
    }
    for (const { own, boat, matrix, was } of sets) {
      was.array.set(matrix.array)
      was.needsUpdate = true
      const { g, stroke, index } = boats[boat]
      g.updateMatrix()
      for (const [i, r] of own.entries()) {
        const rows = r.oar,
          beat = t * 0.6 + r.phase
        const pull = rows ? Math.cos(stroke + lag(index, ...rows)) : 0
        // The sea has closed. One after the other they look down.
        const low = r.bows ? 0.2 * fadeAt(0, 2.6, t - 73.6 - (r.phase % 3)) : 0
        angles.set(
          rows ? 0.24 * pull : low + 0.02 * Math.sin(beat * 1.3),
          r.yaw + (rows ? 0 : 0.08 * Math.sin(beat * 0.5)),
          0.014 * Math.sin(beat * 0.9),
        )
        place.compose(
          spot.set(r.x - 0.13 * pull, r.y, r.z),
          turn.setFromEuler(angles),
          size.setScalar(r.size),
        )
        place.premultiply(g.matrix).toArray(matrix.array, 16 * i)
      }
      matrix.needsUpdate = true
    }
  }
}
