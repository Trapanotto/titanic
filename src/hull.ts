import { beam, section } from './beam.ts'
export { beam }
import { deckBays, deckExits, exitStations } from './deckBays.ts'
import { halfLength } from './manifest.ts'
import { readingChair } from './dailyLife.ts'
import { deckWindow } from './deckWindows.ts'
import * as T from 'three'
import { evacuation, passengers, canvasBoat, boatId, type Collapsible } from './evacuation.ts'
import { fracture, deckhouse } from './fracture.ts'
import {
  Craft,
  tiles,
  brass,
  coal,
  dark,
  cream,
  group,
  half,
  pi,
  ports,
  sides,
  light,
  clamp,
  type XYZ,
} from './craft.ts'
import {
  shipBoat,
  buoy,
  deckFittings,
  hoist,
  windlass,
  winch,
  cover,
  companion,
  passageDoor,
} from './yard.ts'
import { Floor } from './walk.ts'
import { levels } from './catalog.ts'
import { fadeAt, filmFrame } from './sequence.ts'

export const split = -18,
  funnels = [44, 19, -6, -31],
  B = levels[0]
// Coordinates on the bulkhead. The yaw points into the ship. Both the
// modeled threshold and route planner refer to this inventory.
export type DeckDoor = { x: number; z: number; yaw: number; gateKey?: string }
function thresholdList(id: 'boat' | 'promenade') {
  const width = id === 'boat' ? 7 : 9.175
  return deckExits[id === 'boat' ? 0 : 1].map(({ x, side, key }) => ({
    x,
    z: side * width,
    yaw: side > 0 ? 0 : pi,
    gateKey: key,
  }))
}
const exits: Record<string, DeckDoor[]> = {
  fore: [{ x: 96, z: 0, yaw: half }],
  stern: [{ x: -102, z: 0, yaw: -half }],
  boat: thresholdList('boat'),
  promenade: thresholdList('promenade'),
}
export function deckDoors(id: string): DeckDoor[] {
  return exits[id] ?? []
}
// Place the chairs between openings. Their rendered slats, collision boxes
// and sit interactions must all refer to the same station.
function* chairStations(left: number, right: number, deck: number) {
  const doors = exitStations(deck)
  const bays = deckBays.filter((b) => b.deck === deck)
  for (let x = left + 2; x < right - 2; x += 5) {
    if (deck ? Math.abs(x) >= 16 && x >= -65 : x <= -23 || x >= 15) continue
    if (doors.some((u) => Math.abs(u - x) < 1.22)) continue
    for (const shift of [0, 0.55, -0.55, 1.1, -1.1, 1.55, -1.55]) {
      const pos = x + shift
      if (doors.some((u) => Math.abs(u - pos) < 1.22) || bays.some((b) => Math.abs(b.x - pos) < 1.02))
        continue
      yield pos
      break
    }
  }
}
// Glazed forward A-deck promenade. The view across this screen is also visible
// from the starboard and port cabins, so the windscreen must transmit light.
const windscreen = new T.MeshStandardMaterial({
  color: 0x9ac9d9,
  roughness: 0.125,
  metalness: 0.18,
  transparent: true,
  opacity: 0.135,
  depthWrite: false,
})
const foreWindlasses = [
  [98.35, 2.31],
  [102, 2.96],
  [109, 2.44],
  [116, 2.44],
]
const sheer = (x: number) => 1.65 * Math.pow(Math.abs(x) / 134.53, 4)
const sidePaint = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.5,
  metalness: 0.22,
  side: T.DoubleSide,
})
function plating(root: T.Group, start: number, end: number, kit: Craft) {
  const uv: number[] = [],
    pos: number[] = [],
    colors: number[] = [],
    ix: number[] = []
  const levels = [-10.3, -10, -9, -7, -4, -1, 0.16, 1.6, 3, 4.4, 5.8, 7.2, 8.6, 8.72, 8.85, 10.6, 12.18]
  const length = Math.ceil((end - start) / 1.4)
  function point(x: number, i: number, s: number): XYZ {
    const y = levels[i]
    const frame = section(x, y)
    return [frame.x, y + sheer(x) * clamp(y / 9), s * (frame.width + 0.013 * (i % 2))]
  }
  for (const s of sides)
    for (let i = 0; i < levels.length - 1; i++) {
      const color = new T.Color(
        i < 6 ? 0x803426 : i === 13 ? 0xd09339 : i > 13 ? cream : 0x1c2229,
      ).multiplyScalar(i % 2 ? 1 : 0.9)
      for (let k = 0; k <= length; k++) {
        const x = start + ((end - start) * k) / length,
          j = pos.length / 3
        uv.push(x * 0.24, i * 0.5, x * 0.24, i * 0.5 + 0.5)
        pos.push(...point(x, i, s), ...point(x, i + 1, s))
        colors.push(...color.toArray(), ...color.toArray())
        if (k) ix.push(j - 2, j, j - 1, j, j + 1, j - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setIndex(ix)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  sidePaint.bumpMap = tiles[17]
  sidePaint.bumpScale = 0.24
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const shell = new T.Mesh(g, sidePaint)
  shell.userData.unique = true
  shell.castShadow = shell.receiveShadow = true
  root.add(shell)
  for (const s of sides) {
    for (let i = 0; i < 4; i++)
      for (let x = start + 2; x < end - 1; x += i === 3 ? 1.72 : 2.3) {
        if ((x > 113 && i === 2) || Math.abs(x) > [107, 117, 127, 105][i] || Math.sin(2.3 * x + i * 9) > 0.84)
          continue
        const r = i === 3 ? 0.24 : 0.185,
          y = 1.95 + i * 2.86 + sheer(x) * 0.8
        const a = -s * Math.atan((beam(x + 0.1) - beam(x - 0.1)) * 5)
        kit.tube(
          (i * 71 + Math.floor(x * 17)) % 5 ? ports : dark,
          x,
          y,
          s * (beam(x) + 0.024),
          r,
          0.084,
          1,
          12,
          a,
          half,
        )
        kit.ring(brass, x, y, s * (beam(x) + 0.076), r, 0.023, 0, a)
      }
    for (let x = start; x < end - 1; x += 1.45) {
      const nx = Math.min(x + 1.46, end)
      const p = (x: number, y: number): XYZ => [x, 12.18 + sheer(x) + y, s * beam(x)]
      for (const y of [0.3, 0.6, 1.02])
        kit.rod(y === 1.02 ? 0x864025 : cream, p(x, y), p(nx, y), y === 1.02 ? 0.048 : 0.022)
      kit.rod(cream, p(x, 0), p(x, 1.02), 0.037)
    }
  }
  for (let x = start; x < end; x += 1) {
    const w = Math.min(1, end - x),
      cx = x + w / 2
    kit.box('21/13/.24', cx, 12.08 + sheer(cx), 0, beam(cx) * 2, 0.2, w, half)
  }
  return shell
}
function rail(k: Craft, a: number, b: number, y: number, z: number) {
  for (let i = 0; i < 4; i++)
    k.box(
      i === 3 ? '20' : cream,
      (a + b) / 2,
      y + 0.26 * (i + 1),
      z,
      b - a,
      i === 3 ? 0.09 : 0.033,
      i === 3 ? 0.1 : 0.035,
    )
  for (let x = a; x <= b; x += 1.45) k.tube(cream, x, y + 0.515, z, 0.036, 1.04, 1, 8)
}
function house(
  k: Craft,
  r: T.Group,
  folds: T.Group[],
  a: number,
  b: number,
  y: number,
  h: number,
  w: number,
  spacing = 2.2,
) {
  if (y >= 15)
    deckFittings(
      k,
      a,
      b,
      y,
      w,
      deckBays
        .filter((q) => q.z === w / 2 || q.z === -w / 2)
        .map((q) => q.x)
        .concat(exitStations(w === 14 ? 0 : 1)),
    )
  deckhouse(k, r, a, b, y, h, w, split, folds)
  for (const s of sides) {
    const deck = y === B && w === 14 ? 0 : y === 15.35 ? 1 : -1
    const yaw = s > 0 ? 0 : pi
    if (deck >= 0) {
      const doors = exitStations(deck, s)
      const bays = deckBays.filter((q) => q.deck === deck && q.side === s)
      for (const x of doors)
        if (x >= a && x < b) passageDoor(k, x, y, (s * w) / 2, yaw, deck ? 'A DECK' : 'BOAT DECK')
      for (const q of bays) if (q.x >= a && q.x < b) deckWindow(k, q.x, q.y, q.z, yaw, q.curtained)
      // Closed casings and ventilation trunks have louvres, not open glazing.
      for (let x = a + 1.64; x < b - 1; x += 3.53) {
        if (doors.some((v) => Math.abs(v - x) < 1.8) || bays.some((q) => Math.abs(q.x - x) < 1.67)) continue
        k.box(cream, x, y + 1.66, s * (w / 2 + 0.054), 1.13, 0.862, 0.095)
        k.box(0x404448, x, y + 1.66, s * (w / 2 + 0.106), 1.0, 0.721, 0.019)
        for (let j = 0; j < 9; j++)
          k.box(cream, x, y + 1.351 + j * 0.078, s * (w / 2 + 0.131), 1.015, 0.033, 0.111, 0, 0.48 * s)
      }
    } else for (let x = a + 1.1; x < b - 0.7; x += spacing) deckWindow(k, x, y + 1.63, (s * w) / 2, yaw)
    k.box(0x976442, (a + b) / 2, y + 0.09, s * (w / 2 + 0.035), b - a, 0.18, 0.09)
    k.box(cream, (a + b) / 2, y + h - 0.22, s * (w / 2 + 0.13), b - a, 0.11, 0.25)
  }
}
function stack(root: T.Group, x: number) {
  const mount = group(root, x, B + 3, 0),
    body = group(mount)
  body.rotation.z = 0.185
  const k = new Craft()
  k.tube('18/9/6', 0, 7.64, 0, 3.75, 16.3, 1, 60, 0, 0, 0, 0.72)
  k.tube('17/8/2', 0, 18.6, 0, 3.76, 5.7, 1, 60, 0, 0, 0, 0.72)
  for (let i = 0; i <= 14; i++)
    k.tube(i >= 11 ? coal : 0xbc8047, 0, i * 1.51, 0, 3.794, 0.07, 1, 48, 0, 0, 0, 0.72)
  for (const s of sides)
    for (const dx of [-2.8, 0, 2.8]) {
      k.rod(0x9b663a, [dx, -0.75, s * 1.98], [dx, 20.6, s * 1.98], 0.098)
      k.rod(coal, [dx, 15.53, s * 2.05], [dx * 2.9 + 1, -0.31 - 0.187 * (dx * 2.9 + 1), s * 6.73], 0.034)
    }
  for (const s of sides) k.rod(0x4c3828, [3.85, 0, s * 0.28], [3.85, 21.35, s * 0.28], 0.037)
  for (let j = 0; j < 67; j++) k.rod(0x604431, [3.85, j * 0.32, -0.28], [3.85, j * 0.32, 0.28], 0.028)
  k.bake(body)
  return mount
}
function lifeboat() {
  const k = new Craft()
  shipBoat(k)
  return k
}
function chair(k: Craft, x: number, z: number, s: number, y: number) {
  const m = new Craft()
  for (let i = 0; i < 7; i++) {
    const dx = (i - 3) * 0.082
    m.box('0', dx, 0.43, 0, 0.075, 0.038, 0.72)
    m.box('0', dx, 0.79, -0.52, 0.075, 0.83, 0.038, 0, -0.44)
    m.box('0', dx, 0.33, 0.7, 0.075, 0.04, 0.73, 0, 0.27)
  }
  for (const a of sides) {
    const u = a * 0.31
    m.rod('20', [u, 0, -0.55], [u, 0.63, 0.25], 0.038)
    m.rod('20', [u, 0, 0.5], [u, 0.65, -0.42], 0.038)
    m.box('20', u, 0.66, -0.06, 0.075, 0.054, 0.8)
  }
  for (const h of [-0.348, 0.344, 1.03])
    m.rod('20', [-0.316, h > 0.5 ? 0.204 : 0.392, h], [0.316, h > 0.5 ? 0.204 : 0.392, h], 0.022)
  for (const side of sides) {
    const dx = 0.297 * side
    m.rod('20', [dx, 0.402, -0.35], [dx, 1.19, -0.704], 0.025)
    m.rod('20', [dx, 0.405, 0.35], [dx, 0.203, 1.021], 0.023)
    for (const dz of [-0.372, 0.331]) m.ball(brass, dx, 0.42, dz, 0.038)
    m.tube(brass, side * 0.35, 0.361, -0.065, 0.045, 0.038, 1, 10, 0, 0, half)
  }
  if (Math.cos(x * 5) > 0.17) {
    m.box('9', 0, 0.497, 0.25, 0.45, 0.083, 0.306)
    m.box('9', 0, 0.445, 0.581, 0.45, 0.065, 0.456, 0, 0.26)
    for (const d of [-0.12, 0.12]) m.box(0xe3cd94, d, 0.545, 0.256, 0.017, 0.01, 0.293)
    m.box('20', 0.053, 0.566, 0.228, 0.192, 0.042, 0.138, 0.23)
    m.box(cream, 0.053, 0.566, 0.233, 0.189, 0.03, 0.138, 0.23)
  }
  m.shade(0, 0.24, 1.25, 2.36)
  k.merge(m, x, y, z, s < 0 ? pi : 0)
}
function mast(k: Craft, x: number) {
  const y = 13.1
  k.rod('0', [x, y, 0], [x - 4.2, 49, 0], 0.32, 18)
  k.rod(dark, [x - 3.9, 46, 0], [x - 4.9, 53, 0], 0.125)
  k.rod(dark, [x - 3.86, 46, -5], [x - 3.86, 46, 5], 0.15)
  k.ball(light, x - 4.95, 53, 0, 0.22)
  for (const s of sides)
    for (const dx of [-10, -6, 5, 11])
      k.rod(coal, [x + dx, 13, s * (beam(x + dx) - 1)], [x - 3.84, 45, 0], 0.029)
  if (x > 0) {
    k.tube(cream, x - 1.42, 30, 0, 1.16, 1.35, 1, 32)
    k.tube(dark, x - 1.42, 30.69, 0, 1.2, 0.08)
    k.tube(0xae723a, x - 1.42, 30.75, 0, 1.24, 0.085)
  }
}
export function makeVessel(scene: T.Scene) {
  const fittings: { mesh: T.InstancedMesh; box: T.Box3 }[] = []
  const ship = group(scene),
    fore = group(ship, split, 0),
    aft = group(ship, split, 0)
  const collapsibles: Collapsible[] = []
  const damage: ((t: number) => void)[] = [],
    folds: T.Group[] = []
  const stacks: T.Group[] = [],
    boats: { g: T.Group; x: number; s: number; r: T.Group }[] = []
  for (const front of [true, false]) {
    const r = group(front ? fore : aft, -split),
      k = new Craft()
    const [a, b] = front ? [split, 134.53] : [-134.53, split]
    damage.push(fracture(r, split, front ? 1 : -1, plating(r, a, b, k)))
    const l = Math.max(a, -82),
      h = Math.min(b, 76)
    // Each deckhouse cap extends 8 cm above the wall (including both folding
    // sections). Recess it 4 cm below the planks without moving the walk surface.
    const roofAllowance = 0.08 + 0.04
    house(k, r, folds, l, h, 12.25, levels[1] - 12.25 - roofAllowance, 27.3, 1.66)
    const left = Math.max(a, -78),
      right = Math.min(b, halfLength[1] + 0.1)
    k.box('21/13/18', (left + right) / 2, 15.25, 0, 27.6, 0.2, right - left, half)
    house(
      k,
      r,
      folds,
      Math.max(-halfLength[1], left),
      Math.min(halfLength[1], right),
      levels[1],
      B - levels[1] - roofAllowance,
      18.35,
    )
    k.box('21/13/18', (left + right) / 2, B - 0.09, 0, 27.65, 0.18, right - left, half)
    for (const s of sides) {
      for (const y of [15.35, B]) rail(k, left, right, y, s * 13.7)
      for (const x of [-23.4, -7.15, 13.2, 22.5])
        if (x > left && x < right) {
          buoy(k, x, B + 0.71, s * 13.52, s)
          buoy(k, x - 1.75, 16.1, s * 13.52, s)
        }
      for (let x = left + 0.6; x < right; x += 2.42) {
        k.box(cream, x, 16.88, 13.63 * s, 0.125, 3.05, 0.18)
        k.box(cream, x, 18.04, 13.63 * s, 2.45, 0.39, 0.18)
        k.box(cream, x, 18.05, s * 11.5, 0.16, 0.23, 4.3)
        if (x > 14) {
          k.box(cream, x, 15.88, 13.65 * s, 2.43, 1.05, 0.19)
          k.box(windscreen, x, 17.18, 13.615 * s, 2.31, 1.57, 0.018)
          k.box(cream, x, 17.18, 13.614 * s, 0.053, 1.58, 0.085)
          for (const y of [16.424, 17.432, 17.932]) k.box(cream, x, y, 13.61 * s, 2.325, 0.053, 0.087)
        }
      }
      for (const x of chairStations(left, right, 1)) chair(k, x, 10.18 * s, s, 15.35)
      for (const x of chairStations(left, right, 0)) chair(k, x, 8.5 * s, s, B)
      for (const x of [-69, -58, -47, -36, 28, 39, 50, 61]) {
        if (x <= a || x >= b) continue
        const g = group(r, x, B + 0.82, s * 11.68)
        if (x === 61) g.scale.setScalar(0.85)
        const crowd = group(g)
        passengers(crowd, boatId(x, s))
        crowd.visible = false
        lifeboat().bake(g)
        boats.push({ g, x, s, r })
        for (const d of [-4, 4]) {
          hoist(k, x + d, B, s * 10.05, s)
          k.tube(cream, x + d, B + 1.25, s * 10.05, 0.14, 2.5)
          k.rod(cream, [x + d, B + 2.48, s * 10.05], [x + d, B + 3.7, s * 10.75], 0.125)
          k.rod(cream, [x + d, B + 3.7, s * 10.75], [x + d, B + 3.95, s * 11.8], 0.11)
          k.rod(dark, [x + d, B + 3.95, s * 11.8], [x + d, B + 1.62, s * 11.8], 0.045)
          k.ball(brass, x + d, B + 3.9, s * 11.74, 0.18)
        }
        for (const d of sides) k.box('0', x + d * 2.8, B + 0.268, s * 11.6, 0.2, 0.536, 1.66)
      }
    }
    house(k, r, folds, Math.max(-72, a), Math.min(66, b), B, 3.04, 14)
    if (front) {
      house(k, r, folds, 66, 72.4, B, 3.14, 29.2, 1.4)
      for (let z = -13; z < 14; z += 1.32) k.box(0x223341, 72.44, B + 1.78, z, 0.08, 1.38, 1.1)
      for (const side of sides)
        for (const aft of [true, false]) collapsibles.push(canvasBoat(r, B, side, aft))
      k.ball('6/18/4', 32, B + 3.08, 0, 5.54, 2.02, 5.54)
      for (const s of sides)
        for (let x = 22; x < 59; x += 33) k.box(cream, x, B + 3.81, s * 3.8, 2, 1.65, 1.77)
      for (const [x, z] of foreWindlasses)
        for (const s of sides) {
          windlass(k, x, 12.18 + sheer(x), s * z)
        }
      cover(k, 103, 12.18 + sheer(103), 0)
      for (const s of sides) {
        winch(k, 109, 12.18 + sheer(109), s * 5.15)
        winch(k, 97, 12.18 + sheer(97), s * 7.23)
        for (let j = 0; j < 61; j++) {
          const x = 109 + j * 0.31,
            z = s * (3.74 - (x - 109) * 0.132)
          const a = new Craft()
          a.ring(coal, 0, 0, 0, 0.164, 0.042, j % 2 ? half : 0)
          k.merge(a, x, 12.384 + sheer(x), z)
        }
        for (let j = 0; j < 3; j++) {
          const x = 87 + j * 6
          k.tube(cream, x, 13.83, s * 5, 0.56, 3.19)
          k.tube(cream, x, 15.81, s * 5, 0.64, 0.87, 1.31)
          k.tube(dark, x, 16.245, s * 5, 0.74, 0.034)
        }
        for (let j = 0; j < 20; j++) k.box('0', 78 - j * 0.268, 12.36 + j * 0.307, s * 8, 0.281, 0.16, 1.25)
        for (const d of sides) {
          k.rod(cream, [78, 12.38, s * 8 + d * 0.62], [72.8, 18.4, s * 8 + d * 0.62], 0.087)
          k.rod('20', [78, 13.34, s * 8 + d * 0.62], [72.8, 19.36, s * 8 + d * 0.62], 0.044)
          for (let i = 0; i < 6; i++)
            k.tube(cream, 78 - i * 1.04, 12.83 + i * 1.206, s * 8 + d * 0.62, 0.037, 1.06)
        }
      }
      for (let x = -8; x <= 8; x += 2)
        k.tube(ports, halfLength[1] + 0.165, 16.865, x, 0.35, 0.15, 1, 22, half, half)
      for (let x = -12; x <= 12; x += 1.8) k.tube(ports, 76.045, 13.857, x, 0.3, 0.164, 1, 22, half, half)
      const bridgeRail = new Craft()
      rail(bridgeRail, -13, 13, B + 3.21, 0)
      k.merge(bridgeRail, 72.35, 0, 0, half)
      k.box('20', 72.58, B + 1.064, 0, 0.182, 0.129, 28)
      k.box('16/8/1', 72.564, B + 0.437, 0, 0.11, 0.874, 28)
      k.box('20', 72.56, B + 2.548, 0, 0.137, 0.08, 28)
      mast(k, 89)
      for (const s of sides) {
        const label = document.createElement('canvas')
        label.width = 1024
        label.height = 176
        const ctx = label.getContext('2d')!
        ctx.fillStyle = '#e5be75'
        ctx.font = 'bold 137px Georgia'
        ctx.textAlign = 'center'
        ctx.fillText('T I T A N I C', 512, 135)
        const map = new T.CanvasTexture(label)
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 8
        const name = new T.Mesh(
          new T.PlaneGeometry(7.24, 1.16),
          new T.MeshBasicMaterial({ map, transparent: true }),
        )
        name.rotation.y = (s < 0 ? pi : 0) + 0.284 * s
        name.position.set(118, 8.04, s * (beam(118) + 0.143))
        r.add(name)
        k.ring(dark, 126, 6.555, s * (beam(126) + 0.191), 0.56, 0.16, 0, 0.36 * s)
        k.tube(coal, 126, 6.555, s * (beam(126) + 0.142), 0.449, 0.41, 1, 22, 0.36 * s, half)
      }
    } else {
      mast(k, -96)
      for (const s of [-1, 0, 1]) {
        const x = s ? -112 : -120,
          z = 6.9 * s
        k.rod(0x593327, [x, -5.21, z], [x + 10, -5.462, z * 0.76], 0.61, 24)
        k.tube(brass, x, -5.21, z, 0.816, 1.65, 0.86, 22, half, half)
        for (let i = 0; i < 3; i++) {
          const blade = new Craft()
          blade.ball(brass, 0, 1.931, 0, 0.299, 1.721, 0.793)
          for (const bin of blade.bins.values())
            for (const matrix of bin.transforms)
              matrix
                .premultiply(new T.Matrix4().makeRotationY(0.58))
                .premultiply(new T.Matrix4().makeRotationX((2 * pi * i) / 3))
          k.merge(blade, x, -5.21, z)
        }
      }
      k.box(0x702d24, -122, -4.952, 0, 3.5, 9.04, 0.56)
      k.box(cream, -120, 16.7, 0, 3, 0.42, 12)
      for (const z of [-5, -2, 2, 5]) k.box(cream, -120, 15, z, 0.16, 3.4, 0.2)
    }
    const gate = deckDoors(front ? 'fore' : 'stern')[0]
    const deckY = 12.18 + sheer(gate.x)
    companion(k, gate.x, deckY, front ? 1 : -1)
    // Return rails close each working deck around its companionway.
    for (const s of sides) {
      const edge = new Craft()
      rail(edge, 1.62, beam(gate.x) - 0.013, 0, 0)
      k.merge(edge, gate.x, deckY, 0, s * half)
    }
    if (!front) {
      for (const y of [B, 15.35]) {
        const rails = new Craft()
        rail(rails, -13.68, 13.68, 0, 0)
        k.merge(rails, -77.86, y, 0, half)
      }
    }
    for (const x of funnels)
      if (x > a && x < b) {
        stacks.push(stack(r, x))
        for (const s of sides)
          for (const dx of [-6, 6]) {
            k.tube(cream, x + dx, B + 3.85, s * 4, 0.58, 1.64)
            k.tube(cream, x + dx, B + 4.64, s * 4, 0.59, 0.84, 1.46)
            k.tube(dark, x + dx, B + 5.09, s * 4, 0.85, 0.07)
          }
      }
    const first = r.children.length
    k.bakeSections(r, true)
    // Only static fittings in vessel coordinates. Keep the moving parts,
    // deck slabs and anything outside the covered section in all views.
    for (const mesh of r.children.slice(first)) {
      if (!(mesh instanceof T.InstancedMesh)) continue
      mesh.computeBoundingBox()
      const box = mesh.boundingBox!
      if (box.min.x >= -77.99 && box.max.x <= 74.05 && box.min.z >= -13.8 && box.max.z <= 13.8)
        fittings.push({ mesh, box })
    }
  }
  const wires = group(ship),
    cables = new Craft()
  for (let i = 0; i < 4; i++) cables.rod(coal, [-100, 46, i - 1.5], [85, 46, i - 1.5], 0.027)
  cables.bake(wires)
  const moveBoats = evacuation(ship, B, boats, collapsibles)
  function animate(t: number | null, frame?: ReturnType<typeof filmFrame>, board?: T.Group) {
    for (const update of damage) update(t ?? 0)
    for (const skin of folds) skin.scale.x = 1 - 0.98 * fadeAt(56, 56.6, t ?? 0)
    if (t === null || !frame || !board) {
      moveBoats(null)
      return
    }
    wires.visible = t < 52.1
    for (const object of [board, wires]) {
      object.rotation.copy(fore.rotation)
      object.position.set(18, 0, 0).applyQuaternion(fore.quaternion).add(fore.position)
    }
    // Each funnel has its own release time. Once down it settles beneath
    // the surface instead of remaining attached to a rising section.
    for (const [i, stack] of stacks.entries()) {
      const [at, side] = [
        [49.6, -1],
        [53.1, 1],
        [56.3, -1],
        [57.35, 1],
      ][i]
      const fall = i === 0 ? frame.fall : fadeAt(at, at + 2.09, t)
      stack.rotation.x = side * fall * 1.57
      stack.position.y = B + 3 - (i === 0 ? 7 : 6.2) * fall - 23 * fadeAt(at + 1.41, at + 5.25, t)
    }
    ship.updateMatrixWorld(true)
    moveBoats(t)
  }
  let last = ''
  function visibleDeck(deck: number, side: number) {
    const key = deck + '/' + side
    if (key === last) return
    last = key
    for (const { mesh, box } of fittings) {
      const other = side > 0 ? box.max.z < -6.9 : side < 0 && box.min.z > 6.9
      const behind = other && box.min.x > -70 && box.max.x < 65 && box.max.y < B + 2.62
      mesh.visible = deck < 0 || (!behind && box.max.y >= levels[deck] - 0.012)
    }
    for (const { g, s } of boats) g.visible = deck < 0 || !side || side === s
  }
  return { ship, fore, aft, stacks, boats, wires, animate, collapsibles, visibleDeck }
}
export function weatherDeck(id: string) {
  const f = new Floor(150, 27)
  const isBoat = id === 'boat'
  f.region = [-77.75, isBoat ? 65.7 : halfLength[1] - 0.12, -13.58, 13.58]
  f.spawn = {
    x: isBoat ? -5.4 : -18,
    z: isBoat ? 10.42 : -11.8,
    yaw: -half + (isBoat ? 0.015 : 0.08),
    pitch: isBoat ? 0.108 : 0,
  }
  f.height = () => (isBoat ? B : 15.35)
  if (id === 'stern') {
    f.region = [-131, -102, -11, 11]
    f.height = (x) => 12.18 + sheer(x)
    for (let x = -131; x < -101; x++) for (const s of sides) f.add(x + 0.5, s * (beam(x) + 6), 1, 12.3)
    for (const z of [-5, -2, 2, 5]) f.add(-120, z, 0.167, 0.215)
    f.spawn = { x: -111, z: 1.46, yaw: half + 0.12, pitch: 0.03 }
    return f
  }
  if (id === 'fore') {
    f.region = [96, 130, -11, 11]
    f.height = (x) => 12.18 + sheer(x)
    for (let x = 96; x < 131; x++) for (const s of sides) f.add(x + 0.5, s * (beam(x + 1) + 6), 1, 12.3)
    f.add(103, 0, 4.52, 3.61)
    for (const s of sides) {
      f.add(109, s * 5.15, 2.5, 3)
      f.add(97, s * 7.23, 2.5, 3)
    }
    for (const [x, z] of foreWindlasses) for (const s of sides) f.add(x, s * z, 1.884, 1.884)
    f.spawn = { x: 115, z: 0.58, yaw: half - 0.028, pitch: 0.086 }
    return f
  }
  f.add(isBoat ? -3 : 0, 0, isBoat ? 138 : 2 * halfLength[1], isBoat ? 14.45 : 18.8)
  for (const s of sides) {
    if (isBoat) for (const x of [-69, -58, -47, -36, 28, 39, 50, 61]) f.add(x, s * 11.57, 9.4, 3.3)
    for (const [l, r] of [
      [-78, split],
      [split, halfLength[1] + 0.1],
    ])
      for (const x of chairStations(l, r, isBoat ? 0 : 1)) {
        f.add(x, s * (isBoat ? 8.74 : 10.42), 0.68, 1.95)
        if (!readingChair(isBoat, x, s))
          f.seats.push({ x, z: s * (isBoat ? 8.5 : 10.18), yaw: s < 0 ? 0 : pi, pitch: -0.083 })
      }
  }
  return f
}
