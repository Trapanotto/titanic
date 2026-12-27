import { trainingBeat, type Mechanism } from './gymSound.ts'
import type { Sound } from './sound.ts'
import * as T from 'three'
import { Craft, brass, half, pi, sides, group, type Tick } from './craft.ts'
import type { Floor, Seat } from './walk.ts'
import { enamel } from './yard.ts'

export const nickel = new T.MeshStandardMaterial({ color: 0xc9c6b9, metalness: 0.89, roughness: 0.214 })
export const iron = new T.MeshStandardMaterial({ color: 0x212928, metalness: 0.54, roughness: 0.294 })
const hide = new T.MeshStandardMaterial({ color: 0x612b20, roughness: 0.381 })
const ebony = 0x231c18,
  oak = '0',
  mahogany = '1'
type Ride = {
  kind: Mechanism
  label: string
  seat: Seat
  velocity: number
  phase: number
  speed: number
  update: (phase: number, weight: number) => void
  eye: (phase: number, camera: T.Camera) => void
}
type Works = { a: Craft; root: T.Group; rides: Ride[] }
function install(x: number, z: number, yaw: number, works: Works) {
  const hub = group(works.root, x, 0, z)
  hub.rotation.y = yaw
  const a = new Craft()
  function finish(w: number, d: number, f: Floor) {
    works.a.merge(a, x, 0, z, yaw)
    const s = Math.abs(Math.sin(yaw)),
      c = Math.abs(Math.cos(yaw))
    f.add(x, z, w * c + d * s, w * s + d * c)
  }
  function ride(
    kind: Mechanism,
    label: string,
    offset: number,
    pitch: number,
    speed: number,
    update: Ride['update'],
    eye: Ride['eye'],
  ) {
    const seat = { x: x + Math.sin(yaw) * offset, z: z + Math.cos(yaw) * offset, yaw, pitch }
    const record = { kind, label, seat, velocity: 0, phase: 0, speed, update, eye }
    works.rides.push(record)
    works.a.seats.push(seat)
    return record
  }
  return { a, hub, ride, finish }
}
function pivot(hub: T.Group, x: number, y: number, z: number, compose: (b: Craft) => void) {
  const g = group(hub, x, y, z)
  const b = new Craft()
  compose(b)
  b.bake(g)
  return g
}
function spokeWheel(b: Craft, r: number, n: number) {
  b.tube(nickel, 0, 0, 0, 0.046, 0.137, 1, 24, 0, 0, half)
  b.ring(iron, 0, 0, 0, r, 0.028, 0, half)
  for (const s of sides) b.ring(nickel, s * 0.019, 0, 0, r, 0.008, 0, half)
  for (let j = 0; j < n; j++) {
    const t = (j * 2 * pi) / n
    b.rod(
      nickel,
      [j % 2 ? 0.042 : -0.042, 0.024 * Math.cos(t - 0.298), 0.024 * Math.sin(t - 0.298)],
      [0, r * Math.cos(t), r * Math.sin(t)],
      n > 12 ? 0.0034 : 0.009,
      6,
    )
  }
}
let face: T.MeshStandardMaterial | undefined
function dial() {
  if (face) return face
  const c = document.createElement('canvas')
  c.width = c.height = 640
  const d = c.getContext('2d')!
  d.fillStyle = '#fff1cd'
  d.fillRect(0, 0, 640, 640)
  d.translate(320, 320)
  d.fillStyle = '#25313a'
  d.textAlign = 'center'
  d.font = 'bold 29px Georgia'
  d.fillText('M I L E S', 0, -96)
  d.font = 'italic 24px Georgia'
  d.fillText('Rossel, Schwarz & Co.', 0, 105)
  d.font = '18px Georgia'
  d.fillText('WIESBADEN', 0, 129)
  d.font = 'bold 47px Georgia'
  for (let j = 0; j < 100; j++) {
    d.fillRect(j % 10 ? -2 : -4, -309, j % 10 ? 4 : 8, j % 10 ? 14 : 34)
    if (j % 10 === 0) d.fillText(String(j / 10), 0, -214)
    d.rotate(pi / 50)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (face = new T.MeshStandardMaterial({ map }))
}
const clock = new T.CircleGeometry(0.314, 64)
const spring = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    Array.from(
      { length: 70 },
      (_, j) => new T.Vector3(0.017 * Math.cos(j * 0.56), j * 0.00127, 0.017 * Math.sin(j * 0.56)),
    ),
  ),
  61,
  0.0037,
  5,
)
function bicycles(w: Works, f: Floor) {
  const display = new Craft()
  display.box(oak, 0, 0.658, 0, 0.112, 1.211, 0.108)
  display.box(mahogany, 0, 1.527, 0, 0.592, 0.642, 0.097)
  display.tube(iron, 0, 1.527, 0.054, 0.354, 0.104, 1, 56, 0, half)
  display.ring(brass, 0, 1.527, 0.11, 0.327, 0.022)
  display.put(clock, dial(), [0, 1.527, 0.112])
  display.ball(brass, 0, 1.527, 0.141, 0.024)
  display.box(oak, 0, 0.071, 0, 0.581, 0.118, 0.173)
  const x = 2.54,
    z = 4.722
  w.a.merge(display, x, 0, z, -half)
  f.add(x, z, 0.281, 0.68)
  for (const s of sides) {
    const { a, hub, ride, finish } = install(1.571, z + s * 0.56, -half, w)
    const ink = s < 0 ? 0xac2127 : 0x2349a2
    const pointer = pivot(hub, -s * 0.56, 1.527, -0.837 + s * 0.006, (b) => {
      b.box(ink, 0, 0.114, 0, 0.015, 0.321, 0.006)
      b.ball(ink, 0, -0.059, 0, 0.027, 0.034, 0.01)
    })
    a.shade(0, 0, 0.927, 2.019)
    a.box(mahogany, 0, 0.046, 0, 0.639, 0.093, 1.537)
    a.box(oak, 0, 0.099, 0, 0.58, 0.025, 1.478)
    for (const q of sides) {
      const u = q * 0.188
      a.box(iron, u, 0.119, 0.021, 0.072, 0.041, 1.361)
      for (const h of [-0.622, 0.634]) a.tube(nickel, u, 0.151, h, 0.019, 0.026, 1, 6)
      a.rod(iron, [u, 0.146, 0.548], [q * 0.072, 0.507, 0.299], 0.022)
      a.rod(iron, [u, 0.146, -0.417], [q * 0.072, 0.507, 0.299], 0.022)
      a.rod(iron, [u, 0.146, 0.628], [q * 0.062, 1.013, 0.278], 0.018)
      a.rod(iron, [q * 0.072, 0.507, 0.299], [q * 0.063, 1.021, 0.263], 0.019)
      a.rod(iron, [u, 0.146, -0.49], [q * 0.042, 0.986, -0.418], 0.021)
      a.put(spring, nickel, [q * 0.069, 0.992, 0.326])
      a.rod(nickel, [0, 1.17, -0.417], [q * 0.239, 1.166, -0.365], 0.014)
      a.rod(nickel, [q * 0.239, 1.166, -0.365], [q * 0.263, 1.073, -0.249], 0.014)
      a.rod(ebony, [q * 0.263, 1.073, -0.249], [q * 0.262, 1.073, -0.123], 0.023)
      a.ball(nickel, q * 0.262, 1.073, -0.12, 0.024)
    }
    a.rod(iron, [0, 0.417, 0.292], [0, 0.992, -0.418], 0.021)
    a.rod(iron, [0, 0.991, -0.418], [0, 0.99, 0.279], 0.021)
    for (const t of [-0.418, 0.256]) {
      a.tube(nickel, 0, 1.053, t, 0.023, t < 0 ? 0.238 : 0.102)
      a.tube(brass, 0, 1.001, t, 0.035, 0.029)
    }
    a.ball(hide, 0, 1.103, 0.301, 0.129, 0.041, 0.113)
    a.ball(hide, 0, 1.099, 0.203, 0.062, 0.033, 0.123)
    a.tube(iron, 0, 0.396, -0.065, 0.027, 0.313, 1, 16, 0, 0, half)
    a.ring(brass, 0.111, 0.396, -0.065, 0.114, 0.012, 0, half)
    a.ring(brass, 0.111, 0.504, 0.299, 0.061, 0.012, 0, half)
    for (const q of sides)
      a.rod(ebony, [0.111, 0.396 + q * 0.115, -0.065], [0.111, 0.504 + q * 0.062, 0.299], 0.007)
    a.tube(ink, 0, 0.146, -0.557, 0.063, 0.019)
    const wheel = pivot(hub, 0, 0.507, 0.299, (b) => spokeWheel(b, 0.327, 36))
    const crank = pivot(hub, 0, 0.396, -0.065, (b) => {
      for (const q of sides) {
        b.rod(nickel, [q * 0.147, 0, 0], [q * 0.147, 0.155 * q, 0], 0.017)
        b.rod(nickel, [q * 0.147, 0.155 * q, 0], [q * 0.262, 0.155 * q, 0], 0.012)
      }
      for (let i = 0; i < 6; i++)
        b.rod(
          brass,
          [0.111, 0, 0],
          [0.111, 0.111 * Math.cos((i * pi) / 3), 0.111 * Math.sin((i * pi) / 3)],
          0.009,
        )
    })
    const pedals = sides.map((q) =>
      pivot(crank, q * 0.21, q * 0.155, 0, (b) => {
        b.box(ebony, 0, 0, 0, 0.103, 0.029, 0.075)
        b.box(nickel, 0, 0.013, 0, 0.108, 0.005, 0.062)
      }),
    )
    const bike = ride(
      'chain',
      'Rad fahren',
      0.259,
      -0.381,
      6.32,
      (t) => {
        wheel.rotation.x = -1.89 * t
        crank.rotation.x = -t
        pointer.rotation.z = -t * 0.094
        for (const pedal of pedals) pedal.rotation.x = t
      },
      (t, c) => {
        c.position.y = 1.729 + 0.012 * Math.sin(2 * t)
        c.position.x += 0.139
      },
    )
    bike.seat.yaw += s * 0.312
    finish(0.647, 1.545, f)
  }
}

