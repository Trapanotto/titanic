import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { band } from './band.ts'
import type { Stance } from './carried.ts'
import { cast, evening } from './cast.ts'
import { company } from './company.ts'
import { Craft, brass, dark, group, half, pi, sides, type Tick } from './craft.ts'
import { restHand, sit } from './seated.ts'
import { dress } from './tailoring.ts'
import type { Floor, Seat } from './walk.ts'

const varnish = new T.MeshPhysicalMaterial({
  color: 0x8a3f1c,
  roughness: 0.32,
  clearcoat: 0.7,
  clearcoatRoughness: 0.16,
})
const ebony = new T.MeshStandardMaterial({ color: 0x17130f, roughness: 0.34 })
const gut = new T.MeshStandardMaterial({ color: 0xd9c9a2, roughness: 0.4, metalness: 0.25 })
const hair = new T.MeshStandardMaterial({ color: 0xeee6cf, roughness: 0.7 })
const stickWood = new T.MeshStandardMaterial({ color: 0x5b2a14, roughness: 0.35 })

const join = (list: T.BufferGeometry[]) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)))!
const bar = (a: T.Vector3, b: T.Vector3, r: number, r2 = r, n = 8) => {
  const way = b.clone().sub(a)
  return new T.CylinderGeometry(r2, r, way.length(), n)
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()))
    .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
}
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

