import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, half, pi, sides } from './craft.ts'
import {
  blackened,
  boss,
  brassAlloy,
  circle,
  deep,
  fasteners,
  ferric,
  head,
  iron,
  mill,
  oxide,
  rectangle,
  rivet,
  round,
  rubbed,
  solid,
} from './scotchFinish.ts'
import { grateGlow } from './scotchFire.ts'

const y0 = -0.171
const plate = circle(0.566)
roundHole(plate, 0, -y0, 0.498, 0.342, 0.084)
function roundHole(shape: T.Shape, x: number, y: number, w: number, h: number, r: number) {
  const path = new T.Path()
  round(path, x, y, w, h, r)
  shape.holes.push(path)
}
const front = solid(plate, 0.121, 0.007, 24)
const mouth = rectangle(0.646, 0.446, 0.127)
roundHole(mouth, 0, 0, 0.497, 0.341, 0.076)
const cowl = solid(mouth, 0.038, 0.006, 5)
const channel = rectangle(0.513, 0.359, 0.088)
roundHole(channel, 0, 0, 0.461, 0.318, 0.071)
const firebrick = solid(channel, 0.141, 0.003, 7)
const sleeve = new T.CylinderGeometry(0.527, 0.527, 1.493, 32, 1, true)
const ashPanel = solid(rectangle(0.677, 0.272, 0.049), 0.048, 0.011, 4)
const damper = solid(rectangle(0.545, 0.169, 0.025), 0.026, 0.006, 4)
const clinker = circle(0.13)