// Stationary rowing benches face one another, each with two separate
// pivoted levers. The rail travel and oar sweep follow the same phase.
function rowing(w: Works, f: Floor) {
  for (const q of sides) {
    const { hub, a, finish, ride } = install(-1.253, q * 0.926, q === 1 ? 0 : pi, w)
    a.shade(0, 0, 1.677, 2.327)
    for (const s of sides) {
      a.box(oak, s * 0.15, 0.224, 0.178, 0.071, 0.129, 1.335)
      a.box(nickel, s * 0.15, 0.295, 0.178, 0.055, 0.019, 1.325)
      for (const z of [-0.397, 0.709]) {
        a.tube(iron, s * 0.151, 0.124, z, 0.039, 0.244, 0.82, 12)
        a.tube(brass, s * 0.151, 0.024, z, 0.067, 0.047, 1.12)
      }
      const x = 0.777 * s
      a.tube(iron, x, 0.368, -0.148, 0.033, 0.684, 0.795)
      for (const [y, r, h] of [
        [0.057, 0.085, 0.116],
        [0.127, 0.071, 0.036],
        [0.633, 0.059, 0.107],
        [0.581, 0.061, 0.021],
      ]) {
        a.tube(iron, x, y, -0.148, r, h, 1.063)
        a.ring(brass, x, y + h / 2, -0.148, r, 0.006, half)
      }
      a.ball(nickel, x, 0.708, -0.148, 0.061)
      a.rod(iron, [x, 0.109, -0.148], [s * 0.47, 0.028, -0.39], 0.016)
      a.box(oak, s * 0.115, 0.251, -0.696, 0.19, 0.481, 0.064, 0, -0.418)
      a.box(ebony, s * 0.115, 0.292, -0.654, 0.194, 0.078, 0.071, 0, -0.418)
      a.box(brass, s * 0.115, 0.292, -0.614, 0.042, 0.059, 0.009, 0, -0.418)
    }
    a.box(mahogany, 0, 0.069, -0.421, 0.466, 0.104, 0.832)
    const slide = pivot(hub, 0, 0, 0.261, (b) => {
      b.box(oak, 0, 0.396, 0, 0.432, 0.079, 0.312)
      b.box(hide, 0, 0.438, 0, 0.421, 0.027, 0.298)
      for (const s of sides)
        for (const r of sides) b.tube(iron, s * 0.15, 0.338, r * 0.099, 0.036, 0.047, 1, 16, 0, 0, half)
    })
    const oars = sides.map((s) =>
      pivot(hub, s * 0.777, 0.708, -0.148, (b) => {
        b.rod(mahogany, [s * 0.119, 0, 0], [-s * 0.611, 0, 0], 0.026, 16)
        b.rod(nickel, [s * 0.119, 0, 0], [s * 0.041, 0, 0], 0.034, 16)
        b.rod(hide, [-s * 0.6, 0, 0], [-s * 0.733, 0, 0], 0.031, 16)
        b.ball(brass, -s * 0.733, 0, 0, 0.031)
      }),
    )
    ride(
      'slide',
      'Rudern',
      0.251,
      -0.524,
      2.197,
      (t) => {
        slide.position.z = 0.228 + 0.194 * Math.sin(t)
        for (const [j, oar] of oars.entries()) {
          const s = sides[j]
          oar.rotation.set(
            0,
            s * (0.447 * Math.sin(t + 0.222) + 0.073),
            -s * (0.077 + 0.121 * Math.cos(t)),
            'YXZ',
          )
        }
      },
      (t, c) => {
        c.position.y = 1.113 + 0.022 * Math.sin(t)
        c.position.z += q * 0.242 * Math.sin(t)
      },
    )
    finish(1.838, 1.798, f)
  }
}
const cushion = (() => {
  const g = new T.SphereGeometry(1, 42, 22)
  const v = g.attributes.position
  const power = (x: number) => Math.sign(x) * Math.abs(x) ** 0.49
  for (let i = 0; i < v.count; i++) {
    const x = power(v.getX(i)),
      z = power(v.getZ(i)),
      y = power(v.getY(i))
    v.setXYZ(i, x, y - 0.71 * x * x + 0.313 * z * z, z)
  }
  g.computeVertexNormals()
  return g
})()
const rein = new T.TubeGeometry(
  new T.CatmullRomCurve3([
    new T.Vector3(-0.119, 0.072, -0.346),
    new T.Vector3(-0.141, 0.209, -0.358),
    new T.Vector3(0, 0.255, -0.374),
    new T.Vector3(0.141, 0.209, -0.358),
    new T.Vector3(0.119, 0.072, -0.346),
  ]),
  26,
  0.014,
  9,
)
function rider(w: Works, f: Floor, x: number, z: number, yaw: number, camel = false) {
  const { a, hub, finish, ride } = install(x, z, yaw, w)
  a.box(mahogany, 0, 0.047, 0, 0.849, 0.093, 1.463)
  a.box(oak, 0, 0.109, 0, 0.792, 0.061, 1.392)
  a.shade(0, 0, 1.384, 2.042)
  if (camel) {
    a.box(oak, 0, 0.399, 0, 0.603, 0.562, 1.078)
    for (const q of sides) {
      a.box(mahogany, 0, 0.386, q * 0.529, 0.519, 0.418, 0.041)
      a.box(oak, 0, 0.369, q * 0.554, 0.439, 0.351, 0.016)
      a.box(mahogany, q * 0.307, 0.401, 0, 0.029, 0.429, 0.977)
      for (const j of [-1, 0, 1]) a.box(oak, q * 0.324, 0.401, 0.31 * j, 0.017, 0.336, 0.258)
    }
    a.box(mahogany, 0, 0.674, 0, 0.663, 0.071, 1.139)
    a.tube(brass, 0, 0.734, 0, 0.181, 0.068)
    a.rod(nickel, [0, 0.62, -0.583], [0, 1.211, -0.619], 0.016)
    a.ball(ebony, 0, 1.212, -0.619, 0.041)
    a.box(enamel('WIESBADEN'), 0, 0.409, 0.566, 0.282, 0.079, 0.009)
  } else {
    for (const s of sides) {
      const u = s * 0.28
      for (const q of sides) {
        a.rod(iron, [u, 0.134, q * 0.527], [u, 0.822, 0], 0.031)
        a.box(iron, u, 0.142, q * 0.527, 0.078, 0.034, 0.211)
        a.tube(brass, u, 0.166, q * 0.527, 0.017, 0.019, 1, 6)
      }
      for (let j = 0; j < 12; j++) {
        const h = 0.151 + j * 0.049,
          d = 0.51 - (h - 0.16) * 0.707
        a.rod(iron, [u, h, -d], [u, h, d], 0.004, 5)
      }
      a.ring(iron, s * 0.244, 0.483, 0, 0.276, 0.026, 0, half)
      a.rod(iron, [-0.299, 0.479, 0], [0.299, 0.479, 0], 0.061)
    }
    a.box(iron, 0, 0.144, 0, 0.526, 0.024, 1.083)
    a.tube(iron, 0, 0.309, 0.338, 0.144, 0.402, 1, 22, 0, 0, half)
    for (const s of sides) a.ring(brass, s * 0.204, 0.309, 0.338, 0.118, 0.018, 0, half)
    a.rod(iron, [-0.319, 0.814, 0], [0.319, 0.814, 0], 0.053)
  }
  const rotor = pivot(hub, 0, 0.483, 0, (b) => {
    spokeWheel(b, 0.244, 12)
    for (const s of sides) b.rod(brass, [0, 0.173, 0], [s * 0.207, 0.173, 0], 0.028)
  })
  if (camel) rotor.visible = false
  const saddle = pivot(hub, 0, 1.072, 0, (b) => {
    b.tube(nickel, 0, -0.302, 0, 0.071, 0.432)
    b.tube(iron, 0, -0.129, 0, 0.138, 0.103, 1.4)
    b.put(cushion, camel ? 0x783f28 : hide, [0, 0, 0], [0.297, 0.149, 0.453])
    b.put(cushion, ebony, [0, -0.119, 0], [0.3, 0.052, 0.451])
    b.put(rein, ebony, [0, 0, 0])
    for (const s of sides) {
      b.rod(ebony, [s * 0.2, 0.038, -0.324], [s * 0.201, 0.036, 0.371], 0.012, 9)
      b.rod(mahogany, [s * 0.294, -0.069, -0.126], [s * 0.346, -0.551, -0.093], 0.024)
      b.ring(nickel, s * 0.347, -0.604, -0.094, 0.081, 0.013, 0, half)
      b.box(nickel, s * 0.347, -0.669, -0.094, 0.045, 0.013, 0.138)
      for (let j = -7; j <= 7; j++) b.ball(brass, s * 0.295, -0.096, j * 0.052, 0.009)
    }
  })
  ride(
    camel ? 'cam' : 'saddle',
    camel ? 'Kamel ausprobieren' : 'Pferd ausprobieren',
    0,
    -0.782,
    camel ? 2.846 : 4.476,
    (t, weight) => {
      rotor.rotation.x = t
      saddle.position.y = 1.073 + weight * (camel ? 0.043 : 0.082) * Math.sin(t)
      saddle.rotation.x = 0.037 * weight * Math.cos(t)
      saddle.rotation.y = camel ? 0.193 * weight * Math.sin(t) : 0
      saddle.rotation.z = camel ? 0.089 * weight * Math.cos(t) : 0
    },
    (t, c) => {
      c.position.y = saddle.position.y + 0.816
      if (camel) c.position.x += 0.043 * Math.cos(t)
    },
  )
  finish(0.854, 1.467, f)
}
export function machines(k: Craft, f: Floor, root: T.Group, ticks: Tick[]) {
  const w: Works = { a: k, root, rides: [] }
  bicycles(w, f)
  rowing(w, f)
  rider(w, f, -1.737, 4.539, 0, true)
  rider(w, f, 1.7, -5.679, pi)
  rider(w, f, 1.7, -3.982, 0)
  let selected: Ride | undefined, sound: Sound | undefined
  const atSeat = (p: Seat) => w.rides.find((r) => Math.hypot(r.seat.x - p.x, r.seat.z - p.z) < 0.02)
  root.userData.gymMachine = (s: Seat) => w.rides.find((r) => r.seat === s)
  root.userData.gymKind = (p: Seat) => atSeat(p)?.kind
  root.userData.gymRide = (p: Seat | undefined, camera: T.Camera, audio?: Sound) => {
    sound = p ? audio : undefined
    selected = p ? atSeat(p) : undefined
    if (selected) selected.eye(selected.phase, camera)
  }
  ticks.push((_t, dt) => {
    for (const r of w.rides) {
      r.velocity += ((selected === r ? 1 : 0) - r.velocity) * (1 - Math.exp(-5 * dt))
      if (r.velocity < 0.001 && selected !== r) continue
      const before = r.phase
      r.phase += Math.min(dt, 0.091) * r.speed * r.velocity
      r.update(r.phase, r.velocity)
      if (sound && r === selected) trainingBeat(sound, r.kind, before, r.phase, r.velocity)
    }
  })
}
