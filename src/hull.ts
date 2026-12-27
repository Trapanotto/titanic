import { extinguisher, shuffleboard, stackedChairs } from './wallThings.ts'
import { props } from './clutterProps.ts'
import { butt, soil } from './steelWalls.ts'
import { beam, shellAt } from './beam.ts'
export { beam }
import { deckBays, deckExits, exitStations } from './deckBays.ts'
import { halfLength } from './manifest.ts'
import { readingChair, readingChairs } from './dailyLife.ts'
import { deckWindow } from './deckWindows.ts'
import * as T from 'three'
import { evacuation, passengers, canvasBoat, boatId, type Collapsible } from './evacuation.ts'
import { fracture, deckhouse, lip, seam, trimSeam } from './fracture.ts'
import { deckHeight, markings, planking, plating, propellers, sheer, weatherRails } from './plates.ts'
import { foreBlocks, forecastle, roofGear } from './deckGear.ts'
import { crowd } from './crowd.ts'
import { crowsNest, mastX, nestFloor } from './crowsNest.ts'
import { toWorld } from './whitewater.ts'
import { poopBlocks, steeringGear } from './afterDeck.ts'
import {
  Craft,
  brass,
  coal,
  dark,
  cream,
  finish,
  group,
  half,
  pi,
  ports,
  sides,
  light,
  type XYZ,
  rng,
} from './craft.ts'
import {
  boatCover,
  boatPlates,
  hatch,
  shipBoat,
  buoy,
  deckFittings,
  hoist,
  chock,
  windlass,
  winch,
  companion,
  passageDoor,
  hawser,
} from './yard.ts'
import { Floor } from './walk.ts'
import { levels } from './catalog.ts'
import { fadeAt, filmFrame } from './sequence.ts'