for (let j = 0; j < 9; j++) {
  const a = (j * 2 * pi) / 9,
    x = Math.sin(a) * 0.088,
    y = Math.cos(a) * 0.088
  const hole = new T.Path()
  hole.absarc(x, y, 0.016, 0, 2 * pi)
  clinker.holes.push(hole)
}
const rose = solid(clinker, 0.016, 0.001, 6)
const housing = solid(rectangle(0.552, 0.389, 0.081), 0.048, 0.009, 6)
const lip = rectangle(0.528, 0.363, 0.078)
roundHole(lip, 0, 0, 0.483, 0.318, 0.064)
const rim = solid(lip, 0.019, 0.002, 5)
const strap = solid(rectangle(0.249, 0.046, 0.011), 0.011, 0.002, 4)
const grip = solid(rectangle(0.272, 0.037, 0.007), 0.023, 0.003, 4)
const guard = new T.MeshStandardMaterial({ color: 0xb25427, roughness: 0.699, metalness: 0.24 })
export function furnace(k: Craft) {
  // Origin is the hinge plane, 170 mm outside the end plate.
  k.put(front, mill(2), [0, y0, -0.171])
  k.ring(blackened, 0, y0, -0.135, 0.576, 0.017)
  k.ring(ferric, 0, y0, -0.056, 0.564, 0.022)
  fasteners(k, 0, y0, -0.029, 0.523, 22, 0.026, rubbed)
  k.put(sleeve, oxide, [0, y0, -0.882], [1, 1, 1], [-half, 0, 0])
  for (let j = 0; j < 5; j++) k.ring(oxide, 0, y0, -0.265 - j * 0.183, 0.492, 0.043)
  k.tube(oxide, 0, y0, -1.618, 0.552, 0.047, 1, 32, 0, half)
  k.put(firebrick, 0x804323, [0, 0, -0.189])
  k.put(cowl, rubbed, [0, 0, -0.053])
  for (const s of sides) {
    k.box(blackened, 0.311 * s, -0.006, -0.009, 0.082, 0.404, 0.049)
    for (const d of sides) boss(k, 0.318 * s, d * 0.171, 0.023, 0.021)
  }
  k.box(blackened, 0, -0.194, -0.011, 0.613, 0.044, 0.088)
  k.box(rubbed, 0, -0.176, 0.028, 0.552, 0.011, 0.041)
  for (let j = -4; j <= 4; j++)
    k.rod(0x291b15, [j * 0.052, -0.17, -0.164], [j * 0.052, -0.163, -1.246], 0.013, 6)
  // Lower ash-pit door and independent draft slide.
  const y = -0.423
  k.put(ashPanel, blackened, [0, y, -0.047])
  k.put(damper, ferric, [0, y, -0.004])
  for (let i = -5; i <= 5; i++) {
    k.box(deep, i * 0.043, y, 0.026, 0.026, 0.106, 0.008)
    k.box(grateGlow, i * 0.043 - 0.002, y - 0.017, 0.031, 0.009, 0.063, 0.003)
  }
  for (const s of sides) {
    k.tube(rubbed, s * 0.311, y, 0.019, 0.023, 0.182, 1, 9)
    for (const d of sides) boss(k, s * 0.287, y + 0.104 * d, 0.011, 0.019)
    k.box(iron, 0, y + s * 0.088, 0.031, 0.53, 0.011, 0.021)
  }
  k.rod(rubbed, [-0.093, y - 0.073, 0.042], [-0.093, y - 0.026, 0.091], 0.012)
  k.rod(rubbed, [0.093, y - 0.073, 0.042], [0.093, y - 0.026, 0.091], 0.012)
  k.rod(blackened, [-0.093, y - 0.026, 0.091], [0.093, y - 0.026, 0.091], 0.016)
  for (const s of sides) {
    // Pintle, fixed lug and latch keeper.
    k.tube(rubbed, -0.29, s * 0.104, 0.021, 0.024, 0.178, 1, 12)
    k.tube(blackened, -0.29, s * 0.167, 0.021, 0.033, 0.056, 1, 12)
    k.tube(ferric, -0.29, s * 0.039, 0.021, 0.037, 0.053, 1, 12)
    k.box(blackened, -0.351, s * 0.128, -0.009, 0.142, 0.085, 0.057)
    boss(k, -0.383, s * 0.126, 0.028, 0.028)
  }
  k.box(blackened, 0.352, 0.01, 0.027, 0.075, 0.121, 0.046)
  k.box(rubbed, 0.352, -0.023, 0.061, 0.041, 0.043, 0.072)
  k.box(iron, 0.352, -0.003, 0.096, 0.037, 0.073, 0.019)
  for (const s of sides) k.put(head, rubbed, [0.352, s * 0.049, 0.041], [0.011, 0.011, 0.013])
}
function leaf() {
  const k = new Craft()
  k.put(housing, mill(2), [0, 0, -0.011])
  k.put(rim, rubbed, [0, 0, 0.037])
  k.box(oxide, 0, 0, -0.025, 0.441, 0.303, 0.026)
  k.box(mill(2), 0, 0.006, -0.043, 0.393, 0.25, 0.012)
  k.box(guard, 0, 0.006, -0.056, 0.351, 0.218, 0.011)
  for (const s of sides) {
    for (let j = -1; j <= 1; j++) rivet(k, s * 0.124, 0.072 * j, -0.065, 0.012, iron)
    k.box(oxide, s * 0.174, 0, -0.066, 0.011, 0.238, 0.019)
    k.box(oxide, 0, s * 0.103, -0.067, 0.361, 0.012, 0.019)
  }
  for (let j = -1; j <= 1; j++) k.box(oxide, j * 0.061, 0, -0.065, 0.011, 0.173, 0.014)
  for (const s of sides) {
    k.tube(ferric, -0.29, s * 0.104, 0.021, 0.034, 0.067, 1, 11)
    k.put(strap, iron, [-0.178, s * 0.104, 0.048])
    k.put(strap, blackened, [0.188, s * 0.108, 0.045], [0.557, 1, 1])
    for (const q of [-0.231, -0.155, 0.171, 0.229]) rivet(k, q, s * 0.104, 0.064, 0.013)
    k.box(blackened, s * 0.151, 0, -0.05, 0.021, 0.278, 0.019)
  }
  k.tube(blackened, -0.041, 0, 0.041, 0.141, 0.017, 1, 24, 0, half)
  k.tube(grateGlow, -0.041, 0, 0.051, 0.111, 0.002, 1, 24, 0, half)
  k.put(rose, ferric, [-0.041, 0, 0.056])
  k.ring(iron, -0.041, 0, 0.076, 0.123, 0.008)
  k.tube(blackened, -0.041, 0, 0.081, 0.051, 0.021, 1, 16, 0, half)
  boss(k, -0.041, 0, 0.099, 0.024, rubbed)
  k.box(iron, -0.067, 0.059, 0.086, 0.016, 0.106, 0.018, 0, 0, 0.396)
  k.tube(brassAlloy, -0.088, 0.106, 0.092, 0.013, 0.019, 1, 9, 0, half)
  k.tube(ferric, 0.157, 0, 0.059, 0.052, 0.051, 1, 20, 0, half)
  k.tube(rubbed, 0.157, 0, 0.086, 0.038, 0.011, 1, 15, 0, half)
  return k
}
function lever() {
  const k = new Craft()
  k.put(grip, iron, [0.071, 0, -0.021])
  k.box(blackened, 0.088, 0, 0.002, 0.163, 0.036, 0.015)
  k.tube(blackened, 0, 0, 0.011, 0.034, 0.034, 1, 14, 0, half)
  boss(k, 0, 0, 0.032, 0.018, brassAlloy)
  k.rod(rubbed, [0.153, 0, 0.003], [0.178, -0.012, 0.079], 0.015)
  k.rod(rubbed, [0.178, -0.012, 0.079], [0.241, -0.012, 0.079], 0.018)
  k.rod(blackened, [0.19, -0.012, 0.079], [0.238, -0.012, 0.079], 0.023)
  return k
}

