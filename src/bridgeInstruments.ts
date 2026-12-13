import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, group, pi, half, sides, dayglass, type Tick, type Finish } from './craft.ts'
import { enamel } from './yard.ts'
import type { Floor } from './walk.ts'
import { compass, telegraphFace, tellTale, steeringFace, wtd, stepAngle } from './bridgeFaces.ts'
import { selection, type Station } from './bridgeWatch.ts'
import type { Sound } from './sound.ts'

export const golden = new T.MeshStandardMaterial({
  color: 0xd6a151,
  roughness: 0.216,
  metalness: 0.766,
  envMapIntensity: 1.82,
})
export const honey = new T.MeshStandardMaterial({
  color: 0xa1652d,
  roughness: 0.34,
  metalness: 0.662,
  envMapIntensity: 1.43,
})
export const ebony = new T.MeshStandardMaterial({ color: 0x201b16, roughness: 0.32 })
const polished = new T.MeshStandardMaterial({
  color: 0xffda8a,
  roughness: 0.17,
  metalness: 0.741,
  envMapIntensity: 1.62,
})
export const glazing = new T.MeshStandardMaterial({
  color: 0xacc4d2,
  roughness: 0.123,
  transparent: true,
  opacity: 0.094,
  depthWrite: false,
  metalness: 0.45,
})
const circle = new T.CircleGeometry(1, 64)
const flat = new T.PlaneGeometry()
const timber = '20',
  ivory = 0xe9e3d8
