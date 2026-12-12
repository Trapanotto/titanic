import * as T from 'three'
import { Craft, pi, half, sides, brass, type Tick } from './craft.ts'
import { axis, fixedY, iron, cold, bronze, green, cast, six, graphite, copper, stud } from './engineMetals.ts'

export const inch = 0.0254
export const connectingRod = 168.75 * inch
export const throwRadius = 37.5 * inch
export const journal = 13.5 * inch
export const rpm = 75
const rate = (rpm * 2 * pi) / 60
export const pitch = 3.903
// Stations run from the forward watertight bulkhead towards the turbine.
// The angles denote arrival at top dead centre measured from H.P. top.
export const stations = [
  { id: 'FWD L.P.', bore: 97, dead: 206, rod: 11.75 },
  { id: 'H.P.', bore: 54, dead: 0, rod: 14 },
  { id: 'I.P.', bore: 84, dead: 106, rod: 14 },
  { id: 'AFT L.P.', bore: 97, dead: 260, rod: 11.75 },
].map((v, i) => ({
  ...v,
  z: (1.5 - i) * pitch,
  cover: (v.bore * inch) / 2 + 0.344,
  pinWidth: (v.bore === 97 ? 24.5 : 35) * inch,
}))
type Station = (typeof stations)[number]
export function position(t: number, s: number, station: Station) {
  const phase = (t * rate - (station.dead * pi) / 180) * s
  const pinX = -throwRadius * Math.sin(phase)
  const pinY = fixedY + throwRadius * Math.cos(phase)
  const inclination = Math.asin(pinX / connectingRod)
  const crossY = pinY + Math.sqrt(connectingRod * connectingRod - pinX * pinX)
  return { phase, pinX, pinY, crossY, inclination }
}