type Shape = { geometry: T.BufferGeometry; material: T.Material }
function combine(k: Craft) {
  const bins = new Map<T.Material, T.BufferGeometry[]>()
  for (const { material, geometry, transforms } of k.bins.values()) {
    const pieces = bins.get(material) ?? []
    for (const m of transforms) {
      const piece = geometry.index ? geometry.toNonIndexed() : geometry.clone()
      pieces.push(piece.applyMatrix4(m))
    }
    bins.set(material, pieces)
  }
  return [...bins].map(([material, list]) => ({ material, geometry: mergeGeometries(list)! }))
}
let doorKit: Shape[] | undefined, latchKit: Shape[] | undefined
function batch(root: T.Group, kit: Shape[]) {
  // One transform slot per furnace, including the largest double-ended battery.
  const meshes = kit.map(({ geometry, material }) => {
    const mesh = new T.InstancedMesh(geometry, material, 30)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return mesh
  })
  return function update(i: number, m: T.Matrix4) {
    for (const mesh of meshes) {
      mesh.count = Math.max(mesh.count, i + 1)
      mesh.setMatrixAt(i, m)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
export function hinges(root: T.Group) {
  const doors = batch(root, (doorKit ??= combine(leaf())))
  const latches = batch(root, (latchKit ??= combine(lever())))
  const hinge = new T.Matrix4().makeTranslation(-0.29, 0, 0.021)
  const inverse = hinge.clone().invert()
  const rotation = new T.Matrix4(),
    pose = new T.Matrix4(),
    handle = new T.Matrix4()
  return function set(index: number, base: T.Matrix4, value: number) {
    // The bar first lifts clear of the keeper. Then the leaf swings outward.
    const lift = T.MathUtils.smoothstep(value, 0, 0.19)
    const open = T.MathUtils.smootherstep(value, 0.137, 1)
    pose
      .copy(base)
      .multiply(hinge)
      .multiply(rotation.makeRotationY(-open * 1.607))
      .multiply(inverse)
    doors(index, pose)
    handle.makeRotationZ(0.925 * lift).setPosition(0.157, 0, 0.091)
    latches(index, pose.multiply(handle))
  }
}