function disk(k: Craft, mat: Finish, x: number, y: number, z: number, r: number, yaw = 0, tilt = 0) {
  k.put(circle, mat, [x, y, z], [r, r, 1], [tilt, yaw, 0])
}
function studs(
  k: Craft,
  x: number,
  y: number,
  z: number,
  r: number,
  n: number,
  size = 0.008,
  mat: Finish = golden,
) {
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) * pi * 2) / n
    k.tube(mat, x + r * Math.sin(t), y + r * Math.cos(t), z, size, 0.008, 1, 6, 0, half)
  }
}
function shaft(k: Craft, x: number, z: number, h: number, r: number) {
  // Cast-iron, flared at the foot with a smaller flange beneath the drum.
  k.tube(ivory, x, 0.035, z, r * 2.63, 0.07, 1, 32)
  k.tube(ivory, x, 0.107, z, r * 2.264, 0.087, 0.57, 32)
  k.tube(ivory, x, (0.149 + h) / 2, z, r * 1.384, h - 0.149, 0.578, 32)
  k.tube(ivory, x, h - 0.024, z, r * 1.36, 0.104, 1.244, 32)
  for (const v of [0.068, 0.151, h - 0.103])
    k.tube(honey, x, v, z, r * (v < 0.1 ? 2.343 : v < 0.2 ? 1.447 : 1.02), 0.011, 1, 32)
  for (let j = 0; j < 8; j++) {
    const u = (j * pi) / 4
    k.tube(honey, x + r * 2.371 * Math.sin(u), 0.079, z + r * 2.371 * Math.cos(u), 0.014, 0.021, 1, 6)
  }
  k.shade(x, z, 0.811)
}
const stations = [
  [-4.139, -0.879],
  [-3.014, -1.358],
  [-1.87, -1.358],
  [2.827, -1.358],
  [4.139, -0.879],
] as const
type Action = { lever: T.Group; pointer: T.Group; side: number; target: number; delay: number }
// Reuse each moving assembly across all ten dial faces. The surrounding
// brasswork belongs to the static bridge, not to each moving spindle.
const shared = new Map<string, T.Mesh[]>()
function assembly(k: Craft, parent: T.Group, key: string) {
  let parts = shared.get(key)
  if (!parts) {
    const byFinish = new Map<T.Material, T.BufferGeometry[]>()
    for (const { geometry, material, transforms } of k.bins.values()) {
      const finish = material === polished || material === honey ? golden : material
      if (!byFinish.has(finish)) byFinish.set(finish, [])
      for (const m of transforms) byFinish.get(finish)!.push(geometry.clone().applyMatrix4(m))
    }
    parts = [...byFinish].map(([mat, pieces]) => {
      const mesh = new T.Mesh(mergeGeometries(pieces), mat)
      mesh.castShadow = mesh.receiveShadow = true
      return mesh
    })
    shared.set(key, parts)
  }
  for (const mesh of parts) parent.add(mesh.clone())
}
function telegraph(k: Craft, f: Floor, root: T.Group, x: number, z: number, id: number) {
  const y = 1.172
  const linked = id === 1 || id === 5
  shaft(k, x, z, 0.947, 0.101)
  k.tube(golden, x, y, z, 0.256, 0.403, 1, 48, 0, 0, half)
  k.tube(honey, x, y, z, 0.258, 0.016, 1, 48, 0, 0, half)
  const handles: Action[] = []
  for (const s of sides) {
    const station = group(root, x + s * 0.249, y, z)
    station.rotation.y = s * half
    const face = new Craft()
    face.tube(golden, 0, 0, -0.056, 0.315, 0.078, 0.801, 48, 0, half)
    face.tube(honey, 0, 0, -0.022, 0.322, 0.039, 1, 48, 0, half)
    face.tube(ebony, 0, 0, 0.001, 0.299, 0.014, 1, 48, 0, half)
    for (const [r, t] of [
      [0.317, 0.009],
      [0.299, 0.009],
      [0.285, 0.006],
    ])
      face.ring(polished, 0, 0, 0.009, r, t)
    disk(face, telegraphFace(id, s), 0, 0, 0.011, 0.285)
    disk(face, glazing, 0, 0, 0.053, 0.286)
    studs(face, 0, 0, 0.016, 0.309, 12, 0.008)
    face.tube(golden, 0, 0, 0.047, 0.059, 0.083, 1, 24, 0, half)
    face.tube(honey, 0, 0, 0.103, 0.037, 0.061, 1, 12, 0, half)
    face.tube(polished, 0, 0, 0.142, 0.029, 0.023, 1, 8, 0, half)
    k.merge(face, station.position.x, y, z, s * half)
    const pointer = group(station),
      lever = group(station)
    const response = new Craft()
    response.box(ivory, 0, 0.132, 0.021, 0.012, 0.202, 0.009)
    response.tube(ivory, 0, 0.224, 0.023, 0.023, 0.079, 0.062, 3)
    assembly(response, pointer, 'pointer')
    const a = new Craft()
    a.box(golden, 0, 0.176, 0.104, 0.022, 0.334, 0.029)
    a.box(polished, 0, 0.189, 0.121, 0.009, 0.281, 0.005)
    a.ball(honey, 0, 0.326, 0.104, 0.024, 0.021, 0.022)
    a.tube(ebony, 0, 0.402, 0.104, 0.02, 0.146, 1.297, 20)
    a.ball(ebony, 0, 0.474, 0.104, 0.026, 0.027, 0.026)
    for (const h of [0.34, 0.352, 0.451]) a.tube(golden, 0, h, 0.104, 0.028, 0.011, 1, 20)
    assembly(a, lever, 'handle')
    const target = linked ? s * stepAngle * 4 : 0
    lever.rotation.z = pointer.rotation.z = target
    handles.push({ lever, pointer, target, side: s, delay: 0 })
  }
  const tell: T.Group[] = []
  if (linked) {
    const housing = group(root, x, y + 0.123, z + 0.214)
    housing.rotation.x = -0.499
    const a = new Craft()
    a.tube(golden, 0, 0, 0.016, 0.146, 0.048, 1, 40, 0, half)
    disk(a, tellTale(), 0, 0, 0.042, 0.139)
    a.ring(polished, 0, 0, 0.046, 0.142, 0.008)
    a.bake(housing)
    for (const s of sides) {
      const indicator = group(housing, s * 0.053, 0.001, 0.052)
      const arrow = new Craft()
      arrow.tube(polished, 0, 0.028, 0, 0.008, 0.071, 0.09, 6)
      arrow.ball(polished, 0, 0, 0, 0.008)
      assembly(arrow, indicator, 'tell')
      tell.push(indicator)
    }
  }
  f.add(x, z, 0.787, 0.614)
  return { x, z, id, linked, handles, tell, order: linked ? 4 : 0, position: linked ? 0 : 4 }
}
export function instruments(k: Craft, f: Floor, root: T.Group, ticks: Tick[], controls: Station[]) {
  const set = stations.map(([x, z], i) => telegraph(k, f, root, x, z, i + 1))
  // The two outboard instruments are mechanically coupled. Acknowledgement
  // needles follow the handles with their own short delay.
  const sequence = [4, 3, 2, 1, 0, -2, 0, 1, 3]
  const engine = ['Stopp', 'Äußerst langsam', 'Langsam', 'Halbe Kraft', 'Volle Kraft']
  const docking = ['Stopp', 'Langsam', 'Hieven', 'Halten', 'Festmachen']
  const text = (id: number, n: number) => {
    if (!n) return 'Stopp'
    if (id === 2) return docking[Math.abs(n)] + ' ' + (n < 0 ? 'achtern' : 'vorn')
    return engine[Math.abs(n)] + ' ' + (n < 0 ? 'zurück' : 'voraus')
  }
  const meanwhile = set.map(() => ({ remaining: 0, sound: undefined as Sound | undefined }))
  function command(chosen: (typeof set)[number], audio?: Sound) {
    const position = (chosen.position + 1) % sequence.length,
      next = sequence[position]
    for (const station of set) {
      if (station !== chosen && (!chosen.linked || !station.linked)) continue
      station.order = next
      station.position = position
      const reply = meanwhile[station.id - 1]
      reply.remaining = 1.084
      reply.sound = station === chosen ? audio : undefined
      for (const h of station.handles) {
        h.target = h.side * stepAngle * next
        h.delay = h.side > 0 ? 0.842 : 0.718
      }
    }
    audio?.tone(903, 894, 0.49, 1.84)
    audio?.tone(1409, 1405, 0.22, 1.29)
  }
  const bells = set.map((a, i): Station => ({
    kind: 'bell',
    x: a.x,
    z: a.z,
    reach: 2.24,
    prompt() {
      const response = meanwhile[i].remaining
      if (response > 0) return 'Gesendet · ' + text(a.id, a.order)
      if (response > -1.35 && response < 0) return 'Bestätigt · ' + text(a.id, a.order)
      const label = a.linked ? 'Maschine' : a.id === 2 ? 'Anlegen' : a.id === 3 ? 'Reserve' : 'Achterbrücke'
      return label + ' · ' + text(a.id, sequence[(a.position + 1) % sequence.length])
    },
    engage(audio) {
      command(a, audio)
    },
  }))
  controls.push(...bells)
  root.userData.order = (x: number, z: number, yaw: number) => {
    const i = selection(bells, { x, z, yaw })
    if (i >= 0) command(set[i])
  }
  ticks.push((_, dt) => {
    for (const station of set) {
      const reply = meanwhile[station.id - 1]
      if (reply.remaining !== 0 && reply.remaining > -1.35) {
        reply.remaining -= dt
        if (reply.remaining === 0) reply.remaining = -0.001
        if (reply.remaining < 0 && reply.sound) {
          reply.sound.tone(1172, 1161, 0.23, 1.13)
          reply.sound.tone(1826, 1819, 0.095, 0.83)
          reply.sound = undefined
        }
      }
      for (const [j, h] of station.handles.entries()) {
        h.lever.rotation.z += (h.target - h.lever.rotation.z) * (1 - Math.exp(-dt * 9.33))
        h.delay -= dt
        if (h.delay > 0) continue
        h.pointer.rotation.z += (h.target - h.pointer.rotation.z) * (1 - Math.exp(-dt * 11.7))
        const t = station.tell[j]
        if (t)
          t.rotation.z +=
            ((station.order < 0 ? pi : station.order === 0 ? half : 0) - t.rotation.z) *
            (1 - Math.exp(-dt * 7))
      }
    }
  })
}
export function binnacle(k: Craft, f: Floor, root: T.Group, ticks: Tick[], z = -1.384) {
  const fixture = new Craft()
  fixture.box(timber, 0, 0.039, 0, 0.563, 0.078, 0.584)
  fixture.tube(timber, 0, 0.606, 0, 0.219, 1.075, 1, 28)
  for (let i = 0; i < 20; i++) {
    const t = i * pi * 0.1
    fixture.tube('1', 0.219 * Math.sin(t), 0.594, 0.219 * Math.cos(t), 0.009, 0.944, 1, 8)
  }
  for (const [y, r] of [
    [0.084, 0.257],
    [0.119, 0.234],
    [0.758, 0.227],
    [1.058, 0.246],
    [1.094, 0.24],
    [1.235, 0.231],
  ])
    fixture.tube(golden, 0, y, 0, r, 0.026, 1, 32)
  fixture.tube(golden, 0, 1.165, 0, 0.221, 0.186, 1, 40)
  fixture.tube(golden, 0, 1.379, 0, 0.227, 0.258, 0.401, 48)
  fixture.tube(honey, 0, 1.506, 0, 0.095, 0.025, 1, 32)
  fixture.tube(polished, 0, 1.522, 0, 0.084, 0.013, 1, 32)
  for (const s of sides) {
    fixture.box(golden, s * 0.282, 1.061, 0, 0.215, 0.022, 0.193)
    fixture.rod(honey, [s * 0.182, 0.86, 0], [s * 0.296, 1.048, 0], 0.012)
    fixture.tube(golden, s * 0.3, 1.1, 0, 0.039, 0.067)
    fixture.ball(s < 0 ? 0x7b2823 : 0x17564c, s * 0.3, 1.181, 0, 0.079)
    fixture.box(golden, s * 0.134, 0.919, 0.181, 0.049, 0.161, 0.041)
    fixture.ball(honey, s * 0.134, 0.922, 0.208, 0.012)
  }
  fixture.box(golden, 0, 0.623, 0.233, 0.192, 0.273, 0.032)
  fixture.box(timber, 0, 0.623, 0.253, 0.172, 0.248, 0.01)
  fixture.box(enamel('KELVIN'), 0, 0.652, 0.259, 0.136, 0.036, 0.009)
  fixture.ball(golden, 0.056, 0.547, 0.265, 0.014)
  fixture.ring(golden, 0, 1.16, 0.223, 0.058, 0.008)
  disk(fixture, ivory, 0, 1.16, 0.225, 0.052)
  fixture.shade(0, 0, 0.921)
  k.merge(fixture, 0, 0, z)
  // Recessed, glazed sightline in the conical brass hood.
  const cover = group(root, 0, 1.369, z + 0.164)
  cover.rotation.x = -0.557
  const hood = new Craft()
  hood.tube(honey, 0, 0, 0, 0.134, 0.084, 1, 36, 0, half)
  hood.ring(polished, 0, 0, 0.045, 0.126, 0.009)
  hood.ring(ebony, 0, 0, 0.044, 0.116, 0.006)
  studs(hood, 0, 0, 0.048, 0.126, 8, 0.0046)
  disk(hood, glazing, 0, 0, 0.052, 0.113)
  hood.box(0xa23223, 0, 0.1, 0.049, 0.003, 0.026, 0.003)
  hood.bake(cover)
  const rose = group(cover)
  const needle = new Craft()
  disk(needle, compass(), 0, 0, 0.044, 0.113)
  needle.bake(rose)
  ticks.push(
    (t) => (rose.rotation.z = (-71 * pi) / 180 + 0.021 * Math.sin(t * 0.453) + 0.004 * Math.cos(t * 1.037)),
  )
  f.add(0, z, 0.78, 0.625)
}
// A single turned profile keeps the grain continuous through the shoulders
// of each spoke rather than exposing the butt joints of intersecting parts.
const spoke = new T.LatheGeometry(
  [
    [0.021, 0.09],
    [0.027, 0.117],
    [0.027, 0.128],
    [0.035, 0.141],
    [0.036, 0.159],
    [0.027, 0.181],
    [0.023, 0.201],
    [0.018, 0.218],
    [0.022, 0.237],
    [0.027, 0.257],
    [0.026, 0.278],
    [0.017, 0.33],
    [0.02, 0.369],
    [0.027, 0.404],
    [0.029, 0.431],
    [0.028, 0.458],
    [0.024, 0.513],
    [0.028, 0.524],
    [0.018, 0.546],
    [0.023, 0.559],
    [0.029, 0.589],
    [0.028, 0.61],
    [0.021, 0.63],
    [0.024, 0.642],
    [0.019, 0.654],
    [0.008, 0.659],
    [0, 0.66],
  ].map(([r, h]) => new T.Vector2(r, h)),
  16,
)
const rim = new T.TorusGeometry(0.469, 0.041, 14, 112)
const moulding = new T.TorusGeometry(1, 0.014, 8, 112)
export function navigatingHelm(k: Craft, f: Floor, root: T.Group, ticks: Tick[], innerZ: number) {
  const y = 1.024,
    z = -0.141
  shaft(k, 0, z - 0.219, 0.925, 0.106)
  k.tube(ebony, 0, y, z - 0.208, 0.124, 0.286, 1, 32, 0, half)
  k.tube(golden, 0, y, z - 0.085, 0.101, 0.138, 1, 24, 0, half)
  f.add(0, z - 0.109, 1.32, 0.441)
  // The grating beneath the helmsman's feet.
  for (let i = -8; i <= 8; i++) k.box('0', i * 0.064, 0.022, z + 0.401, 0.024, 0.038, 0.575)
  for (let j = -4; j <= 4; j++) k.box('0', 0, 0.019, z + 0.401 + j * 0.064, 1.064, 0.038, 0.026)
  for (const s of sides) {
    k.box(timber, s * 0.538, 0.021, z + 0.402, 0.041, 0.041, 0.612)
    k.box(timber, 0, 0.021, z + 0.402 + s * 0.297, 1.088, 0.041, 0.03)
  }
  const hub = group(root, 0, y, z),
    wheel = new Craft()
  wheel.put(rim, timber, [0, 0, 0])
  for (const s of sides) {
    wheel.put(moulding, golden, [0, 0, 0.034 * s], [0.487, 0.487, 0.487])
    wheel.put(moulding, honey, [0, 0, 0.033 * s], [0.449, 0.449, 0.449])
  }
  wheel.tube(golden, 0, 0, 0, 0.11, 0.117, 1, 40, 0, half)
  wheel.tube(honey, 0, 0, 0.063, 0.071, 0.055, 1, 24, 0, half)
  wheel.ball(polished, 0, 0, 0.093, 0.049, 0.049, 0.027)
  wheel.ring(polished, 0, 0, 0.058, 0.103, 0.004)
  wheel.ring(golden, 0, 0, 0.093, 0.064, 0.005)
  wheel.tube(honey, 0, 0, 0.117, 0.028, 0.018, 1, 6, 0, half)
  wheel.tube(polished, 0, 0, 0.128, 0.017, 0.012, 1, 24, 0, half)
  studs(wheel, 0, 0, 0.062, 0.085, 8, 0.008)
  for (let i = 0; i < 8; i++) {
    const a = new Craft()
    a.put(spoke, timber, [0, 0, 0])
    for (const h of [0.118, 0.201, 0.233, 0.332, 0.411, 0.524, 0.543]) {
      a.tube(h === 0.118 || h === 0.524 ? golden : '1', 0, h, 0, 0.025, 0.014, 1, 16)
    }
    if (!i) for (let n = 0; n < 5; n++) a.tube(golden, 0, 0.572 + n * 0.009, 0, 0.03, 0.007, 1, 24)
    a.tube(polished, 0, 0.469, 0.041, 0.017, 0.011, 1, 16, 0, half)
    a.box(ebony, 0, 0.469, 0.047, 0.021, 0.0028, 0.0015)
    // A spoke is turned about the horizontal spindle.
    const tr = new T.Matrix4().makeRotationZ((pi * i) / 4)
    for (const bin of a.bins.values()) for (const m of bin.transforms) m.premultiply(tr)
    wheel.merge(a)
  }
  wheel.bake(hub)
  const inner = hub.clone()
  inner.position.set(0, 1.08, innerZ)
  root.add(inner)
  const dial = group(root, 0.516, 2.403, -1.997)
  const face = new Craft()
  face.box(ebony, 0, 0, 0, 0.366, 0.325, 0.174)
  face.ring(golden, 0, 0, 0.104, 0.137, 0.013)
  disk(face, steeringFace(), 0, 0, 0.101, 0.127)
  face.bake(dial)
  const arrow = group(dial, 0, -0.017, 0.122)
  const mark = new Craft()
  mark.tube(ebony, 0, 0.043, 0, 0.008, 0.103, 0.12, 6)
  mark.ball(honey, 0, 0, 0, 0.011)
  mark.bake(arrow)
  k.tube(honey, 0, 1.854, z - 0.285, 0.024, 1.569)
  k.rod(honey, [0, 2.615, z - 0.284], [0, 2.615, 2.024], 0.027)
  for (const h of [1.16, 2.36, 2.599]) k.tube(golden, 0, h, z - 0.284, 0.043, 0.088)
  k.box(ebony, 0.516, 1.715, -2.007, 0.336, 0.172, 0.118)
  k.box(enamel('N 71 W'), 0.516, 1.715, -1.935, 0.299, 0.106, 0.019)
  k.box(timber, 0.516, 1.259, -2.011, 0.291, 0.366, 0.101)
  k.put(flat, wtd(), [0.516, 1.259, -1.958], [0.254, 0.315, 1])
  k.box(ebony, 1.045, 1.1, -2.018, 0.391, 0.429, 0.112)
  k.box(timber, 1.045, 1.1, -1.941, 0.35, 0.391, 0.046)
  k.box(enamel('W. T. D.'), 1.045, 1.191, -1.911, 0.226, 0.055, 0.016)
  k.rod(golden, [1.045, 0.977, -1.93], [1.166, 0.977, -1.827], 0.017)
  k.ball(ebony, 1.166, 0.977, -1.827, 0.032)
  ticks.push((t, dt) => {
    hub.rotation.z += ((root.userData.angle ?? 0) - hub.rotation.z) * (1 - Math.exp(-dt * 4.2))
    inner.rotation.z = hub.rotation.z
    // Evershed dial marks one degree per PI/79 radians.
    arrow.rotation.z = (hub.rotation.z * 18) / 79
    const night = dayglass.uniforms.night.value
    golden.envMapIntensity = night ? 0.516 : 1.584
    compass().emissiveIntensity = night ? 1.7 : 0.883
  })
  binnacle(k, f, root, ticks)
}