// A violin, lying in the x-y plane: the end button at the origin, the scroll at
// +y, the strings towards +z. Larger sizes keep the outline but not the depth.
function violin(size: number, deep: number) {
  const g = new T.Group()
  const outline = new T.Shape()
  outline.moveTo(0, 0)
  for (const s of [1, -1]) {
    const p = (x: number, y: number): [number, number] => [s * x, y]
    if (s > 0) {
      outline.bezierCurveTo(...p(0.07, -0.002), ...p(0.104, 0.03), ...p(0.104, 0.085))
      outline.bezierCurveTo(...p(0.104, 0.115), ...p(0.095, 0.128), ...p(0.09, 0.142))
      outline.bezierCurveTo(...p(0.055, 0.155), ...p(0.052, 0.2), ...p(0.078, 0.222))
      outline.bezierCurveTo(...p(0.086, 0.25), ...p(0.09, 0.27), ...p(0.083, 0.3))
      outline.bezierCurveTo(...p(0.074, 0.345), ...p(0.04, 0.355), ...p(0.014, 0.355))
    } else {
      outline.lineTo(...p(0.014, 0.355))
      outline.bezierCurveTo(...p(0.04, 0.355), ...p(0.074, 0.345), ...p(0.083, 0.3))
      outline.bezierCurveTo(...p(0.09, 0.27), ...p(0.086, 0.25), ...p(0.078, 0.222))
      outline.bezierCurveTo(...p(0.052, 0.2), ...p(0.055, 0.155), ...p(0.09, 0.142))
      outline.bezierCurveTo(...p(0.095, 0.128), ...p(0.104, 0.115), ...p(0.104, 0.085))
      outline.bezierCurveTo(...p(0.104, 0.03), ...p(0.07, -0.002), ...p(0, 0))
    }
  }
  const body = new T.ExtrudeGeometry(outline, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 4,
    curveSegments: 14,
  }).translate(0, 0, -0.032)
  // The belly is arched.
  const p = body.attributes.position
  for (let i = 0; i < p.count; i++)
    if (p.getZ(i) > -0.002) {
      const x = p.getX(i) / 0.1,
        y = (p.getY(i) - 0.17) / 0.19
      p.setZ(i, p.getZ(i) + 0.007 * Math.max(0, 1 - x * x) * Math.max(0, 1 - y * y))
    }
  body.computeVertexNormals()
  const scroll = new T.TorusGeometry(0.011, 0.0055, 8, 20).rotateY(half).translate(0, 0.583, -0.012)
  const wood = join([
    body,
    bar(v(0, 0.34, -0.006), v(0, 0.52, -0.002), 0.0125, 0.0095, 12),
    bar(v(0, 0.515, -0.003), v(0, 0.578, -0.011), 0.01, 0.007, 10),
    scroll,
    // The bridge.
    new T.BoxGeometry(0.04, 0.004, 0.03).translate(0, 0.165, 0.018),
  ])
  const black = join([
    // Fingerboard, tailpiece, chin rest and the f-holes.
    new T.BoxGeometry(0.026, 0.27, 0.005).rotateX(0.045).translate(0, 0.39, 0.017),
    new T.BoxGeometry(0.03, 0.105, 0.006).rotateX(-0.09).translate(0, 0.062, 0.015),
    ...(size > 1.5
      ? [bar(v(0, 0.002, -0.015), v(0, -0.14, -0.022), 0.0032, 0.0014)]
      : [new T.SphereGeometry(1, 14, 8).scale(0.04, 0.026, 0.008).translate(-0.042, 0.028, 0.014)]),
    ...sides.flatMap((s) => [
      new T.BoxGeometry(0.0035, 0.052, 0.002).rotateZ(-s * 0.16).translate(s * 0.043, 0.166, 0.0085),
      new T.SphereGeometry(0.0042, 8, 6).scale(1, 1, 0.3).translate(s * 0.047, 0.139, 0.0085),
      new T.SphereGeometry(0.0036, 8, 6).scale(1, 1, 0.3).translate(s * 0.038, 0.194, 0.0085),
      ...[0.535, 0.556].map((y) =>
        new T.CylinderGeometry(0.0032, 0.0042, 0.034, 8)
          .rotateZ(half)
          .translate(s * 0.014, y + 0.005 * s, -0.006),
      ),
    ]),
  ])
  const strings = join(
    [-1.5, -0.5, 0.5, 1.5].flatMap((i) => [
      bar(v(i * 0.0062, 0.105, 0.02), v(i * 0.0082, 0.165, 0.0335), 0.0006, 0.0006, 5),
      bar(v(i * 0.0082, 0.165, 0.0335), v(i * 0.0046, 0.52, 0.0085), 0.0006, 0.0006, 5),
    ]),
  )
  for (const [geometry, material] of [
    [wood, varnish],
    [black, ebony],
    [strings, gut],
  ] as const) {
    geometry.scale(size, size, size * deep)
    if (size * deep > 0) geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
  }
  return g
}
// The frog at the origin, the point at +x, the hair facing -y.
function bow(length: number) {
  const g = new T.Group()
  const curve = new T.CatmullRomCurve3([
    v(-0.04, 0.012, 0),
    v(0.1 * length, 0.009, 0),
    v(0.55 * length, 0.004, 0),
    v(0.94 * length, 0.013, 0),
    v(length, 0.01, 0),
  ])
  const wood = join([
    new T.TubeGeometry(curve, 24, 0.0042, 7),
    new T.BoxGeometry(0.012, 0.024, 0.007).translate(length, 0, 0),
  ])
  const black = new T.BoxGeometry(0.045, 0.02, 0.011).translate(0.01, -0.001, 0)
  const ribbon = new T.BoxGeometry(length - 0.02, 0.0014, 0.008).translate(length / 2, -0.011, 0)
  for (const [geometry, material] of [
    [wood, stickWood],
    [black, ebony],
    [ribbon, hair],
  ] as const) {
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = true
    g.add(mesh)
  }
  return g
}

function stand(k: Craft, x: number, z: number, yaw: number, page: T.Material, low = 0) {
  const a = new Craft()
  a.tube(dark, 0, (1.1 - low) / 2 + 0.06, 0, 0.011, 1.02 - low, 0.8, 12)
  a.tube(brass, 0, 0.7 - low, 0, 0.017, 0.05, 1, 12)
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * 2 * pi
    a.rod(dark, [0, 0.24, 0], [0.24 * Math.sin(t), 0.012, 0.24 * Math.cos(t)], 0.009, 8)
    a.ball(dark, 0.24 * Math.sin(t), 0.014, 0.24 * Math.cos(t), 0.014)
  }
  // The desk leans away from the reader, who stands at -z.
  const desk = new Craft()
  for (let i = 0; i < 5; i++) desk.box('0', 0, -0.13 + i * 0.065, 0.006, i % 4 ? 0.4 : 0.45, 0.014, 0.009)
  for (const s of sides) desk.box('0', s * 0.19, 0, 0.012, 0.014, 0.28, 0.009)
  desk.box('0', 0, 0, 0.013, 0.02, 0.28, 0.012)
  desk.box('0', 0, -0.148, -0.018, 0.45, 0.012, 0.045)
  desk.box(page, 0, -0.008, -0.004, 0.4, 0.262, 0.004, pi)
  a.merge(desk, 0, 1.14 - low, 0.02)
  a.shade(0, 0, 0.5)
  k.merge(a, x, 0, z, yaw)
}