// Repeated rods, wheels, crossheads and eccentrics share draw calls by
// geometry and material. Only the parent transform of each assembly changes.
class Parts {
  objects: { part: Craft; pose: T.Matrix4 }[] = []
  drivers: ((t: number) => void)[] = []
  add(build: (part: Craft) => void) {
    const part = new Craft(),
      pose = new T.Matrix4()
    build(part)
    this.objects.push({ part, pose })
    return pose
  }
  bake(root: T.Group, ticks: Tick[]) {
    const batches = new Map<
      string,
      { geometry: T.BufferGeometry; material: T.Material; instances: { pose: T.Matrix4; local: T.Matrix4 }[] }
    >()
    for (const { part, pose } of this.objects)
      for (const [key, bin] of part.bins) {
        if (!batches.has(key)) batches.set(key, { ...bin, instances: [] })
        for (const local of bin.transforms) batches.get(key)!.instances.push({ pose, local })
      }
    const meshes = Array.from(batches.values(), ({ geometry, material, instances }) => {
      const mesh = new T.InstancedMesh(geometry, material, instances.length)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.userData.engineMoving = true
      root.add(mesh)
      return { mesh, instances }
    })
    const temp = new T.Matrix4()
    const animate = (t: number) => {
      for (const driver of this.drivers) driver(t)
      for (const { mesh, instances } of meshes) {
        for (let i = 0; i < instances.length; i++) {
          const { pose, local } = instances[i]
          mesh.setMatrixAt(i, temp.multiplyMatrices(pose, local))
        }
        mesh.instanceMatrix.needsUpdate = true
      }
    }
    animate(0)
    ticks.push(animate)
  }
}
const armWidth = 0.286
function crank(w: Parts, x: number, s: number, station: Station) {
  const { pinWidth: d, z } = station
  const lower = w.add((a) => {
    a.tube(cold, 0, throwRadius, 0, journal, d + 0.099, 1, 32, 0, half)
    for (const q of sides) {
      const u = (q * (d + armWidth)) / 2
      a.box(iron, 0, 0.471, u, 0.881, 0.955, armWidth)
      for (const y of [0, throwRadius]) {
        a.tube(iron, 0, y, u, 0.443, armWidth, 1, 32, 0, half)
        a.tube(cast, 0, y, u + q * 0.127, 0.384, 0.053, 1, 28, 0, half)
        for (const j of sides) six(a, j * 0.321, y, u + q * 0.161, 0.039, 'z')
      }
      a.box(cold, 0, 0.482, u + q * 0.145, 0.593, 0.117, 0.012)
    }
  })
  const link = w.add((a) => {
    a.tube(cold, 0, connectingRod / 2, 0, 0.184, connectingRod - 0.181, 0.769, 24)
    for (const [h, r] of [
      [0.463, 0.233],
      [0.548, 0.204],
      [connectingRod - 0.35, 0.19],
    ])
      a.tube(iron, 0, h, 0, r, 0.074, 0.969)
    a.tube(bronze, 0, 0, 0, journal + 0.061, d - 0.078, 1, 32, 0, half)
    a.tube(green, 0, 0, 0, journal + 0.147, d - 0.131, 1, 32, 0, half)
    for (const q of sides) {
      a.ring(cold, 0, 0, (q * (d - 0.106)) / 2, journal + 0.061, 0.019)
      a.box(cast, 0, q * 0.121, 0, 1.208, 0.182, d - 0.146)
      for (const r of sides) {
        a.tube(cold, q * 0.51, 0, (r * (d - 0.331)) / 2, 0.049, 0.63, 1, 12)
        a.tube(brass, q * 0.51, 0.239, (r * (d - 0.331)) / 2, 0.082, 0.098, 1, 6)
        a.tube(iron, q * 0.51, -0.231, (r * (d - 0.331)) / 2, 0.083, 0.063, 1, 6)
      }
    }
    a.tube(iron, 0, connectingRod, 0, 0.328, d - 0.129, 1, 28, 0, half)
    a.tube(bronze, 0, connectingRod, 0, 0.21, d - 0.083, 1, 28, 0, half)
    for (const q of sides) a.rod(copper, [q * 0.159, 0.529, 0], [q * 0.134, connectingRod - 0.294, 0], 0.014)
  })
  const slider = w.add((a) => {
    a.tube(cold, 0, 1.908, 0, station.rod * inch * 0.5, 3.32, 1, 28)
    a.tube(iron, 0, 0.299, 0, 0.31, 0.17, 0.761, 22)
    a.tube(brass, 0, 0.389, 0, 0.228, 0.049)
    a.tube(cold, 0, 0, 0, 0.195, 1.031, 1, 24, 0, half)
    for (const q of sides) {
      a.box(green, 0, 0.027, q * 0.48, 1.088, 0.539, 0.183)
      a.tube(bronze, 0, 0, q * 0.579, 0.222, 0.057, 1, 24, 0, half)
      a.tube(cold, 0, 0, q * 0.608, 0.133, 0.038, 1, 22, 0, half)
      for (const r of sides) {
        a.box(bronze, r * 0.564, 0, q * 0.451, 0.076, 0.69, 0.197)
        six(a, r * 0.394, 0.019, q * 0.593, 0.064, 'z')
        a.box(cast, r * 0.406, 0.318, q * 0.47, 0.139, 0.072, 0.192)
      }
    }
  })
  w.drivers.push((t) => {
    const v = position(t, s, station)
    lower.makeRotationZ(v.phase).setPosition(x, fixedY, z)
    link.makeRotationZ(v.inclination).setPosition(x + v.pinX, v.pinY, z)
    slider.makeTranslation(x, v.crossY, z)
  })
}

