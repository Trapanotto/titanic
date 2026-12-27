import { berths } from './berths.ts'
import { landingRooms } from './landingRooms.ts'
import { clutter } from './clutter.ts'
import { panels, sunLid } from './ceilings.ts'
import { parlour } from './seated.ts'
import { floorLight, wallLight } from './floorLight.ts'
import { steerage } from './steerage.ts'
import { wireless } from './wireless.ts'
import { purser } from './purser.ts'
import { mail } from './mail.ts'
import { store } from './store.ts'
import * as T from 'three'
import {
  Craft,
  dayglass,
  light,
  brass,
  cream,
  dark,
  sides,
  pi,
  half,
  lit,
  group,
  release,
  type Tick,
} from './craft.ts'
import type { Place } from './catalog.ts'
import { Floor } from './walk.ts'
import { ritz } from './ritz.ts'
import { chandelier } from './furniture.ts'
import { carving, details } from './ornament.ts'
import { gym } from './gym.ts'
import { library } from './library.ts'
import { bridge } from './bridge.ts'
import { smokingRoom } from './smoking.ts'
import { lounge } from './lounge.ts'
import { writingRoom } from './writing.ts'
import { writingPassage } from './writingPassage.ts'
import { palmCourts } from './veranda.ts'
import { poolRoom } from './pool.ts'
import { baths } from './baths.ts'
import { lifts } from './lifts.ts'
import { grand } from './stair.ts'
import { stokeholdRoom } from './stokehold.ts'
import { chamber } from './stokeholds.ts'
import { engineRoom } from './engineRoom.ts'
import { overhead } from './works.ts'
import { strew } from './strew.ts'
import { fit } from './fitout.ts'
import { aperture } from './lightOpenings.ts'
import { reception } from './reception.ts'
import { racquets, racket, galleryRise } from './racquets.ts'
import { squashMatch } from './match.ts'
import { parisien } from './parisien.ts'
import { secondDining } from './secondDining.ts'
import { thirdDining } from './thirdDining.ts'
import { rooms, type Room } from './manifest.ts'
import { company } from './company.ts'
import { dining } from './dining.ts'
const elegant = [
  'writing',
  'lounge',
  'smoking',
  'veranda',
  'restaurant',
  'paris',
  'library',
  'cabin',
  'dining',
  'reception',
  'stairs',
  'second',
  'purser',
]
const service = ['road', 'engine', 'boilers', 'steerage', 'mail', 'store', 'berths', 'third']
const picture = '12'
function enclosure(k: Craft, p: Place) {
  const { id, width, length, height: H } = p,
    W = width / 2,
    L = length / 2
  const rich = elegant.includes(id),
    tech = id === 'engine' || id === 'boilers'
  const white = ['paris', 'cabin', 'purser'].includes(id)
  const wall = rich ? (white ? '3' : '2') : tech ? '15/1/6' : id === 'squash' ? 0xece2cf : cream
  const trim = rich ? (white ? cream : '0') : tech ? dark : 0x72695d
  const tile = tech ? '15' : !rich || id === 'paris' ? '10' : id === 'cabin' ? '9' : '8'
  const ux = Math.max(1, Math.round(W * 1.25)),
    uz = Math.round(L * 1.25)
  k.box(tile + '/' + ux + '/' + uz, 0, -0.095, 0, width, 0.19, length)
  k.box(rich ? panels(width, length) : tech ? dark : cream, 0, H + 0.1, 0, width, 0.2, length)
  for (const side of sides)
    for (const end of [false, true]) {
      if (id === 'squash' && end && side === 1) continue
      const a = new Craft(),
        span = end ? width : length,
        steps = Math.max(2, Math.round(span / (rich ? 1.56 : 1.87))),
        dx = span / steps
      const windows =
        !end &&
        !service.includes(id) &&
        !['cabin', 'squash', 'wireless'].includes(id) &&
        (side === -1 || W > 6)
      for (let i = 0; i < steps; i++) {
        const x = (i + 0.5) * dx - span / 2
        const cabinPort = id === 'cabin' && end && side < 0
        if (cabinPort) {
          if (i === 0) a.put(aperture(width, H, 1.64 - H / 2, 0.293), wall, [0, H / 2, -0.08], [1, 1, 0.16])
        } else a.box(wall, x, H * 0.5, -0.08, dx + 0.001, H, 0.16)
        if (rich && (!cabinPort || Math.abs(x - dx / 2) > 0.34))
          a.box(trim, x - dx / 2, H * 0.5, 0.03, 0.099, H, 0.14)
        if (windows && (i % 2 === 0 || id === 'paris')) {
          const h = H * 0.48,
            w = dx * 0.756,
            y = H * 0.578
          a.box('0', x, y, 0.04, w + 0.119, h + 0.15, 0.1)
          a.box(dayglass, x, y, 0.101, w, h, 0.04)
          a.box(trim, x, y, 0.134, 0.041, h, 0.046)
          a.box(trim, x, y + 0.184, 0.134, w, 0.047, 0.044)
          a.box(trim, x, y - h / 2 - 0.088, 0.108, w + 0.246, 0.099, 0.265)
          if (rich && id !== 'paris')
            for (const s of sides)
              for (let j = 0; j < 4; j++)
                a.tube(
                  0x923b27,
                  x + s * (w * 0.5 + 0.065 - j * 0.052),
                  y,
                  0.198 + (j % 2) * 0.05,
                  0.057,
                  h + 0.35,
                  0.91,
                  9,
                )
        } else if (id === 'road' && i % 2 === 0) {
          a.box(0x657064, x, 1, 0.018, 0.89, 2, 0.065)
          a.box(cream, x, 1.04, 0.062, 0.784, 1.88, 0.041)
          a.tube(dark, x, 1.6, 0.1, 0.146, 0.064, 1, 18, 0, half)
          a.ball(brass, x + 0.314, 0.979, 0.15, 0.041)
        } else if (rich && id !== 'cabin' && i % 3 === 1 && (!end || Math.abs(x) > 1.3)) {
          a.box(brass, x, 1.68, 0.157, 0.073, 0.388, 0.21)
          for (const s of sides) a.ball(light, x + s * 0.109, 1.835, 0.234, 0.077, 0.138, 0.077)
        }
        if (id === 'paris' && !windows)
          for (let j = 0; j < 7; j++) a.box(0x63815e, x + (j - 3) * 0.201, 1.29, 0.109, 0.038, 2.528, 0.042)
      }
      for (const h of [0.111, H - 0.116]) a.box(trim, 0, h, 0.068, span, 0.199, 0.171)
      if (rich) {
        for (const h of [0.281, 0.815, 0.89, H - 0.28, H - 0.364])
          a.box(h === 0.89 ? brass : trim, 0, h, 0.057, span, 0.047, 0.128)
        if (end && side < 0 && id !== 'cabin') {
          a.box('1', 0, 1.79, 0.151, 2.01, 1.45, 0.144)
          a.box(picture, 0, 1.79, 0.237, 1.848, 1.319, 0.035)
        }
      }
      if (end && side > 0) {
        for (const s of sides) {
          a.box(rich ? '1' : 0x5c5950, s * 0.451, 1.083, 0.149, 0.89, 2.16, 0.136)
          a.box(rich ? '2' : '0', s * 0.451, 1.108, 0.228, 0.746, 1.916, 0.052)
          a.ball(brass, s * 0.103, 0.996, 0.316, 0.046)
        }
      }
      k.merge(a, end ? 0 : side * W, 0, end ? side * L : 0, end ? (side > 0 ? pi : 0) : -side * half)
    }
  if (service.includes(id) || id === 'wireless') overhead(k, H, W, L)
  if (rich && id !== 'cabin') {
    const count = Math.ceil(L / 2.35),
      nx = Math.ceil(W / 2.54)
    for (let i = 0; i < count; i++)
      for (let j = 0; j < nx; j++) {
        const x = ((j + 0.5) * width) / nx - W,
          z = ((i + 0.5) * length) / count - L
        chandelier(k, x, H, z, H < 3 ? 0.72 : 0.94)
      }
  }
}
// Set by tests/spots.mjs, which looks for free places without the small things.
let spotting = false
export const spot = (on: boolean) => (spotting = on)
export function interior(
  root: T.Group,
  p: Place,
  ticks: Tick[],
  compartment?: Room,
  mode: 'scene' | 'plan' = 'scene',
) {
  const { id, height: H, width, length } = p,
    W = width / 2,
    L = length / 2,
    k = new Craft(),
    f = new Floor(width - 0.45, length - 0.54)
  const who = company(root, ticks, undefined, id === 'stairs' ? undefined : f)
  f.spawn.z = Math.max(0.52, L - 1.12)
  const completeRoom = [
    'berths',
    'steerage',
    'wireless',
    'purser',
    'mail',
    'store',
    'restaurant',
    'paris',
    'second',
    'third',
    'engine',
    'boilers',
    'bridge',
    'library',
    'gym',
    'dining',
    'reception',
    'pool',
    'bath',
    'veranda',
    'writing',
    'lounge',
    'smoking',
  ].includes(id)
  if (id !== 'stairs' && !completeRoom) {
    enclosure(k, p)
    details(k, id, W, L, H)
  }
  switch (id) {
    case 'stairs':
      grand(k, f, W, L, H, root)
      root.userData.lifts = lifts(root, k)
      carving(k, root, ticks)
      who(-3.33, 3.51, 'lady', 1.38)
      who(-2.44, 3.61, 'guest', -1.78)
      who(1.82, -3.49, 'steward', -0.6, 0, 1.665)
      landingRooms(k, f, who)
      break
    case 'bridge':
      bridge(k, f, root, ticks, p)
      break
    case 'berths':
      berths(k, f, root, ticks, p)
      break
    case 'steerage':
      steerage(k, f, root, ticks, p)
      break
    case 'wireless':
      wireless(k, f, root, ticks, p)
      break
    case 'purser':
      purser(k, f, root, ticks, p)
      break
    case 'mail':
      mail(k, f, root, ticks, p, mode === 'plan')
      f.region[2] = -3 * L + 0.095
      break
    case 'store':
      store(k, f, root, ticks, p)
      break
    case 'gym':
      gym(k, f, root, ticks, p)
      break
    case 'reception':
      reception(k, f, root, ticks, p)
      break
    case 'writing':
      writingRoom(k, f, root, ticks, p)
      writingPassage(k, f, root)
      break
    case 'lounge':
      lounge(k, f, root, ticks, p)
      break
    case 'library':
      library(k, f, root, ticks, p)
      break
    case 'smoking':
      smokingRoom(k, f, root, ticks, p)
      break
    case 'veranda':
      palmCourts(k, f, root, ticks, p)
      break
    case 'paris':
      parisien(k, f, root, ticks, p)
      break
    case 'cabin': {
      const c = rooms.find((r) => r.target === 'cabin')!
      let suite: T.Group | undefined
      root.userData.refresh = () => {
        const a = new Craft(),
          first = !suite
        if (suite) release(suite)
        suite = group(root, 0, 0, L)
        fit(
          { ...c, w: width, kind: 'class1' },
          a,
          true,
          (x, z, w, h) => {
            if (first) f.add(x, z + L, w, h)
          },
          root.userData.tap,
          root.userData.berth,
        )
        strew({ ...c, w: width, kind: 'class1' }, a)
        f.seats = a.seats.map((v) => ({ ...v, z: v.z + L }))
        a.bake(suite)
      }
      root.userData.refresh()
      f.spawn.z = L - 1.93
      f.spawn.pitch = -0.16
      break
    }
    case 'dining':
      dining(k, f, root, ticks, p)
      break
    case 'restaurant':
      ritz(k, f, root, ticks, p, mode)
      break
    case 'second':
      secondDining(k, f, root, ticks, p)
      break
    case 'third':
      thirdDining(k, f, root, ticks, p)
      break
    case 'road':
      for (let j = -L + 7; j < L - 12; j += 18) who(0.541, j, j > 0 ? 'worker' : 'steward', 0, 4)
      break
    case 'pool':
      poolRoom(k, f, root, ticks, p)
      who(3.24, -4.35, 'steward', -0.6)
      who(-1.52, -5.72, 'guest', 0.9)
      who(-0.72, -5.62, 'guest', -0.95)
      break
    case 'bath':
      baths(k, f, root, ticks, p)
      break
    case 'squash':
      racquets(k, f, W, L, H)
      squashMatch(root, ticks, racket(), W, L)
      who(1.78, L + 0.42, 'guest', pi - 0.14, 0, galleryRise)
      who(1.12, L + 0.4, 'lady', pi + 0.2, 0, galleryRise)
      wallLight(root, W, L, H)
      floorLight(
        root,
        f,
        W,
        L,
        sides.flatMap((a) => sides.map((b) => [a * W * 0.46, b * L * 0.5, 2.1] as const)),
        { dusk: 0.6, peak: 1.3 },
      )
      break
    case 'engine':
      engineRoom(k, f, root, ticks, p)
      break
    case 'boilers':
      stokeholdRoom(k, f, root, ticks, chamber(compartment))
      break
  }
  // Plans share the full collision layout. Occupied seats, decorations,
  // lighting and instanced meshes are only needed when entering the room.
  f.seats.push(...k.seats)
  if (!f.clear(f.spawn.x, f.spawn.z)) throw Error('Einstieg versperrt · ' + p.title)
  if (mode === 'plan') return f
  if (!spotting) clutter(id, k)
  k.bake(root)
  // Rooms lit through a skylight must stay open above.
  if (!['stairs', 'wireless', 'engine', 'boilers', 'squash'].includes(id))
    sunLid(root, 0, H + 0.2, 0, width + 0.2, length + 0.2)
  parlour(id, root, f.seats, ticks, f.spawn)
  const rich = elegant.includes(id)
  const y = Math.min(H - 0.62, 3.76)
  if (!completeRoom)
    for (const a of sides)
      for (const b of sides)
        lit(
          root,
          a * W * 0.46,
          y,
          b * Math.min(4, L * 0.53),
          Math.min(rich ? 6 : 4, W * L * 0.466),
          9,
          rich ? 0xffca88 : 0xffdfa6,
        )
  if (id === 'stairs') {
    lit(root, 0, 4.38, -2, 16, 11)
    for (const y of [-1.05, -4.24, -7.41, -10.12, -13.04]) lit(root, 0, y, 2.2, 11, 6)
  }
  return f
}
