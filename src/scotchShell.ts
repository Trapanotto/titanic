import * as T from 'three'
import { Craft, half, pi, sides, type Tick } from './craft.ts'
import {
  band,
  blackened,
  boss,
  brassAlloy,
  circle,
  collars,
  copper,
  deep,
  fasteners,
  ferric,
  head,
  hex,
  hoop,
  iron,
  mill,
  oxide,
  rectangle,
  rivet,
  rubbed,
  solid,
  valve,
} from './scotchFinish.ts'
import { boilerLength } from './stokeholds.ts'
import { furnace } from './scotchDoors.ts'

export const boilerDiameter = 4.8006,
  axisY = 2.586
export { boilerLength } from './stokeholds.ts'
export const firePitch = 1.249
export const apertureY = (i: number) => (i ? 1.748 : 1.28)
const R = boilerDiameter / 2
const wrapper = new T.CylinderGeometry(R, R, 1, 112, 1, true)
const bandage = new T.CylinderGeometry(R + 0.013, R + 0.013, 1, 112, 1, true)
const bead = hoop(R - 0.023, 0.031, 108)
const join = hoop(R + 0.004, 0.013, 108)
const end = circle(R - 0.007)
for (let i = -1; i <= 1; i++) {
  const hole = new T.Path()
  hole.absarc(i * firePitch, apertureY(i) - 0.171 - axisY, 0.55, 0, 2 * pi)
  end.holes.push(hole)
}
const plate = solid(end, 0.046, 0, 46)
const pedestal = new T.Shape()
pedestal.moveTo(-1.817, 0.098)
pedestal.lineTo(-1.817, 1.111)
for (let j = -28; j <= 28; j++) {
  const x = (j * 1.817) / 28
  pedestal.lineTo(x, axisY - Math.sqrt(R * R - x * x) + 0.074)
}
pedestal.lineTo(1.817, 0.098)
pedestal.closePath()
const bed = solid(pedestal, 0.268, 0.012, 4)
const clearance = solid(rectangle(0.391, 0.227, 0.089), 0.043, 0.009, 5)
function cradle(k: Craft, z: number) {
  k.put(bed, mill(2), [0, 0, z - 0.134])
  k.box(ferric, 0, 0.06, z, 3.857, 0.112, 0.551)
  k.shade(0, z, 4.81, 1.281)
  for (const s of sides) {
    const x = 1.737 * s
    k.box(band, x, 0.577, z, 0.113, 0.953, 0.395)
    k.rod(iron, [x, 1.013, z], [s * 1.013, 0.416, z], 0.052)
    for (let i = 1; i <= 6; i++)
      for (const d of sides)
        k.put(hex, rubbed, [s * (0.116 + i * 0.281), 0.127, z + d * 0.215], [0.042, 0.06, 0.042])
    for (let i = 1; i <= 5; i++)
      for (const d of sides) rivet(k, s * 1.734, 0.132 + i * 0.151, z + d * 0.199, 0.024)
  }
}
function steam(k: Craft) {
  k.tube(blackened, 0, 4.976, 0, 0.34, 0.112, 1, 24)
  k.tube(ferric, 0, 5.255, 0, 0.169, 0.589, 1, 23)
  collars(k, 0, 5.083, 0, 0.249)
  collars(k, 0, 5.49, 0, 0.232)
  k.ball(iron, 0, 5.256, 0, 0.247, 0.166, 0.231)
  k.rod(blackened, [0.121, 5.24, 0], [0.407, 5.24, 0], 0.074)
  k.rod(rubbed, [0.4, 5.24, 0], [0.659, 5.24, 0], 0.029)
  const a = new Craft()
  valve(a, 0, 0, 0, 0.182, oxide)
  k.merge(a, 0.668, 5.24, 0, half)
  for (const s of sides) {
    k.tube(oxide, -0.907, 4.776, s * 0.362, 0.139, 0.246, 1, 16)
    k.tube(copper, -0.907, 5.031, s * 0.362, 0.058, 0.392, 1, 17)
    collars(k, -0.907, 4.907, s * 0.362, 0.111)
    k.tube(blackened, -0.907, 5.196, s * 0.362, 0.099, 0.083, 1, 16)
    k.tube(rubbed, -0.907, 5.245, s * 0.362, 0.068, 0.017, 1, 16)
    k.rod(iron, [-0.907, 5.176, s * 0.362], [-0.232, 5.176, s * 0.36], 0.028)
  }
  k.rod(iron, [-0.233, 5.176, 0.36], [-0.233, 5.176, -0.36], 0.036)
}
function shell(k: Craft, L: number) {
  k.put(wrapper, mill(), [0, axisY, 0], [1, 2 * L, 1], [half, 0, 0])
  k.shade(0, 0, 5.39, L * 2 + 0.971)
  k.shade(0, 0, 4.69, L * 2 + 0.792)
  for (const s of sides) {
    cradle(k, s * (L - 0.653))
    k.put(bead, iron, [0, axisY, s * (L - 0.017)])
    k.put(bandage, ferric, [0, axisY, s * (L - 0.111)], [1, 0.199, 1], [half, 0, 0])
    k.put(join, rubbed, [0, axisY, s * (L - 0.205)])
    for (let j = 0; j < 93; j++) {
      const a = (2 * pi * j) / 93
      const x = (R + 0.01) * Math.cos(a),
        y = axisY + (R + 0.01) * Math.sin(a)
      for (const d of sides) k.put(head, iron, [x, y, s * (L - 0.109) + 0.045 * d], [0.026, 0.026, 0.026])
    }
    const seam = s * (L * 0.411)
    k.put(bandage, band, [0, axisY, seam], [1, 0.138, 1], [half, 0, 0])
    for (const d of sides) k.put(join, iron, [0, axisY, seam + d * 0.061])
    for (let j = 0; j < 71; j++) {
      const a = (2 * pi * j) / 71
      k.put(
        head,
        ferric,
        [(R + 0.016) * Math.cos(a), axisY + (R + 0.016) * Math.sin(a), seam],
        [0.028, 0.028, 0.025],
      )
    }
    // Staggered cover straps and rivet lines along the shell.
    const angle = 0.347 * s
    for (let j = -2; j <= 2; j++) {
      const a = angle + j * 0.046,
        dx = Math.cos(a) * s,
        dy = Math.sin(a)
      k.box(
        j % 2 === 0 ? ferric : band,
        dx * (R + 0.008),
        axisY + dy * (R + 0.008),
        0,
        0.023,
        0.112,
        2 * L - 0.424,
        0,
        0,
        a * s,
      )
      const n = Math.floor((2 * L) / 0.132)
      for (let t = 0; t < n; t++) {
        const z = (2 * L - 0.481) * ((t + 0.5 + (j % 2) * 0.2) / n - 0.5)
        k.put(head, iron, [dx * (R + 0.021), axisY + dy * (R + 0.021), z], [0.023, 0.027, 0.027])
      }
    }
  }
  steam(k)
}