const axis = v(0, 0, 0),
  across = v(0, 0, 0),
  front = v(0, 0, 0),
  contact = v(0, 0, 0),
  spot = v(0, 0, 0),
  frame = new T.Matrix4()
// Lays the instrument along `axis` with the strings towards `front`.
function lay(o: T.Object3D, at: T.Vector3) {
  across.crossVectors(axis, front).normalize()
  front.crossVectors(across, axis).normalize()
  o.quaternion.setFromRotationMatrix(frame.makeBasis(across, axis, front))
  o.position.copy(at)
}
// Points the bow along `way` with the hair on the strings.
function aim(o: T.Object3D, way: T.Vector3, at: T.Vector3) {
  axis.copy(way).normalize()
  spot.crossVectors(axis, front).normalize()
  o.quaternion.setFromRotationMatrix(frame.makeBasis(axis, front, spot.negate()))
  o.position.copy(at)
}
const smooth = (t: number) => t * t * (3 - 2 * t)

export function trio(
  k: Craft,
  f: Floor,
  root: T.Object3D,
  ticks: Tick[],
  chair: (k: Craft, x: number, z: number, yaw: number, pattern: number) => void,
  page: T.Material,
) {
  const people: [x: number, z: number, yaw: number][] = [
    [-10.5, -5.3, 0.62],
    [-10.4, -6.4, 0.86],
  ]
  const who = company(root, ticks, undefined, f, 'dinner')
  for (const [part, [x, z, yaw]] of people.entries()) {
    const stance: Stance = {
      left: {
        at: [0.27, 0.45, 0.44],
        inward: 0.35,
        pitch: 0.1,
        roll: 2.5,
        curl: 0.62,
        pole: [0.5, -1, 0],
        firm: true,
      },
      right: {
        at: [0, 0.5, 0.4],
        inward: 0.5,
        pitch: -0.2,
        roll: 0.15,
        curl: 0.55,
        pole: [1, -0.55, 0.1],
        firm: true,
      },
    }
    who(x, z, 'guest', yaw, 0, 0, stance)
    const g = root.children.at(-1)!
    g.userData.role = 'musician'
    stand(k, x + 0.8 * Math.sin(yaw), z + 0.8 * Math.cos(yaw), yaw, page)
    play(g, stance, part as 0 | 1)
  }
  cellist(k, root, ticks, chair, -9.42, -6.42, 0.42)
  stand(k, -9.42 + 1.0 * Math.sin(0.42), -6.42 + 1.0 * Math.cos(0.42), 0.42, page, 0.3)
  f.add(-9.9, -5.75, 1.9, 2.35)
  // Nobody squeezes past behind them.
  f.add(-10.1, -7.4, 2.9, 1.2)
  f.add(-8.64, -6.42, 0.72, 0.26)

  function play(g: T.Object3D, stance: Stance, part: 0 | 1) {
    // The trunk carries the violin, so that it follows every breath.
    const base = g.getObjectByName('base') ?? g.children[0].children[0]
    const fiddle = violin(1, 1),
      stick = bow(0.68)
    base.add(fiddle, stick)
    const chin = v(0.068, 0.543, 0.072),
      along = v(0.6, -0.07, 0.8).normalize()
    let string = 0
    ticks.push((t, dt) => {
      const s = band.stroke(part)
      axis.copy(along)
      front.set(-0.28, 1, 0.12)
      lay(fiddle, chin)
      // Lower notes lie on strings further round, and the whole arm follows.
      const wanted = band.resting ? 0 : Math.max(-1, Math.min(1, (s.midi - 74) / 9))
      string += (wanted - string) * (1 - Math.exp(-dt * 9))
      const reach = band.resting ? 0.2 : s.down ? smooth(s.done) : 1 - smooth(s.done)
      const share = Math.min(1, s.length / 1.6)
      const h = 0.09 + 0.3 * (0.5 + (reach - 0.5) * (0.35 + 0.65 * share))
      contact.copy(chin).addScaledVector(along, 0.215).addScaledVector(front, 0.034)
      // From the strings to the player's right, square to them.
      const way = spot
        .copy(across)
        .multiplyScalar(-1)
        .addScaledVector(front, -0.12 - 0.17 * string)
        .normalize()
        .clone()
      const frog = contact.clone().addScaledVector(way, h).addScaledVector(front, 0.011)
      aim(stick, way.clone().negate(), frog)
      const right = stance.right!.at
      right[0] = -(frog.x + way.x * 0.02)
      right[1] = frog.y + 0.035
      right[2] = frog.z - 0.012
      // The left hand moves up the neck for high notes and shakes a little.
      const high = 0.475 - 0.0065 * Math.max(0, s.midi - 67)
      const shake = s.length > 1 && !band.resting ? 0.0035 * Math.sin(t * 34) : 0
      const left = stance.left!.at
      left[0] = chin.x + along.x * (high + shake) + 0.012
      left[1] = chin.y + along.y * high - 0.028
      left[2] = chin.z + along.z * (high + shake)
    })
  }
}