// Solve the expansion link as two fixed-length rods. Both rotating
// eccentrics have their own bearing and the same rocking link between them.
function eccentrics(w: Parts, x: number, s: number, station: Station) {
  const u = -s * 1.904,
    h = 3.812,
    r = 0.472,
    depth = station.z + 1.086
  const shaft = w.add((a) => {
    a.box(iron, 0, 0, 0, 2 * r, 0.144, 0.354)
    for (const q of sides) {
      a.box(bronze, 0, q * 0.051, 0.183, 0.731, 0.022, 0.013)
      a.tube(iron, q * r, 0, 0, 0.114, 0.38, 1, 17, 0, half)
      a.tube(brass, q * r, 0, 0, 0.071, 0.421, 1, 18, 0, half)
    }
  })
  const actuator = w.add((a) => {
    a.tube(cold, 0, 1.176, 0, 0.064, 2.411, 1, 14)
    a.box(bronze, 0, 0, 0, 0.216, 0.236, 0.405)
    a.tube(iron, 0, 0.194, 0, 0.103, 0.081)
    a.tube(brass, 0, 0, 0, 0.058, 0.446, 1, 12, 0, half)
  })
  const links = sides.map((q) => {
    const rod = Math.hypot(u + q * r, h)
    const eccentric = w.add((a) => {
      a.tube(bronze, 0, 0, 0, 0.494, 0.168, 1, 30, 0, half)
      a.ring(cold, 0, 0, 0.072, 0.436, 0.021)
    })
    const strap = w.add((a) => {
      a.ring(iron, 0, 0, 0, 0.508, 0.059)
      a.box(iron, 0, -0.012, 0, 1.238, 0.127, 0.124)
      for (const d of sides) six(a, d * 0.557, -0.013, 0.081, 0.044, 'z')
      a.tube(cold, 0, (rod + 0.47) * 0.5, 0, 0.043, rod - 0.465, 1, 11)
      a.tube(iron, 0, 0.577, 0, 0.097, 0.179, 0.712, 10)
      a.tube(iron, 0, rod - 0.12, 0, 0.087, 0.204, 0.904, 12)
    })
    return { q, rod, eccentric, strap, px: 0, py: 0, y: 0 }
  })
  w.drivers.push((t) => {
    const phase = (t * rate - (station.dead * pi) / 180) * s
    for (const p of links) {
      const angle = phase + p.q * 1.751
      p.px = -0.124 * Math.sin(angle)
      p.py = fixedY + 0.124 * Math.cos(angle)
      p.eccentric.makeRotationZ(angle).setPosition(x + p.px, p.py, depth + p.q * 0.103)
    }
    let angle = 0
    for (let iteration = 0; iteration < 6; iteration++) {
      const arm = r * Math.cos(angle)
      for (const p of links) {
        const dx = u + p.q * arm - p.px
        p.y = p.py + Math.sqrt(p.rod ** 2 - dx ** 2)
      }
      angle = Math.asin((links[1].y - links[0].y) / (2 * r))
    }
    const y = (links[0].y + links[1].y) * 0.5
    for (const p of links)
      p.strap
        .makeRotationZ(Math.atan2(p.px - u - p.q * r * Math.cos(angle), p.y - p.py))
        .setPosition(x + p.px, p.py, depth + p.q * 0.103)
    shaft.makeRotationZ(angle).setPosition(x + u, y, depth)
    actuator.makeTranslation(x + u, y, depth)
  })
}
function shafting(w: Parts, x: number, s: number, L: number) {
  const rotating = w.add((a) => {
    let start = -L
    for (const v of [...stations].reverse()) {
      const gap = v.pinWidth * 0.5 + armWidth
      const end = v.z - gap
      a.tube(cold, 0, 0, (start + end) / 2, journal, end - start, 1, 36, 0, half)
      start = v.z + gap
    }
    a.tube(cold, 0, 0, (start + 8.239) / 2, journal, 8.239 - start, 1, 36, 0, half)
    for (const z of [-8.136, -0.084, 7.146]) {
      a.tube(iron, 0, 0, z, 0.55, 0.224, 1, 40, 0, half)
      for (let j = 0; j < 12; j++) {
        const t = (j * pi) / 6
        a.tube(bronze, 0.45 * Math.sin(t), 0.45 * Math.cos(t), z, 0.052, 0.311, 1, 6, 0, half)
      }
    }
    // A barring gear, visible from the forward cross passage.
    const z = 8.137
    for (let i = 0; i < 88; i++) {
      const t = (i * pi) / 44
      a.box(cast, 1.398 * Math.sin(t), 1.398 * Math.cos(t), z, 0.052, 0.102, 0.154, 0, 0, -t)
    }
    a.ring(iron, 0, 0, z, 1.324, 0.093)
    a.ring(cold, 0, 0, z + 0.063, 1.325, 0.036)
    for (let j = 0; j < 12; j++) {
      const t = (j * pi) / 6
      a.rod(green, [0, 0, z], [1.34 * Math.sin(t), 1.34 * Math.cos(t), z], 0.071, 10)
      stud(a, 1.32 * Math.sin(t), 1.32 * Math.cos(t), z + 0.091, 0.043, bronze)
    }
    a.tube(green, 0, 0, z, 0.49, 0.249, 1, 36, 0, half)
    a.tube(bronze, 0, 0, z + 0.142, 0.318, 0.067, 1, 32, 0, half)
    a.tube(graphite, 0, 0, z + 0.176, 0.117, 0.013, 1, 24, 0, half)
  })
  w.drivers.push((t) => {
    rotating.makeRotationZ(t * rate * s).setPosition(x, fixedY, 0)
  })
}
export function drive(root: T.Group, ticks: Tick[], L: number) {
  const w = new Parts()
  for (const s of sides) {
    const x = s * axis
    shafting(w, x, s, L)
    for (const station of stations) {
      crank(w, x, s, station)
      eccentrics(w, x, s, station)
    }
  }
  w.bake(root, ticks)
}