export const split = -18,
  funnels = [58.4, 23, -12.6, -48.1],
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
      // Chairs stand together where people know each other.
      for (const [u, share] of [
        [pos + 0.96, 0.72],
        [pos - 0.96, 0.45],
        [pos + 1.92, 0.3],
      ]) {
        // Whoever reads is left some room, also to be spoken to.
        if (readingChairs.some((seat) => seat.boat === !deck && Math.abs(seat.x - u) < 1.2)) continue
        const lone = rng(Math.round(u * 37) + deck)
        lone()
        if (
          lone() < share &&
          !doors.some((v) => Math.abs(v - u) < 1.3) &&
          !bays.some((b) => Math.abs(b.x - u) < 1.05) &&
          u > left + 1 &&
          u < right - 1 &&
          (deck ? Math.abs(u) < 15.5 || (u < -65.5 && u > -71) : u > -22 && u < 14)
        )
          yield u
      }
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
// The Marconi aerial: four wires between spreaders, slung from mast to mast on
// ropes. The leads to the wireless room come down just before the second funnel.
function aerial(k: Craft) {
  const lie = [-3.05, -1.22, 1.22, 3.05],
    fore = 79,
    after = -38,
    high = 56.5
  const y = (x: number) => {
    const u = (x - after) / (fore - after)
    return high - 4 * 1.7 * u * (1 - u)
  }
  for (const [x, away] of [
    [fore, mastX(58, 89)],
    [after, mastX(58, -96)],
  ]) {
    k.rod('0', [x, high, -3.25], [x, high, 3.25], 0.045, 10)
    const eye = x + Math.sign(away - x) * 2.6
    for (const z of lie) k.rod(coal, [x, high, z], [eye, high + 0.05, 0], 0.012, 5)
    k.rod(0xb9a27a, [eye, high + 0.05, 0], [away, 58, 0], 0.022, 6)
  }
  for (const [i, z] of lie.entries()) {
    for (let x = after; x < fore - 0.1; x += 9) k.rod(coal, [x, y(x), z], [x + 9, y(x + 9), z], 0.014, 5)
    for (const x of [after + 0.5, fore - 0.5]) k.tube(0x8c5a3c, x, y(x), z, 0.05, 0.3, 1, 8, 0, 0, half)
    k.rod(coal, [31, y(31), z], [44.4, B + 6.2, (i - 1.5) * 0.3], 0.012, 5)
  }
  k.box(cream, 44.6, B + 4.6, 0, 0.25, 3.1, 0.25)
}
const foreWindlasses = [
  [98.35, 2.31],
  [102, 2.96],
  [109, 2.44],
  [116, 2.44],
]
function portholes(kit: Craft, start: number, end: number) {
  for (const s of sides)
    for (let i = 0; i < 4; i++)
      for (let x = start + 2; x < end - 1; x += i === 3 ? 1.72 : 2.3) {
        if ((x > 113 && i === 2) || Math.abs(x) > [107, 117, 127, 105][i] || Math.sin(2.3 * x + i * 9) > 0.84)
          continue
        const r = i === 3 ? 0.24 : 0.185,
          y = 1.95 + i * 2.86 + sheer(x) * 0.8
        // The counter draws in below the deck, and the ports lie in its plates.
        const level = y - sheer(x) * Math.min(1, y / 9),
          z = shellAt(x, level)
        if (z < 3) continue
        const a = -s * Math.atan((shellAt(x + 0.1, level) - shellAt(x - 0.1, level)) * 5)
        const lean = s * Math.atan((shellAt(x, level + 0.2) - shellAt(x, level - 0.2)) / 0.4)
        kit.tube(
          (i * 71 + Math.floor(x * 17)) % 5 ? ports : dark,
          x,
          y,
          s * (z + 0.03),
          r,
          0.084,
          1,
          12,
          a,
          half + lean,
        )
        kit.ring(brass, x, y, s * (z + 0.082), r, 0.023, lean, a)
      }
}
// Oiled teak, a light golden brown.
const oiled = 0xb88a55
function rail(k: Craft, a: number, b: number, y: number, z: number) {
  for (let i = 0; i < 4; i++)
    k.box(
      i === 3 ? oiled : cream,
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
      let n = s > 0 ? 2 : 1
      for (let x = a + 1.64; x < b - 1; x += 3.53) {
        if (doors.some((v) => Math.abs(v - x) < 1.8) || bays.some((q) => Math.abs(q.x - x) < 1.67)) continue
        // On the promenade every other vent makes room for what belongs to the deck.
        if (deck === 1 && n++ % 2) {
          const g = new Craft()
          if (n % 8 === 2) shuffleboard(g, -0.2, 1.42, 0)
          else if (n % 8 === 6) extinguisher(g, 0, 1.36, 0)
          else stackedChairs(g, 0, 0, 2 + (n % 3))
          k.merge(g, x, y, s * (w / 2 + 0.004), yaw)
          continue
        }
        k.box(cream, x, y + 1.66, s * (w / 2 + 0.054), 1.13, 0.862, 0.095)
        k.box(0x404448, x, y + 1.66, s * (w / 2 + 0.106), 1.0, 0.721, 0.019)
        for (let j = 0; j < 9; j++)
          k.box(cream, x, y + 1.351 + j * 0.078, s * (w / 2 + 0.131), 1.015, 0.033, 0.111, 0, 0.48 * s)
      }
      // Plate butts midway between the vents, a cable for the lamps, salt and dirt.
      for (let x = a + 3.405; x < b - 0.4; x += 1.765) {
        if (doors.some((v) => Math.abs(v - x) < 1.05) || bays.some((q) => Math.abs(q.x - x) < 0.95)) continue
        if (Math.abs(((x - a - 1.64) % 3.53) - 1.765) > 0.9) continue
        butt(k, x, y - 0.03, s * (w / 2 + 0.004), yaw, 1.02)
      }
      const run = b - a
      for (let x = a; x < b - 0.5; x += 6) {
        const n = Math.min(6, b - x)
        soil(k, x + n / 2, y + 0.18, s * (w / 2 + 0.006), n, 0.75, yaw)
      }
      k.rod(
        cream,
        [a, y + h - 0.33, s * (w / 2 + 0.03)],
        [a + run, y + h - 0.33, s * (w / 2 + 0.03)],
        0.02,
        8,
      )
    } else for (let x = a + 1.1; x < b - 0.7; x += spacing) deckWindow(k, x, y + 1.63, (s * w) / 2, yaw)
    k.box(cream, (a + b) / 2, y + 0.09, s * (w / 2 + 0.035), b - a, 0.18, 0.09)
    k.box(cream, (a + b) / 2, y + h - 0.22, s * (w / 2 + 0.13), b - a, 0.11, 0.25)
  }
}
// The after end of the boat-deck house closes the view for everybody who comes
// up from the poop: plating, vents, lamps and the gear that hangs there.
function houseEnd(k: Craft) {
  const w = new Craft()
  for (const x of [-5.25, -3.5, -1.75, 0, 1.75, 3.5, 5.25]) butt(w, x, -0.03, 0.004, 0, 1.02)
  for (const x of [-3.5, 3.5]) soil(w, x, 0.18, 0.006, 7, 0.75, 0)
  w.box(cream, 0, 0.09, 0.035, 14.1, 0.18, 0.09)
  w.rod(cream, [-7, 2.71, 0.03], [7, 2.71, 0.03], 0.02, 8)
  for (const s of sides) {
    w.box(cream, s * 4.37, 1.72, 0.054, 1.13, 0.862, 0.095)
    w.box(0x404448, s * 4.37, 1.72, 0.106, 1, 0.721, 0.019)
    for (let j = 0; j < 9; j++) w.box(cream, s * 4.37, 1.411 + j * 0.078, 0.131, 1.015, 0.033, 0.111, 0, 0.48)
    // A lamp in its cage, on the pipe that brings the current.
    const x = s * 2.62
    w.rod(cream, [x, 2.71, 0.03], [x, 2.36, 0.03], 0.014, 8)
    w.box(brass, x, 2.34, 0.05, 0.12, 0.15, 0.06)
    w.tube(brass, x, 2.28, 0.15, 0.1, 0.06)
    w.ball(light, x, 2.2, 0.15, 0.058, 0.086, 0.058)
    for (const d of sides) w.rod(brass, [x + d * 0.075, 2.27, 0.15], [x + d * 0.036, 2.1, 0.15], 0.007)
    w.tube(cream, s * 6.6, 1.48, 0.11, 0.06, 2.96)
    for (const h of [0.2, 1.29, 2.46]) w.tube(0xb9ad96, s * 6.6, h, 0.11, 0.077, 0.044)
    buoy(w, s * 1.1, 1.5, 0.12, -1)
  }
  // Folding table, broom and buckets the sailors keep out of the wind.
  w.merge(props.fireBuckets(), -6, 0, 0.3)
  w.merge(props.broomLeft(), 5.75, 0, 0.17)
  w.merge(props.rope(), 2.9, 0, 0.34, 0.6)
  k.merge(w, -72, B, 0, -half)
}
const funnelMouth = new T.CylinderGeometry(1, 1, 1, 60, 1, true)
const funnelBlack = new T.MeshStandardMaterial({ color: 0x141518, roughness: 0.74, side: T.DoubleSide })
const funnelRim = new T.TorusGeometry(1, 0.022, 6, 60).rotateX(half)
const funnelLining = new T.MeshStandardMaterial({ color: 0x5a4c42, roughness: 0.93, side: T.DoubleSide })
// White Star buff is a dull colour. Soot settles below the black top and the
// rain draws it down in streaks.
let painted: T.MeshStandardMaterial | undefined
function buff() {
  if (painted) return painted
  painted = finish('18/9/6') as T.MeshStandardMaterial
  painted.color.set(0xe6dccd)
  const before = painted.onBeforeCompile,
    key = painted.customProgramCacheKey()
  painted.customProgramCacheKey = () => key + ' buff'
  painted.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer)
    if (!shader.fragmentShader.includes('agePlace')) return
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float round=atan(agePlace.z*1.39,agePlace.x);
      float streak=.5+.25*sin(round*23.+1.3*sin(round*7.))+.25*sin(round*57.+2.*sin(round*11.));
      float soot=smoothstep(6.4+2.6*streak,13.5,agePlace.y);
      float drip=smoothstep(.7,.98,streak)*smoothstep(3.,14.,agePlace.y);
      // Weather takes the brightness out of the paint, not the colour alone.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.16,.98,.74),.42);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.046,.04),.6*soot*soot+.06*drip);
      diffuseColor.rgb*=.9+.1*smoothstep(-1.,2.5,agePlace.y);`,
    )
  }
  return painted
}
// Measured from the builders' figures: 24 ft 6 in by 19 ft, two inches of rake to
// the foot, the rim some 39.5 m above the water and the black 18 ft 6 in deep.
const shaft = { a: 3.735, ratio: 0.776, long: 18.35, black: 5.64 }
export const rake = 0.165
// The mouth of the large steam pipe before each funnel, in the ship's own metres.
export const steamPipes = funnels.map((x) => {
  const ahead = shaft.a + 0.3,
    up = shaft.long + 0.35
  return {
    x: x + ahead * Math.cos(rake) - up * Math.sin(rake),
    y: B + 3 + ahead * Math.sin(rake) + up * Math.cos(rake),
  }
})
function stack(root: T.Group, x: number) {
  const mount = group(root, x, B + 3, 0),
    body = group(mount)
  body.rotation.z = rake
  const k = new Craft()
  const { a: wide, ratio, long, black: soot } = shaft,
    edge = long - soot
  const oval = (r: number, y: number, h: number, m: Parameters<Craft['tube']>[0]) =>
    k.tube(m, 0, y, 0, r, h, 1, 60, 0, 0, 0, ratio)
  oval(wide, (edge - 0.5) / 2, edge + 0.5, buff())
  // Open at the top: the uptakes end well below the rim.
  k.put(funnelMouth, funnelBlack, [0, long - soot / 2, 0], [wide + 0.01, soot, (wide + 0.01) * ratio])
  // A sooty lining catches some light and shows how far down the shaft goes.
  k.put(funnelMouth, funnelLining, [0, long - 2.6, 0], [wide - 0.09, 5.2, (wide - 0.09) * ratio])
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8,
      r = wide - 0.15
    k.tube(0x37302b, r * Math.cos(a), long - 2.6, r * ratio * Math.sin(a), 0.07, 5.1, 1, 6)
  }
  k.put(funnelRim, funnelLining, [0, long, 0], [wide + 0.03, wide + 0.03, (wide + 0.03) * ratio])
  oval(wide - 0.05, long - 5.3, 0.7, 0x0b0b0d)
  k.box(0x17171a, 0, long - 4.1, 0, 0.12, 2, 5.2)
  for (const u of [-1.9, 1.9]) k.ring(0x1d1c1e, u, long - 4.3, 0, 1.45, 0.13, half)
  // The buff is one flat colour. Only the black carries two projecting bands, at
  // its lower and its upper edge.
  oval(wide + 0.05, edge, 0.13, coal)
  oval(wide + 0.05, long - 0.12, 0.19, coal)
  oval(wide + 0.09, 0, 0.2, coal)
  // Steam pipes from the safety valves: the larger before the funnel, one abaft.
  const colour = (from: number, to: number, x: number, r: number) => {
    k.tube(0xb98a4c, x, (from + edge) / 2, 0, r, edge - from, 1, 14)
    k.tube(coal, x, (edge + to) / 2, 0, r + 0.004, to - edge, 1, 14)
    for (let y = 1.6; y < to; y += 3.2) k.tube(y < edge ? 0xb98a4c : coal, x, y, 0, r + 0.035, 0.12, 1, 14)
  }
  colour(-0.4, long + 0.35, wide + 0.3, 0.215)
  colour(-0.4, long + 0.2, -wide - 0.27, 0.19)
  // Three bells of the whistle on their shelf before the black.
  const w = wide + 0.62,
    y = edge - 1.3
  k.box(dark, w, y, 0, 0.7, 0.07, 1.5)
  k.rod(brass, [w, y - 5, -0.42], [w, y, -0.42], 0.045, 8)
  for (const [z, size] of [
    [-0.46, 0.8],
    [0, 1],
    [0.46, 0.8],
  ]) {
    k.tube(brass, w, y + 0.22 * size, z, 0.1 * size, 0.36 * size, 1, 14)
    k.tube(brass, w, y + 0.78 * size, z, 0.15 * size, 0.62 * size, 1, 16)
    k.ball(brass, w, y + 1.1 * size, z, 0.15 * size, 0.1 * size, 0.15 * size)
  }
  // Six wire shrouds to a side, from the lower band to the edge of the roof.
  for (const s of sides)
    for (const dx of [-3.1, -1.9, -0.65, 0.65, 1.9, 3.1]) {
      const foot = dx * 2.6 + 0.8
      k.rod(
        coal,
        [dx, edge, s * (wide * ratio * Math.sqrt(1 - (dx / wide) ** 2) + 0.05)],
        [foot, -0.31 - rake * foot, s * 6.73],
        0.018,
      )
    }
  const step = wide + 0.1,
    aside = 0.62
  for (const s of sides)
    k.rod(0x4c3828, [step - 0.02, 0, aside + s * 0.2], [step - 0.02, long, aside + s * 0.2], 0.026)
  for (let j = 0; j < long / 0.32; j++)
    k.rod(0x604431, [step - 0.02, j * 0.32, aside - 0.2], [step - 0.02, j * 0.32, aside + 0.2], 0.016)
  k.bake(body)
  mount.userData.x = x
  return mount
}
// The wings are open to the sky: a bulwark in front, a rail behind and a small
// cab with a grey roof at either end, which looks over the ship's side.
function bridgeWings(k: Craft) {
  for (const s of sides) {
    // Open where the ladder from the fore deck comes up.
    for (const [a, b] of [
      [7, 7.28],
      [8.72, 11.9],
    ]) {
      k.box(cream, 72.4, B + 0.58, (s * (a + b)) / 2, 0.07, 1.16, b - a)
      k.box(oiled, 72.4, B + 1.19, (s * (a + b)) / 2, 0.17, 0.07, b - a)
    }
    // Passengers stop at the after rail.
    const barrier = new Craft()
    rail(barrier, 7.05, 13.65, B, 0)
    k.merge(barrier, 66.05, 0, 0, -s * half)
    const c = new Craft(),
      w = 2.5,
      d = 2.2
    for (const u of sides)
      for (const v of sides) c.box(cream, (u * w) / 2, 1.22, (v * d) / 2, 0.12, 2.44, 0.12)
    for (const u of sides) c.box(cream, (u * w) / 2, 0.55, 0, 0.07, 1.1, d)
    c.box(cream, 0, 0.55, d / 2, w, 1.1, 0.07)
    for (const [y, t] of [
      [1.12, 0.09],
      [2.34, 0.2],
    ]) {
      for (const u of sides) c.box(y < 2 ? oiled : cream, (u * w) / 2, y, 0, 0.14, t, d)
      c.box(y < 2 ? oiled : cream, 0, y, d / 2, w, t, 0.14)
    }
    for (const u of [-0.42, 0.42]) {
      c.box(0x4d2a19, u * w * 0.98, 1.7, d / 2, 0.06, 1.1, 0.08)
      for (const e of sides) c.box(0x4d2a19, (e * w) / 2, 1.7, u * d * 0.4, 0.08, 1.1, 0.06)
    }
    c.box(windscreen, w / 2, 1.7, 0, 0.02, 1.08, d - 0.1)
    c.box(windscreen, 0, 1.7, d / 2, w - 0.1, 1.08, 0.02)
    c.box(0x8f9290, 0, 2.5, 0, w + 0.36, 0.09, d + 0.36)
    k.merge(c, 71.1, B, s * 13, s > 0 ? 0 : pi)
  }
}
// White weather cover over the glass dome of a staircase: a curb, four sloping
// sides with rectangular panes and a round light in the middle.
function domeCover(k: Craft, x: number, y: number) {
  const a = new Craft(),
    w = 4.6,
    top = 1.7,
    low = 0.62,
    high = 1.72,
    slope = Math.atan2(high - low, w - top),
    long = Math.hypot(high - low, w - top)
  a.box(cream, 0, low / 2, 0, w * 2, low, w * 2)
  a.box(cream, 0, low + 0.03, 0, w * 2 + 0.16, 0.08, w * 2 + 0.16)
  const pane = new T.Shape([
    new T.Vector2(-w, -long / 2),
    new T.Vector2(w, -long / 2),
    new T.Vector2(top, long / 2),
    new T.Vector2(-top, long / 2),
  ])
  const glass = new T.ShapeGeometry(pane)
  for (let side = 0; side < 4; side++) {
    const face = new Craft()
    // Built upright and laid back against the slope.
    const lean = new T.Matrix4()
      .makeTranslation(0, (low + high) / 2 + 0.04, (w + top) / 2)
      .multiply(new T.Matrix4().makeRotationX(slope - half))
    face.put(glass.clone().applyMatrix4(lean), coverGlass, [0, 0, 0])
    const at = (u: number, v: number): XYZ => new T.Vector3(u, v, 0.02).applyMatrix4(lean).toArray() as XYZ
    const reach = (v: number) => T.MathUtils.lerp(w, top, v / long + 0.5)
    for (let i = -4; i <= 4; i++) {
      const u = (i * w) / 4.5
      const end = Math.min(long / 2, long * ((w - Math.abs(u)) / (w - top) - 0.5))
      if (end > -long / 2 + 0.1) face.rod(cream, at(u, -long / 2), at(u, end), 0.045, 6)
    }
    for (const v of [-0.5, -0.17, 0.17, 0.5]) {
      const h = v * long
      face.rod(cream, at(-reach(h), h), at(reach(h), h), Math.abs(v) === 0.5 ? 0.08 : 0.045, 6)
    }
    face.rod(cream, at(w, -long / 2), at(top, long / 2), 0.08, 6)
    a.merge(face, 0, 0, 0, side * half)
  }
  a.box(cream, 0, high + 0.05, 0, top * 2 + 0.1, 0.1, top * 2 + 0.1)
  a.tube(cream, 0, high + 0.2, 0, 1.35, 0.3, 1, 40)
  a.tube(coverGlass, 0, high + 0.36, 0, 1.22, 0.06, 0.94, 40)
  k.merge(a, x, y, 0)
}
const coverGlass = new T.MeshStandardMaterial({ color: 0xb9c4c2, roughness: 0.42, side: T.DoubleSide })
function lifeboat() {
  const k = new Craft()
  shipBoat(k)
  return k
}
function chair(k: Craft, x: number, z: number, s: number, y: number) {
  const m = new Craft()
  const random = rng(Math.round(x * 41 + z * 17))
  random()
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
    m.merge(props['lapRug' + Math.floor(random() * 3)]())
    m.box('20', 0.053, 0.516, 0.228, 0.192, 0.042, 0.138, 0.23)
    m.box(cream, 0.053, 0.516, 0.233, 0.189, 0.03, 0.138, 0.23)
  } else if (random() < 0.6) {
    // Someone has only just got up.
    const left = ['news', 'shawl', 'boater', 'bookOpen', 'gloves', 'hatBlue', 'scarf', 'bag']
    m.merge(props[left[Math.floor(random() * left.length)]](), 0, 0.45, 0.05, random() * 6.3)
  }
  if (random() < 0.62) {
    const beside = [
      'tea',
      'books',
      'bag',
      'parasol',
      'shoes',
      'mug',
      'binoculars',
      'tray',
      'knitting',
      'tea',
      'slippers',
    ]
    const at = random() < 0.5 ? -1 : 1
    const thing = beside[Math.floor(random() * beside.length)]
    m.merge(
      props[thing](),
      at * (0.58 + 0.1 * random()),
      0.004,
      -0.3 + random() * 0.7,
      thing === 'parasol' || thing === 'cane' ? half + (random() - 0.5) * 0.4 : random() * 6.3,
    )
  }
  m.shade(0, 0.24, 1.25, 2.36)
  k.merge(m, x, y, z, (s < 0 ? pi : 0) + (random() - 0.5) * 0.14)
}
// Along the house wall, where nobody walks: games, gear and what the sailors
// were working with.
function deckLife(k: Craft, left: number, right: number, s: number) {
  for (const [deck, z, y] of [
    [1, 9.63, 15.35],
    [0, 7.52, B],
  ]) {
    const chairs = [...chairStations(left, right, deck)],
      doors = exitStations(deck)
    for (let x = left + 3.6; x < right - 3; x += 7.3) {
      const random = rng(Math.round(x * 29 + deck * 7 + s * 3))
      random()
      const u = x + (random() - 0.5) * 2
      if (!deck && (u < -70 || u > 62)) continue
      if (doors.some((v) => Math.abs(v - u) < 1.5) || chairs.some((v) => Math.abs(v - u) < 1.5)) continue
      if (random() < 0.24) quoits(k, u, y, s * (z + 0.28), random)
      else {
        const things = deck
          ? ['rope', 'bucket', 'crate', 'mop', 'hatbox', 'rope']
          : ['rope', 'bucket', 'mop', 'rope', 'crate', 'broom']
        const thing = things[Math.floor(random() * things.length)]
        k.merge(
          props[thing](),
          u,
          y + 0.004,
          s * (z + (thing === 'rope' ? 0.12 : 0.05)),
          thing === 'broom' ? random() * 0.1 : random() * 6.3,
        )
        if (random() < 0.4) k.merge(props.rag(), u + 0.42, y + 0.004, s * (z + 0.1), random() * 6.3)
      }
    }
  }
}
function quoits(k: Craft, x: number, y: number, z: number, random: () => number) {
  k.box('0', x, y + 0.02, z, 0.4, 0.04, 0.4)
  k.tube('0', x, y + 0.16, z, 0.018, 0.26)
  k.shade(x, z, 0.62, 0.62, y + 0.006)
  for (let i = 0; i < 5; i++) {
    const on = i < 2
    k.ring(
      hawser(),
      on ? x + 0.02 * i : x + (random() - 0.5) * 1.5,
      on ? y + 0.056 + i * 0.028 : y + 0.019,
      on ? z : z + (random() - 0.35) * 0.4 * Math.sign(z),
      0.082,
      0.0135,
      half,
    )
  }
}
// The gap in the rail, measured from the centreline to starboard.
const mastGate = [3.35, 4.65]
// "Dark mast", a brown between buff and rust.
const mastPaint = 0x7a4a2e
export const truck = 60.4
function mast(k: Craft, x: number) {
  // Stepped on a collar that sits on the planks. A steel pole to the hounds and a
  // wooden topmast above them; there was no yard.
  const foot = deckHeight(x, 0),
    low = mastX(foot, x),
    at = (y: number): XYZ => [mastX(y, x), y, 0],
    hounds = 42.5
  k.rod(mastPaint, [low, foot, 0], at(hounds + 1), 0.32, 18)
  k.tube(dark, low, foot + 0.05, 0, 0.46, 0.1, 1, 28)
  k.tube(cream, low, foot + 0.16, 0, 0.39, 0.16, 0.94, 28)
  k.rod(mastPaint, at(hounds + 0.8), at(52), 0.2, 14)
  k.rod(mastPaint, at(52), at(truck), 0.12, 12)
  for (const y of [hounds, hounds + 1, 52]) k.tube(dark, mastX(y, x), y, 0, y > 50 ? 0.22 : 0.37, 0.2, 1, 18)
  k.ball(mastPaint, mastX(truck, x), truck, 0, 0.17)
  if (x > 0) {
    // The single white masthead light, in its bracket on the fore side.
    k.box(dark, x - 2.35, 37.4, 0, 0.9, 0.08, 0.6)
    k.tube(dark, x - 2.05, 37.95, 0, 0.24, 0.12, 0.7, 12)
    k.ball(light, x - 2.05, 37.68, 0, 0.17, 0.2, 0.17)
  }
  const rail = (dx: number, s: number): XYZ => [
    x + dx,
    deckHeight(x + dx, 0) + 0.9,
    s * (beam(x + dx) - 0.35),
  ]
  for (const s of sides) {
    // Three shrouds, the after two rattled down for climbing.
    const feet = [0.6, -1.7, -3.6].map((dx) => rail(dx, s))
    for (const p of feet) k.rod(coal, p, at(hounds), 0.024)
    const on = (p: XYZ, u: number) => p.map((v, i) => v + (at(hounds)[i] - v) * u) as XYZ
    for (let i = 1; i < 60; i++) k.rod(coal, on(feet[1], i / 66), on(feet[2], i / 66), 0.009, 5)
    k.rod(coal, rail(-8.5, s), at(51.8), 0.02)
    k.rod(coal, rail(-12, s), at(59.2), 0.018)
  }
  // Forestays: a pair to the hounds, one to the cap and one to the truck.
  const stay = (dx: number, z: number, y: number, r: number) =>
    k.rod(coal, [x + dx, (x > 0 ? deckHeight(x + dx, 0) : B + 3.2) + 0.2, z], at(y), r)
  const lead = x > 0 ? 30 : 24.6
  for (const s of sides) stay(lead, s * 0.45, hounds, 0.026)
  stay(lead + 1.4, 0, 52, 0.02)
  stay(lead + 2.6, 0, 59.4, 0.018)
  if (x > 0) {
    crowsNest(k, foot)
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
    const sign = front ? 1 : -1,
      sound = split + sign * lip
    plating(r, a, b, seam)
    markings(r, front)
    portholes(k, a, b)
    weatherRails(k, a, b)
    planking(k, front ? sound : a, front ? b : sound)
    damage.push(fracture(r, split, sign))
    // Planking that lies across the seam while the ship is whole.
    const flap = new Craft()
    const slab = (y: number, thick: number) => {
      // Four of the thirteen widths of the deck beside it, so every plank runs on.
      const w = (4 * 27.6) / 13
      for (const s of sides)
        flap.box('21/4/3', (split + sound) / 2, y, s * (13.8 - w / 2), w, thick, lip, half)
    }
    for (const s of sides) flap.box('21/1/3', (split + sound) / 2, 12.08, s * 13.2, 1.7, 0.2, lip, half)
    slab(15.25, 0.2)
    slab(B - 0.09, 0.18)
    const l = Math.max(a, -82),
      h = Math.min(b, 76)
    // Each deckhouse cap extends 8 cm above the wall (including both folding
    // sections). Recess it 4 cm below the planks without moving the walk surface.
    const roofAllowance = 0.08 + 0.04
    house(k, r, folds, l, h, 12.25, levels[1] - 12.25 - roofAllowance, 27.3, 1.66)
    const left = Math.max(a, -78),
      right = Math.min(b, halfLength[1] + 0.1)
    const [soundLeft, soundRight] = front ? [sound, right] : [left, sound]
    // The sun's shadow map normally sees only the underside of a deck. Taking
    // in the edge and top as well keeps slivers of light off the beams below.
    for (const planks of ['21/13/18', '21/4/3', '21/1/3']) finish(planks).shadowSide = T.DoubleSide
    const decking = (y: number, thick: number, w: number) =>
      k.box('21/13/18', (soundLeft + soundRight) / 2, y, 0, w, thick, soundRight - soundLeft, half)
    decking(15.25, 0.2, 27.6)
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
    decking(B - 0.09, 0.18, 27.65)
    for (const s of sides) {
      for (const y of [15.35, B]) rail(k, left, right, y, s * 13.7)
      // Lifebuoys hung at the bridge wings, on the docking bridge and aft, not all
      // along the promenades.
      for (const x of [67.4, 70.8]) if (x < right && front) buoy(k, x, B + 0.71, s * 13.52, s)
      for (const x of [-72.6, -75.8]) if (x > left && !front) buoy(k, x, 16.1, s * 13.52, s)
      for (let x = left + 0.6; x < right; x += 2.42) {
        k.box(cream, x, 16.88, 13.63 * s, 0.125, 3.05, 0.18)
        // Up into the planking: any gap above the beam shows as a row of teeth.
        k.box(cream, x, 18.0575, 13.63 * s, 2.45, 0.425, 0.18)
        k.box(cream, x, 18.1, s * 11.5, 0.16, 0.34, 4.3)
        if (x > 14) {
          k.box(cream, x, 15.88, 13.65 * s, 2.43, 1.05, 0.19)
          k.box(windscreen, x, 17.18, 13.615 * s, 2.31, 1.57, 0.018)
          k.box(cream, x, 17.18, 13.614 * s, 0.053, 1.58, 0.085)
          for (const y of [16.424, 17.432, 17.932]) k.box(cream, x, y, 13.61 * s, 2.325, 0.053, 0.087)
        }
      }
      for (const x of chairStations(left, right, 1)) chair(k, x, 10.18 * s, s, 15.35)
      for (const x of chairStations(left, right, 0)) chair(k, x, 8.5 * s, s, B)
      deckLife(k, left, right, s)
      for (const x of [-69, -58, -47, -36, 28, 39, 50, 61]) {
        if (x <= a || x >= b) continue
        const g = group(r, x, B + 0.82, s * 11.68)
        if (x === 61) g.scale.setScalar(0.85)
        const crowd = group(g)
        passengers(crowd, boatId(x, s))
        crowd.visible = false
        const whole = lifeboat()
        boatPlates(whole, String(boatId(x, s)), s)
        whole.bake(g)
        // The two emergency boats were the only ones kept without a cover.
        if (x !== 61) {
          const cloth = group(g),
            sheet = new Craft()
          boatCover(sheet)
          sheet.bake(cloth)
          g.userData.cover = cloth
        }
        boats.push({ g, x, s, r })
        for (const d of [-4, 4]) {
          hoist(k, x + d, B, s * 10.05, s)
        }
        if (x !== 61) for (const d of sides) chock(k, x + d * 2.8, B, s * 11.68)
        else {
          // A padded spar on the rail for the boat to lie against, and its gripes.
          k.rod('0', [x - 3.3, B + 1.12, s * 13.86], [x + 3.3, B + 1.12, s * 13.86], 0.085, 12)
          for (const d of sides)
            k.rod(0xd9d2bf, [x + d * 1.5, B + 1.6, s * 16.25], [x + d * 1.9, B - 0.5, s * 13.85], 0.022, 6)
        }
      }
    }
    house(k, r, folds, Math.max(-72, a), Math.min(66, b), B, 3.04, 14)
    if (a <= -72) houseEnd(k)
    if (front) {
      house(k, r, folds, 66, 72.4, B, 3.14, 14, 1.4)
      // Nine windows look ahead from the navigating bridge.
      for (let i = -4; i <= 4; i++) {
        k.box(0x4d2a19, 72.42, B + 1.78, i * 1.45, 0.08, 1.46, 1.2)
        k.box(0x223341, 72.45, B + 1.78, i * 1.45, 0.08, 1.32, 1.06)
      }
      bridgeWings(k)
      for (const side of sides)
        for (const aft of [true, false]) collapsibles.push(canvasBoat(r, B, side, aft))
      domeCover(k, 32, B + 3.08)
      for (const [x, z] of foreWindlasses)
        for (const s of sides) {
          windlass(k, x, 12.18 + sheer(x), s * z)
        }
      hatch(k, 103, 12.18 + sheer(103), 0)
      for (const s of sides) {
        winch(k, 109, 12.18 + sheer(109), s * 5.15)
        winch(k, 97, 12.18 + sheer(97), s * 7.23)
        for (let j = 0; j < 20; j++) k.box('0', 78 - j * 0.268, 12.36 + j * 0.307, s * 8, 0.281, 0.16, 1.25)
        for (const d of sides) {
          k.rod(cream, [78, 12.38, s * 8 + d * 0.62], [72.8, 18.4, s * 8 + d * 0.62], 0.087)
          k.rod('20', [78, 13.34, s * 8 + d * 0.62], [72.8, 19.36, s * 8 + d * 0.62], 0.044)
          for (let i = 0; i < 6; i++)
            k.tube(cream, 78 - i * 1.04, 12.83 + i * 1.206, s * 8 + d * 0.62, 0.037, 1.06)
        }
      }
      // Framed windows look forward from the cabins of A and B deck.
      const forward = (x: number, y: number, z: number) => {
        k.box(0x4d2a19, x, y, z, 0.1, 1.2, 0.86)
        k.box(ports, x + 0.03, y, z, 0.1, 1.06, 0.72)
        k.box(0x4d2a19, x + 0.06, y + 0.18, z, 0.06, 0.05, 0.74)
      }
      for (let i = -4; i <= 4; i++) forward(halfLength[1] + 0.1, 16.9, i * 2)
      for (let i = -6; i <= 6; i++) forward(76.03, 13.95, i * 1.9)
      const bridgeRail = new Craft()
      rail(bridgeRail, -6.9, 6.9, B + 3.21, 0)
      k.merge(bridgeRail, 72.35, 0, 0, half)
      k.box(oiled, 72.58, B + 1.0, 0, 0.182, 0.09, 13.9)
      mast(k, 89)
      forecastle(k)
      for (const s of sides) {
        const label = document.createElement('canvas')
        label.width = 1024
        label.height = 176
        const ctx = label.getContext('2d')!
        ctx.fillStyle = '#e5be75'
        // Thin letters without serifs, eighteen inches high and widely spaced.
        ctx.font = '94px Arial, Helvetica, sans-serif'
        ctx.textAlign = 'center'
        for (const [i, letter] of [...'TITANIC'].entries()) ctx.fillText(letter, 512 + (i - 3) * 103, 110)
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
      propellers(k)
      steeringGear(k, deckHeight)
      k.box('21/2/2', -120, 16.7, 0, 3, 0.16, 12)
      k.box(cream, -120, 16.56, 0, 3.1, 0.14, 12.1)
      for (const d of sides) {
        const guard = new Craft()
        rail(guard, -6, 6, 0, 0)
        k.merge(guard, -120 + d * 1.45, 16.78, 0, half)
      }
      for (const z of [-5, -2, 2, 5]) k.box(cream, -120, 15, z, 0.16, 3.4, 0.2)
    }
    const gate = deckDoors(front ? 'fore' : 'stern')[0]
    const deckY = 12.18 + sheer(gate.x)
    companion(k, gate.x, deckY, front ? 1 : -1)
    // Return rails close each working deck around its companionway.
    for (const s of sides) {
      const edge = new Craft()
      const end = beam(gate.x) - 0.013
      // On the fore side a gap to starboard leads aft to the mast.
      if (front && s < 0) {
        rail(edge, 1.62, mastGate[0], 0, 0)
        rail(edge, mastGate[1], end, 0, 0)
      } else rail(edge, 1.62, end, 0, 0)
      k.merge(edge, gate.x, deckY, 0, s * half)
    }
    if (!front) {
      for (const y of [B, 15.35]) {
        const rails = new Craft()
        rail(rails, -13.68, 13.68, 0, 0)
        k.merge(rails, -77.86, y, 0, half)
      }
    }
    for (const x of funnels) if (x > a && x < b) stacks.push(stack(r, x))
    roofGear(k, B + 3.16, front ? sound + 0.3 : a, front ? b : sound - 0.3, funnels)
    const hinge = group(r, sound)
    flap.merge(trimSeam(k, split, sign))
    const folded = new Craft()
    folded.merge(flap, -sound)
    folded.bake(hinge)
    folds.push(hinge)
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
  aerial(cables)
  cables.bake(wires)
  const moveBoats = evacuation(ship, B, boats, collapsibles)
  const gather = crowd(fore, aft)
  function animate(t: number | null, frame?: ReturnType<typeof filmFrame>, board?: T.Group) {
    for (const update of damage) update(t ?? 0)
    for (const skin of folds) skin.scale.x = 1 - 0.98 * fadeAt(55, 55.6, t ?? 0)
    if (t === null || !frame || !board) {
      moveBoats(null)
      gather(null)
      return
    }
    // Gone by the cut to the shot in which the fore funnel falls.
    wires.visible = t < 48
    for (const object of [board, wires]) {
      object.rotation.copy(fore.rotation)
      object.position.set(18, 0, 0).applyQuaternion(fore.quaternion).add(fore.position)
    }
    // Each funnel has its own release time. Once down it settles beneath
    // the surface instead of remaining attached to a rising section.
    for (const [i, stack] of stacks.entries()) {
      const [at, side] = [
        [48.6, -1],
        [51, 1],
        [55.3, -1],
        [58.25, 1],
      ][i]
      const fall = i === 0 ? frame.fall : fadeAt(at, at + (i === 1 ? 2.8 : 2.09), t)
      stack.rotation.x = side * fall * 1.57
      stack.position.x = funnels[i]
      stack.position.z = side * 2.7 * (1 - Math.cos(fall * 1.57))
      stack.position.y =
        B +
        3 -
        // It tips over the edge of its casing first and only then slides off.
        (i === 0 ? 9.7 : 8.9) * fall * fall +
        2.7 * Math.sin(fall * 1.57) -
        23 * fadeAt(at + (i === 1 ? 2.2 : 1.41), at + (i === 1 ? 6.4 : 5.25), t)
      stack.rotation.y = 0
      // The fore funnel lies awash beside the bridge until the sea has found its mouth.
      if (i === 0 && t > at + 1.6) {
        const adrift = t - at - 1.6
        const low = toWorld(frame.bow, stack.position.x, stack.position.y).y
        const afloat = -0.7 + 0.25 * Math.sin(adrift * 2.3) - 7 * fadeAt(at + 3.1, at + 5.9, t)
        stack.rotation.y = 0.24 * fadeAt(0, 3, adrift)
        stack.rotation.x += 0.2 * fadeAt(at + 2.6, at + 5, t)
        stack.position.y += Math.max(0, afloat - low) * fadeAt(at + 1.6, at + 2.3, t)
      }
      // The bow drops away from under the third funnel. Hollow and torn loose, it
      // stays afloat for a moment and only then fills.
      if (i === 2 && t > at) {
        // It rolls on its own axis and fills through the open mouth.
        const adrift = Math.max(0, t - at - 1.6)
        stack.rotation.y = 0.62 * Math.sin(adrift * 1.25) * fadeAt(0, 0.8, adrift)
        stack.rotation.x -= 0.34 * fadeAt(at + 1.9, at + 4.8, t)
        const tilt = (frame.bow[1] * pi) / 180
        const low = toWorld(frame.bow, stack.position.x, stack.position.y).y
        const afloat = -0.9 + 0.3 * Math.sin(adrift * 2.1) - 5 * fadeAt(at + 2.9, at + 6.4, t)
        const lift = Math.max(0, afloat - low) * fadeAt(at + 0.7, at + 1.5, t)
        stack.position.x += Math.sin(tilt) * lift
        stack.position.y += Math.cos(tilt) * lift
      }
    }
    ship.updateMatrixWorld(true)
    moveBoats(t)
    gather(t, frame)
  }
  let last = ''
  const shown = (box: T.Box3, deck: number, side: number) => {
    const other = side > 0 ? box.max.z < -6.9 : side < 0 && box.min.z > 6.9
    const behind = other && box.min.x > -70 && box.max.x < 65 && box.max.y < B + 2.62
    return deck < 0 || (!behind && box.max.y >= levels[deck] - 0.012)
  }
  // Fittings that always come and go together may be joined.
  for (const { mesh, box } of fittings)
    mesh.userData.look = [0, 1].flatMap((deck) => [-1, 0, 1].map((side) => +shown(box, deck, side))).join('')
  function visibleDeck(deck: number, side: number) {
    const key = deck + '/' + side
    if (key === last) return
    last = key
    for (const { mesh, box } of fittings) mesh.visible = shown(box, deck, side)
    for (const { g, s } of boats) g.visible = deck < 0 || !side || side === s
  }
  // Whatever hangs directly below one of these never moves against it.
  const still = [
    ...[...boats, ...collapsibles].flatMap(({ g, r }) => [r, g, g.children[0]]),
    ...stacks.map((mount) => mount.children[0]),
    ...folds,
  ]
  return {
    ship,
    fore,
    aft,
    stacks,
    boats,
    wires,
    animate,
    collapsibles,
    visibleDeck,
    still: [...new Set(still)],
  }
}
export function weatherDeck(id: string) {
  const f = new Floor(150, 27)
  const isBoat = id === 'boat'
  f.region = [-77.75, isBoat ? 65.7 : halfLength[1] - 0.12, -13.58, 13.58]
  f.spawn = {
    // Along the row of lifeboats, with all the funnels ahead.
    x: isBoat ? -62.5 : -18,
    z: isBoat ? 8.2 : -11.8,
    yaw: -half + (isBoat ? -0.09 : 0.08),
    pitch: isBoat ? 0.06 : 0,
  }
  f.height = () => (isBoat ? B : 15.35)
  if (id === 'stern') {
    f.region = [-131, -102, -11, 11]
    f.height = deckHeight
    for (let x = -131; x < -101; x++) for (const s of sides) f.add(x + 0.5, s * (beam(x) + 6), 1, 12.3)
    for (const z of [-5, -2, 2, 5]) f.add(-120, z, 0.167, 0.215)
    for (const [x, z, w, d] of poopBlocks) f.add(x, z, w, d)
    f.spawn = { x: -111, z: 1.46, yaw: half + 0.12, pitch: 0.03 }
    return f
  }
  if (id === 'fore') {
    f.region = [77.4, 130, -11, 11]
    f.height = deckHeight
    // The rail across the deck, the companionway, the mast and its ventilators.
    for (const [a, b] of [
      [-11, -1.62],
      [1.62, mastGate[0]],
      [mastGate[1], 11],
    ])
      f.add(96, (a + b) / 2, 0.1, b - a)
    f.add(94.63, 0, 3, 3.5)
    f.add(mastX(deckHeight(89, 0)) + 0.1, 0, 0.95, 0.8)
    for (const x of [87, 93]) for (const s of sides) f.add(x, s * 5, 1.2, 1.2)
    nestFloor(f, deckHeight(89, 0))
    for (let x = 77; x < 131; x++) for (const s of sides) f.add(x + 0.5, s * (beam(x + 1) + 6), 1, 12.3)
    f.add(103, 0, 4.52, 3.61)
    for (const s of sides) {
      f.add(109, s * 5.15, 2.5, 3)
      f.add(97, s * 7.23, 2.5, 3)
    }
    for (const [x, z] of foreWindlasses) for (const s of sides) f.add(x, s * z, 1.884, 1.884)
    for (const [x, z, w, d] of foreBlocks) f.add(x, z, w, d)
    f.spawn = { x: 115, z: 0.58, yaw: half - 0.028, pitch: 0.086 }
    return f
  }
  // The dog on the port promenade keeps its place.
  if (!isBoat) {
    f.add(6.95, -12.98, 0.36, 0.42)
    // And the boy's top spins on the other side.
    f.add(4.42, 12.98, 0.3, 0.3)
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