function cellist(
  k: Craft,
  root: T.Object3D,
  ticks: Tick[],
  chair: (k: Craft, x: number, z: number, yaw: number, pattern: number) => void,
  x: number,
  z: number,
  yaw: number,
) {
  chair(k, x, z, yaw + pi, 1)
  const seat: Seat = k.seats.at(-1)!
  seat.taken = true
  const g = group(root, x, 0, z)
  g.rotation.y = yaw
  g.name = 'Cellist'
  const identity = evening.guest[2]
  const cloth = dress(g, cast[identity].coat, false, identity)
  const hip = 0.555
  sit(cloth, hip, 3)
  const { base, head, joints } = cloth
  // Knees apart, with the instrument between them.
  for (const { s, leg, knee, ankle } of joints) {
    leg.rotation.set(-1.42, s * 0.42, 0)
    knee.rotation.x = 1.36
    ankle.rotation.x = 0.06
  }
  const cello = violin(2.08, 1.55),
    stick = bow(0.68)
  g.add(cello, stick)
  const foot = v(-0.03, 0.27, 0.5),
    along = v(0.19, 1, -0.33).normalize(),
    hand = v(0, 0, 0)
  let string = 0
  ticks.push((t, dt) => {
    const s = band.stroke(2),
      breathe = Math.sin(t * 1.4)
    base.rotation.set(0.03 + 0.012 * breathe, 0.05 * Math.sin(t * 0.9), 0)
    head.rotation.set(0.16 + 0.05 * Math.sin(t * 0.8), 0.12 + 0.14 * Math.sin(t * 0.37), -0.06)
    axis.copy(along)
    front.set(0, 0.29, 1)
    lay(cello, foot)
    string += ((band.resting ? 0 : (s.midi - 48) / 6) - string) * (1 - Math.exp(-dt * 8))
    const reach = band.resting ? 0.25 : s.down ? smooth(s.done) : 1 - smooth(s.done)
    const h = 0.1 + 0.34 * reach
    contact.copy(foot).addScaledVector(along, 0.46).addScaledVector(front, 0.108)
    const way = spot
      .copy(across)
      .multiplyScalar(-1)
      .addScaledVector(along, -0.12 + 0.05 * string)
      .addScaledVector(front, -0.1 * string)
      .normalize()
      .clone()
    const frog = contact.clone().addScaledVector(way, h).addScaledVector(front, 0.011)
    aim(stick, way.clone().negate(), frog)
    for (const joint of joints) {
      if (joint.s < 0) {
        hand.copy(frog).addScaledVector(way, 0.02)
        hand.y += 0.035
        restHand(joint, base, hand, 0.55, -0.12, 0.2, [1, -0.5, 0.2])
      } else {
        const high = 0.98 - 0.015 * Math.max(0, s.midi - 43)
        hand.copy(foot).addScaledVector(along, high).addScaledVector(front, 0.05)
        hand.x += 0.03
        hand.y += s.length > 1 && !band.resting ? 0.004 * Math.sin(t * 31) : 0
        restHand(joint, base, hand, 1.05, 0.25, 0.6, [1, -0.6, 0.1])
      }
    }
  })
}