const smoke = solid(rectangle(3.881, 1.189, 0.106), 0.361, 0.014, 6)
const panel = solid(rectangle(1.093, 0.898, 0.044), 0.047, 0.019, 5)
const throat = new T.Shape()
throat.moveTo(-1.921, 3.264)
throat.lineTo(-0.657, 4.719)
throat.lineTo(0.657, 4.719)
throat.lineTo(1.921, 3.264)
throat.closePath()
const taper = solid(throat, 0.488, 0.016, 4)
function uptake(k: Craft) {
  k.put(smoke, mill(2), [0, 2.778, 0.021])
  k.put(taper, mill(1), [0, 0, -0.126])
  k.box(mill(1), 0, 5.163, 0, 1.24, 0.974, 0.8)
  k.box(blackened, 0, 4.724, 0, 1.386, 0.075, 0.916)
  k.box(iron, 0, 5.599, 0, 1.371, 0.088, 0.916)
  for (const s of sides) {
    k.rod(blackened, [1.896 * s, 3.351, 0.377], [0.627 * s, 4.741, 0.377], 0.041)
    k.rod(iron, [1.851 * s, 3.371, 0.388], [0.589 * s, 4.711, 0.388], 0.013)
    for (let j = 0; j < 10; j++) rivet(k, s * (1.824 - 0.12 * j), 3.427 + j * 0.131, 0.414, 0.019)
    for (let j = -4; j <= 4; j++) rivet(k, j * 0.144, s < 0 ? 4.719 : 5.591, 0.456, 0.019)
    k.box(ferric, 0, 2.782 + s * 0.566, 0.405, 3.794, 0.071, 0.044)
    for (let j = -12; j <= 12; j++) rivet(k, j * 0.151, 2.782 + s * 0.566, 0.432, 0.016)
    k.box(ferric, s * 0.58, 2.782, 0.395, 0.059, 1.065, 0.031)
  }
  for (const j of [-1, 0, 1]) {
    const x = 1.159 * j
    k.put(panel, mill(1), [x, 2.773, 0.385])
    for (const s of sides) {
      k.box(blackened, x + s * 0.498, 2.773, 0.432, 0.053, 0.898, 0.052)
      k.box(iron, x, 2.773 + s * 0.404, 0.432, 1.024, 0.047, 0.044)
      k.box(ferric, x, 2.773 + s * 0.31, 0.449, 1.021, 0.067, 0.051)
      for (const d of sides) boss(k, x + 0.446 * d, 2.773 + s * 0.311, 0.482, 0.026)
      k.tube(iron, x - 0.531, 2.773 + s * 0.304, 0.464, 0.027, 0.178, 1, 9)
      k.tube(blackened, x - 0.531, 2.773 + s * 0.304, 0.464, 0.043, 0.091, 1, 10)
      k.rod(rubbed, [x + 0.242, 2.773 + 0.095 * s, 0.445], [x + 0.242, 2.773 + 0.095 * s, 0.551], 0.015)
      k.rod(blackened, [x + 0.242, 2.773 + 0.095 * s, 0.429], [x + 0.242, 2.773 + 0.095 * s, 0.467], 0.026)
    }
    k.rod(rubbed, [x + 0.242, 2.678, 0.551], [x + 0.242, 2.868, 0.551], 0.018)
    k.box(deep, x - 0.041, 2.771, 0.446, 0.036, 0.773, 0.021)
    k.box(iron, x - 0.033, 2.799, 0.471, 0.338, 0.061, 0.059)
    boss(k, x - 0.042, 2.797, 0.506, 0.039)
  }
  k.put(clearance, ferric, [0, 3.781, 0.389])
  k.ring(rubbed, 0, 3.784, 0.451, 0.072, 0.012)
  k.tube(blackened, 0, 3.784, 0.456, 0.061, 0.025, 1, 24, 0, half)
  k.rod(iron, [-0.163, 3.784, 0.474], [0.163, 3.784, 0.474], 0.017)
  for (const s of sides) boss(k, s * 0.139, 3.784, 0.487, 0.025)
}
const dialPlate = new T.CircleGeometry(0.148, 48)
let manometer: T.MeshStandardMaterial
function dial() {
  if (manometer) return manometer
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#e3dcc1'
  g.fillRect(0, 0, 512, 512)
  g.translate(256, 256)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineWidth = 4
  g.strokeStyle = '#392f20'
  g.fillStyle = '#261e14'
  g.beginPath()
  g.arc(0, 0, 235, 0, pi * 2)
  g.stroke()
  g.font = 'bold 26px Georgia'
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60 - 0.5) * pi * 1.47,
      s = Math.sin(a),
      d = -Math.cos(a),
      r = i % 5 === 0 ? 191 : 207
    g.lineWidth = i % 5 === 0 ? 5 : 2
    g.beginPath()
    g.moveTo(s * r, d * r)
    g.lineTo(s * 225, d * 225)
    g.stroke()
    if (i % 5 === 0) g.fillText(String(5 * i), s * 163, d * 163)
  }
  g.fillStyle = '#8a271b'
  g.rotate(1.00059)
  g.beginPath()
  g.moveTo(-7, -242)
  g.lineTo(7, -242)
  g.lineTo(0, -173)
  g.fill()
  g.rotate(-1.00059)
  g.fillStyle = '#261e14'
  g.font = 'bold 23px Georgia'
  g.fillText('STEAM', 0, -85)
  g.font = '17px Georgia'
  g.fillText('LBS PER SQ. IN.', 0, -56)
  g.font = 'bold 21px Georgia'
  g.fillText('HARLAND & WOLFF', 0, 97, 183)
  g.font = '18px Georgia'
  g.fillText('BELFAST', 0, 121)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (manometer = new T.MeshStandardMaterial({
    map,
    roughness: 0.36,
    emissiveMap: map,
    emissive: new T.Color(0.286, 0.203, 0.136),
  }))
}
const needleOutline = new T.Shape()
needleOutline.moveTo(-0.006, -0.043)
needleOutline.lineTo(0.006, -0.043)
needleOutline.lineTo(0.004, 0.089)
needleOutline.lineTo(0, 0.128)
needleOutline.lineTo(-0.004, 0.089)
needleOutline.closePath()
const needle = new T.ShapeGeometry(needleOutline)
const needleMetal = new T.MeshStandardMaterial({ color: 0x191715, roughness: 0.4 })
type Clock = { base: T.Matrix4; phase: number }
export function needles(root: T.Group, ticks: Tick[]) {
  const meters = new T.InstancedMesh(needle, needleMetal, 10)
  meters.frustumCulled = false
  meters.count = 0
  meters.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(meters)
  const clocks: Clock[] = [],
    matrix = new T.Matrix4()
  const update = (t: number) => {
    for (const [i, c] of clocks.entries()) {
      const psi = root.userData.cold ? 0 : 211.5 + 1.5 * Math.sin(t * 0.241 + c.phase) + 0.49 * Math.sin(8.434 * t + c.phase)
      matrix.makeRotationZ((0.5 - psi / 300) * pi * 1.47)
      meters.setMatrixAt(i, matrix.premultiply(c.base))
    }
    meters.count = clocks.length
    meters.instanceMatrix.needsUpdate = true
  }
  ticks.push(update)
  return (x: number, z: number, s: number, index: number) => {
    const base = new T.Matrix4().makeRotationY(s < 0 ? pi : 0).setPosition(x - 1.269 * s, 2.368, z + s * 0.658)
    clocks.push({ base, phase: index * 1.725 + s * 0.434 })
    update(0)
  }
}
const fluid = new T.MeshStandardMaterial({
  color: 0x3e827f,
  roughness: 0.19,
  metalness: 0.31,
  emissive: 0x082422,
})
const crimson = new T.MeshStandardMaterial({ color: 0x84372b, roughness: 0.441, metalness: 0.31 })
function instruments(k: Craft) {
  const x = -1.269,
    y = 2.368
  k.tube(blackened, x, y, 0.519, 0.191, 0.177, 1, 40, 0, half)
  k.tube(copper, x, y, 0.614, 0.179, 0.047, 1, 40, 0, half)
  k.ring(brassAlloy, x, y, 0.652, 0.159, 0.015)
  k.put(dialPlate, dial(), [x, y, 0.648])
  k.tube(brassAlloy, x, y, 0.668, 0.014, 0.018, 1, 17, 0, half)
  for (const s of sides) {
    k.rod(blackened, [x + s * 0.139, y, 0.507], [x + s * 0.212, y + 0.131, 0.445], 0.016)
    rivet(k, x + s * 0.034, y - 0.104, 0.652, 0.003)
  }
  // Copper siphon between the gauge and its isolation cock.
  k.rod(copper, [x, y - 0.123, 0.571], [x, y - 0.319, 0.571], 0.014)
  k.ring(copper, x + 0.086, y - 0.319, 0.574, 0.086, 0.014)
  k.rod(copper, [x + 0.167, y - 0.319, 0.574], [x + 0.334, y - 0.319, 0.574], 0.014)
  k.rod(copper, [x + 0.334, y - 0.319, 0.574], [x + 0.334, y - 0.319, 0.102], 0.014)
  valve(k, x + 0.322, y - 0.319, 0.601, 0.061, brassAlloy)
  for (const s of sides) {
    const X = 2.049 * s
    k.tube(copper, X, 2.799, 0.236, 0.048, 1.581, 1, 15)
    for (const Y of [2.116, 3.37]) collars(k, X, Y, 0.236, 0.086)
    k.rod(copper, [X, 2.038, 0.236], [s * 1.916, 1.925, 0.094], 0.049)
    k.rod(rubbed, [X, 2.078, 0.236], [X, 2.128, 0.236], 0.054)
    for (const [Y, Xp] of [
      [1.925, s * 1.916],
      [3.783, s * 1.889],
    ]) {
      k.tube(blackened, Xp, Y, 0.048, 0.098, 0.119, 1, 19, 0, half)
      k.ball(copper, Xp, Y, 0.107, 0.051)
      k.tube(rubbed, Xp, Y, 0.116, 0.104, 0.02, 1, 19, 0, half)
      fasteners(k, Xp, Y, 0.126, 0.082, 7, 0.011)
    }
    k.ball(copper, X, 2.034, 0.236, 0.049)
    k.ball(copper, X, 3.57, 0.236, 0.049)
    k.rod(copper, [X, 3.571, 0.236], [s * 1.889, 3.783, 0.094], 0.049)
    k.rod(iron, [X, 2.693, 0.236], [X, 2.693, 0.467], 0.069)
    k.tube(rubbed, X, 2.693, 0.421, 0.091, 0.022, 1, 16, 0, half)
    valve(k, X, 2.693, 0.589, 0.142, crimson)
    // Pair of guarded gauge glasses at the working water line.
    const Xg = 0.916 * s
    k.box(blackened, Xg, 3.756, 0.396, 0.172, 0.684, 0.142)
    k.box(0xe2d4ae, Xg, 3.762, 0.481, 0.08, 0.554, 0.019)
    k.tube(fluid, Xg, 3.642, 0.513, 0.024, 0.276, 1, 11)
    k.tube(rubbed, Xg, 3.891, 0.513, 0.024, 0.223, 1, 11)
    for (const d of sides) {
      k.rod(brassAlloy, [Xg + 0.043 * d, 3.505, 0.532], [Xg + 0.043 * d, 4.024, 0.532], 0.007)
      const Y = 3.762 + 0.316 * d
      k.rod(copper, [Xg, Y, 0.047], [Xg, Y, 0.516], 0.041)
      k.tube(brassAlloy, Xg, Y, 0.518, 0.048, 0.084, 1, 9)
      valve(k, Xg, Y, 0.642, 0.068, brassAlloy)
    }
    for (let j = -4; j <= 4; j++) k.box(deep, Xg - 0.028, 3.765 + j * 0.049, 0.504, 0.023, 0.006, 0.006)
  }
  const X = 1.324
  k.box(blackened, X, 2.328, 0.498, 0.387, 0.144, 0.112)
  k.box(brassAlloy, X, 2.326, 0.553, 0.381, 0.127, 0.019)
  k.box(oxide, X, 2.326, 0.563, 0.351, 0.11, 0.011)
  for (const d of sides) rivet(k, X + d * 0.161, 2.326, 0.57, 0.008, brassAlloy)
}
function endHardware(k: Craft) {
  for (let i = 0; i < 113; i++) {
    const a = (i * pi * 2) / 113
    rivet(k, Math.sin(a) * (R - 0.075), axisY + Math.cos(a) * (R - 0.075), 0.008, 0.023, iron)
  }
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      const a = pi * (0.053 + i * 0.041)
      const x = 2.189 * s * Math.sin(a),
        y = axisY + 2.189 * Math.cos(a)
      k.tube(blackened, x, y, 0.056, 0.074, 0.104, 1, 12, 0, half)
      boss(k, x, y, 0.127, 0.063, iron)
    }
    k.put(clearance, ferric, [s * 0.819, 0.721, 0.057], [0.785, 0.833, 1], [0, 0, 0.435 * s])
    k.box(blackened, s * 0.82, 0.72, 0.115, 0.269, 0.021, 0.031, 0, 0, 0.435 * s)
    boss(k, s * 0.82, 0.72, 0.151, 0.037, rubbed)
  }
}
function rear(k: Craft) {
  k.tube(mill(1), 0, axisY, -0.039, R - 0.014, 0.081, 1, 88, 0, half)
  for (let j = -4; j <= 5; j++) {
    const y = j * 0.344
    const n = Math.floor(Math.sqrt(2.08 ** 2 - y * y) / 0.36)
    for (let b = -n; b <= n; b++) {
      if (!b && j > 1) continue
      k.tube(blackened, b * 0.36, axisY + y, 0.027, 0.062, 0.054, 1, 10, 0, half)
      boss(k, b * 0.36, axisY + y, 0.074, 0.043, iron)
    }
  }
  k.put(clearance, ferric, [0, axisY + 1.309, 0.063], [1.612, 1.74, 1])
  k.box(iron, 0, axisY + 1.309, 0.111, 0.055, 0.37, 0.058)
  boss(k, 0, axisY + 1.309, 0.139, 0.029)
}
let activeEnd: Craft, blindEnd: Craft
function face(powered: boolean) {
  if (powered && activeEnd) return activeEnd
  if (!powered && blindEnd) return blindEnd
  const a = new Craft()
  endHardware(a)
  if (!powered) {
    rear(a)
    return (blindEnd = a)
  }
  a.put(plate, mill(1), [0, axisY, -0.046])
  uptake(a)
  instruments(a)
  const fire = new Craft()
  furnace(fire)
  for (let j = -1; j <= 1; j++) a.merge(fire, j * firePitch, apertureY(j), 0.17)
  return (activeEnd = a)
}
const plaques = new Map<number, T.MeshStandardMaterial>()
function nameplate(index: number) {
  const existing = plaques.get(index)
  if (existing) return existing
  const c = document.createElement('canvas')
  c.width = 864
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#201b14'
  g.fillRect(0, 0, 864, 256)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = g.strokeStyle = '#efd297'
  g.lineWidth = 4
  g.strokeRect(11, 11, 842, 234)
  g.font = 'bold 43px Georgia'
  g.fillText('HARLAND  &  WOLFF', 432, 53)
  g.font = 'bold 81px Georgia'
  g.fillText('BOILER   Nº  ' + (index + 1), 432, 131)
  g.font = 'bold 34px Georgia'
  g.fillText('WORKING   PRESSURE   215   LBS.', 432, 206)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const m = new T.MeshStandardMaterial({ map, metalness: 0.312, roughness: 0.419 })
  plaques.set(index, m)
  return m
}
export function vessel(k: Craft, x: number, single: boolean, index: number) {
  const L = boilerLength(single) / 2
  const a = new Craft()
  shell(a, L)
  k.merge(a, x)
  k.merge(face(true), x, 0, L)
  k.merge(face(!single), x, 0, -L, pi)
  for (const s of single ? [1] : sides) {
    k.box(nameplate(index), x + s * 1.324, 2.326, s * (L + 0.57), 0.349, 0.108, 0.006, s === 1 ? 0 : pi)
  }
}
