import * as T from 'three'
import {
  Craft,
  dayglass,
  light,
  brass,
  red,
  coal,
  cream,
  linen,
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
import { table, palm, bed, desk, chandelier } from './furniture.ts'
import { carving, details } from './ornament.ts'
import { portal } from './foyer.ts'
import { lifts } from './lifts.ts'
import { grand } from './stair.ts'
import { machinery, bridge, overhead } from './works.ts'
import { fit } from './fitout.ts'
import { reception } from './reception.ts'
import { racquets } from './racquets.ts'
import { luggage } from './joinery.ts'
import { rooms } from './manifest.ts'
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
  'bath',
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
    tech = id === 'engine' || id === 'boilers',
    bath = id === 'bath',
    stairs = id === 'stairs'
  const white = ['dining', 'writing', 'veranda', 'paris', 'cabin', 'reception', 'purser'].includes(id)
  const wall = bath
    ? '7'
    : rich
      ? white
        ? '3'
        : id === 'smoking'
          ? '1'
          : '2'
      : tech
        ? '15/1/6'
        : id === 'squash'
          ? 0xece2cf
          : cream
  const trim = rich ? (white ? cream : '0') : tech ? dark : 0x72695d
  const tile =
    stairs || id === 'pool' || bath
      ? '11'
      : tech
        ? '15'
        : !rich || ['veranda', 'paris'].includes(id)
          ? '10'
          : ['library', 'lounge', 'cabin', 'writing'].includes(id)
            ? '9'
            : '8'
  const ux = Math.max(1, Math.round(W * 1.25)),
    uz = Math.round(L * 1.25)
  k.box(tile + '/' + ux + '/' + uz, 0, -0.095, 0, width, 0.19, length)
  if (!stairs)
    k.box(
      rich && !bath ? '14/' + Math.ceil(W / 1.3) + '/' + Math.ceil(L / 1.3) : bath ? red : tech ? dark : cream,
      0,
      H + 0.1,
      0,
      width,
      0.2,
      length,
    )
  for (const side of sides)
    for (const end of [false, true]) {
      if (id === 'squash' && end && side === 1) continue
      const a = new Craft(),
        span = end ? width : length,
        steps = id === 'gym' && !end ? 8 : Math.max(2, Math.round(span / (rich ? 1.56 : 1.87))),
        dx = span / steps
      const windows =
        !end &&
        !service.includes(id) &&
        !['cabin', 'squash', 'stairs', 'bath', 'bridge', 'wireless', 'pool'].includes(id) &&
        (side === -1 || W > 6)
      for (let i = 0; i < steps; i++) {
        const x = (i + 0.5) * dx - span / 2
        a.box(wall, x, H * 0.5, -0.08, dx + 0.001, H, 0.16)
        if (rich) a.box(trim, x - dx / 2, H * 0.5, 0.03, 0.099, H, 0.14)
        if (
          (id === 'bridge' && end && side < 0) ||
          (windows && (i % 2 === 0 || ['gym', 'paris', 'veranda'].includes(id)))
        ) {
          const h = H * 0.48,
            w = dx * 0.756,
            y = H * 0.578
          a.box('0', x, y, 0.04, w + 0.119, h + 0.15, 0.1)
          a.box(id === 'smoking' ? '5' : dayglass, x, y, 0.101, w, h, 0.04)
          a.box(trim, x, y, 0.134, 0.041, h, 0.046)
          a.box(trim, x, y + 0.184, 0.134, w, 0.047, 0.044)
          a.box(trim, x, y - h / 2 - 0.088, 0.108, w + 0.246, 0.099, 0.265)
          if (rich && !['smoking', 'veranda', 'paris'].includes(id))
            for (const s of sides)
              for (let j = 0; j < 4; j++)
                a.tube(
                  id === 'writing' ? 0xaab6a3 : 0x923b27,
                  x + s * (w * 0.5 + 0.065 - j * 0.052),
                  y,
                  0.198 + (j % 2) * 0.05,
                  0.057,
                  h + 0.35,
                  0.91,
                  9,
                )
        } else if (id === 'library' && !end) {
          a.box('13', x, 1.27, 0.089, dx - 0.097, 2.4, 0.189)
        } else if (id === 'road' && i % 2 === 0) {
          a.box(0x657064, x, 1, 0.018, 0.89, 2, 0.065)
          a.box(cream, x, 1.04, 0.062, 0.784, 1.88, 0.041)
          a.tube(dark, x, 1.6, 0.1, 0.146, 0.064, 1, 18, 0, half)
          a.ball(brass, x + 0.314, 0.979, 0.15, 0.041)
        } else if (rich && id !== 'cabin' && i % 3 === 1 && !stairs && (!end || Math.abs(x) > 1.3)) {
          a.box(brass, x, 1.68, 0.157, 0.073, 0.388, 0.21)
          for (const s of sides) a.ball(light, x + s * 0.109, 1.835, 0.234, 0.077, 0.138, 0.077)
        }
        if (['veranda', 'paris'].includes(id) && !windows)
          for (let j = 0; j < 7; j++) a.box(0x63815e, x + (j - 3) * 0.201, 1.29, 0.109, 0.038, 2.528, 0.042)
      }
      for (const h of [0.111, H - 0.116]) a.box(trim, 0, h, 0.068, span, 0.199, 0.171)
      if (rich) {
        for (const h of [0.281, 0.815, 0.89, H - 0.28, H - 0.364])
          a.box(h === 0.89 ? brass : trim, 0, h, 0.057, span, 0.047, 0.128)
        if (end && side < 0 && !stairs && !bath && id !== 'cabin') {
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
  if (id === 'pool' || id === 'bath') {
    const entrance = new Craft()
    portal(entrance, 0, 0, -0.245, 'STAIRCASE')
    k.merge(entrance, 0, 0, -L, pi)
  }
  if (service.includes(id) || ['gym', 'pool', 'wireless', 'bridge'].includes(id)) overhead(k, H, W, L)
  if (rich && !stairs && id !== 'cabin') {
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
export function interior(root: T.Group, p: Place, ticks: Tick[]) {
  const { id, height: H, width, length } = p,
    W = width / 2,
    L = length / 2,
    k = new Craft(),
    f = new Floor(width - 0.45, length - 0.54)
  const who = company(root, ticks, undefined, id === 'stairs' ? undefined : f)
  f.spawn.z = Math.max(0.52, L - 1.12)
  const saloon = id === 'dining' || id === 'reception'
  if (id !== 'stairs' && !saloon) {
    enclosure(k, p)
    details(k, id, W, L, H)
  }
  const plant = (x: number, z: number) => {
    palm(k, x, z)
    f.add(x, z, 0.72, 0.72)
  }
  const writing = (x: number, z: number) => {
    desk(k, x, z)
    f.add(x, z + 0.32, 1.77, 1.45)
  }
  const grid = (radius: number, chairs: number, dx: number, dz: number) => {
    for (const s of sides)
      for (let x = dx * 0.585; x < W - radius - 0.9; x += dx) {
        for (let z = -L + dz * 0.56; z < L - radius - 0.88; z += dz) {
          table(k, x * s, z, radius, chairs, id)
          f.add(x * s, z, 2 * radius + 1.15, 2 * radius + 1.15)
        }
      }
  }
  switch (id) {
    case 'stairs':
      grand(k, f, W, L, H)
      root.userData.lifts = lifts(root, k)
      carving(k, root, ticks)
      who(-3.33, 3.51, 'lady', 1.38)
      who(-2.44, 3.61, 'guest', -1.78)
      who(1.82, -3.49, 'steward', -0.6, 0, 1.665)
      break
    case 'bridge':
      bridge(k, f, root, ticks)
      who(3.74, 0.418, 'officer', pi + 0.34)
      who(-5.74, 0.194, 'officer', half, 2.14)
      break
    case 'wireless':
      writing(0, -L + 0.574)
      for (let j = -1; j < 2; j++) {
        k.box('1', j * 0.537, 1.12, -L + 0.348, 0.48, 0.58, 0.34)
        k.tube(brass, j * 0.537, 1.19, -L + 0.541, 0.163, 0.066, 1, 20, 0, half)
        k.tube(cream, j * 0.537, 1.19, -L + 0.578, 0.134, 0.024, 1, 20, 0, half)
        k.rod(dark, [j * 0.537, 1.13, -L + 0.6], [j * 0.537 + 0.071, 1.263, -L + 0.6], 0.008)
      }
      for (let j = 0; j < 4; j++) {
        k.rod(coal, [-1 + j * 0.21, 1.45, -L + 0.258], [-1 + j * 0.21, H, -L + 0.23], 0.011)
        k.tube(brass, -1 + j * 0.21, 1.705, -L + 0.253, 0.039, 0.43)
      }
      who(1.16, -0.617, 'officer', -2.68)
      break
    case 'gym':
      for (let i = 0; i < 5; i++) {
        const z = -L + 1.55 + i * 2.5
        for (const a of sides) k.ring(dark, 1.586, 0.464, z + a * 0.534, 0.382, 0.037, 0, half)
        k.rod('0', [1.586, 0.465, z - 0.534], [1.586, 1.064, z + 0.219], 0.047)
        k.rod(dark, [1.586, 1.064, z + 0.219], [1.586, 0.465, z + 0.534], 0.037)
        k.box('1', 1.586, 1.1, z + 0.185, 0.3, 0.097, 0.314)
        k.rod(brass, [1.586, 0.465, z - 0.534], [1.586, 1.186, z - 0.437], 0.034)
        k.box('0', 1.586, 1.181, z - 0.437, 0.595, 0.068, 0.069)
        k.box('0', 1.586, 0.041, z, 0.48, 0.08, 1.67)
        k.box('0', -1.65, 0.177, z, 0.537, 0.34, 1.82)
        k.ball(0x7c4133, -1.65, 0.778, z, 0.329, 0.481, 0.654)
        k.rod('1', [-1.65, 1, z - 0.508], [-1.65, 1.48, z - 0.705], 0.139)
        k.ball('1', -1.65, 1.471, z - 0.779, 0.131, 0.128, 0.226)
        for (const s of sides) f.add(1.6 * s, z, 0.8, 1.94)
      }
      who(-0.49, -2.25, 'steward', 0.33)
      break
    case 'reception':
      reception(k, f, root, ticks, p)
      break
    case 'writing':
    case 'library':
    case 'lounge':
    case 'smoking':
      grid(0.548, 4, 4.3, 4.1)
      for (const s of sides) plant(s * (W - 0.79), -L + 0.99)
      if (id === 'writing') writing(0, -L + 0.684)
      if (id === 'smoking' || id === 'lounge') {
        k.box('1', 0, 0.612, -L + 0.353, 2.182, 1.21, 0.63)
        k.box(coal, 0, 0.446, -L + 0.69, 1.418, 0.89, 0.065)
        k.box('0', 0, 1.19, -L + 0.45, 2.47, 0.146, 0.895)
        for (let j = -3; j <= 3; j++)
          k.ball(
            j % 2 ? 0xea522a : light,
            0.147 * j,
            0.157,
            -L + 0.744,
            0.065,
            0.164 + 0.065 * Math.sin(j * 45),
            0.062,
          )
        f.add(0, -L + 0.42, 2.43, 0.87)
      }
      who(-0.613, -L * 0.3, 'guest', 1.29)
      who(0.368, -L * 0.32, id === 'smoking' ? 'guest' : 'lady', -1.29)
      who(0.32, -L * 0.74, 'steward', half, W * 0.4)
      break
    case 'veranda':
    case 'paris':
      if (id === 'veranda') grid(0.49, 3, 3.26, 3.21)
      else
        for (let z = -L + 1.8; z < L - 1; z += 2.56) {
          table(k, -0.773, z, 0.437, 2, id)
          f.add(-0.89, z, 1.65, 1.77)
        }
      if (id === 'paris') f.spawn.x = 0.68
      for (const s of sides) plant(s * (W - 0.74), -L + 0.79)
      who(0.467, -2.87, 'lady', 0.87)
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
        f.seats = a.seats.map((v) => ({ ...v, z: v.z + L }))
        a.bake(suite)
      }
      root.userData.refresh()
      // Stow trunks in the narrow bays between desk and lining.
      for (const sign of sides) {
        const x = sign * (W - 0.432)
        luggage(k, x, -L + 0.574, 0.028, sign === 1)
        f.add(x, -L + 0.574, 0.643, 0.41)
      }
      f.spawn.z = L - 0.62
      f.spawn.pitch = -0.197
      break
    }
    case 'steerage':
    case 'berths':
      for (const s of sides) {
        const x = s * (W - 0.602)
        for (let z = -L + 1.3; z < L - 0.88; z += 2.6) {
          bed(k, x, z, true)
          f.add(x, z, 0.966, 2.024)
        }
      }
      break
    case 'purser': {
      // Leave a working passage round the end of the counter.
      const centre = -0.514
      k.box('2/4/1', centre, 0.548, -0.54, width * 0.78, 1.1, 0.749)
      k.box('1', centre, 1.104, -0.54, width * 0.79, 0.087, 0.838)
      f.add(centre, -0.54, width * 0.8, 0.91)
      for (let i = -4; i < 5; i++) {
        k.box(brass, centre + i * 0.621, 1.87, -0.55, 0.042, 1.53, 0.042)
        k.box(cream, centre + i * 0.592, 1.167, -0.461, 0.25, 0.038, 0.16, i * 0.49)
      }
      writing(0.151, -L + 0.684)
      who(-0.88, -1.56, 'steward', 0.36)
      who(0.93, 0.4, 'guest', pi)
      break
    }
    case 'dining':
      dining(k, f, root, ticks, p)
      break
    case 'restaurant':
    case 'second':
    case 'third':
      grid(id === 'restaurant' ? 0.625 : 0.761, id === 'third' ? 4 : 6, id === 'second' ? 3.885 : 3.633, 3.47)
      for (const s of sides)
        for (let z = -L + 3.63; z < L - 1; z += 6.94) {
          k.tube(cream, s * 3.87, H / 2, z, 0.147, H)
          k.tube(brass, s * 3.87, H - 0.239, z, 0.167, 0.321, 1.81)
          f.add(s * 3.87, z, 0.38, 0.38)
        }
      who(0.397, 0, 'steward', 0, L * 0.69)
      who(-0.528, -L * 0.46, 'guest', 0.6)
      who(0.61, -L * 0.37, 'lady', -1.84)
      break
    case 'road':
      for (let j = -L + 7; j < L - 12; j += 18) who(0.541, j, j > 0 ? 'worker' : 'steward', 0, 4)
      break
    case 'pool': {
      const w = 4.2672,
        d = 9.144
      f.add(0, 0, w, d)
      f.spawn.z = L - 0.94
      f.spawn.pitch = -0.23
      const water = group(root, 0, 0.048, 0),
        a = new Craft()
      a.box(0x21869c, 0, 0, 0, w, 0.067, d)
      for (let j = 0; j < 160; j++)
        a.box(
          0x72bcc4,
          1.93 * Math.sin(19 * j),
          0.039,
          -d / 2 + (d * (j + 0.5)) / 160,
          0.22 + 0.2 * Math.cos(j),
          0.006,
          0.017,
          j * 0.01,
        )
      a.bake(water)
      ticks.push((t) => (water.position.y = 0.059 + 0.021 * Math.sin(t * 1.82)))
      for (const s of sides) {
        k.box(cream, 0, 0.124, (s * d) / 2, w + 0.34, 0.247, 0.235)
        k.box(cream, (s * w) / 2, 0.124, 0, 0.235, 0.247, d)
        k.ring(brass, s * 0.41, 0.438, d / 2, 0.309, 0.034, 0, half)
        for (let z = -4; z <= 4; z += 1.25) {
          k.tube(cream, s * 2.83, 1.42, z, 0.069, 2.84)
          f.add(s * 2.83, z, 0.155, 0.155)
        }
      }
      break
    }
    case 'bath':
      for (const s of sides)
        for (let j = 0; j < 3; j++) {
          const z = -3.46 + 3.36 * j,
            x = s * 2.17
          k.box('0', x, 0.202, z, 0.92, 0.404, 2.14)
          k.box(red, x, 0.449, z, 0.92, 0.153, 2.17)
          k.ball('8', x, 0.62, z - 0.86, 0.427, 0.195, 0.22)
          f.add(x, z, 1, 2.26)
          k.tube('0', x, 0.286, z + 1.51, 0.273, 0.569, 1, 8)
          k.tube(brass, x, 0.577, z + 1.51, 0.342, 0.034, 1, 8)
          f.add(x, z + 1.51, 0.68, 0.68)
        }
      break
    case 'squash':
      racquets(k, f, W, L, H)
      break
    case 'mail':
    case 'store':
      if (id === 'mail') writing(0, -L + 0.757)
      for (const s of sides)
        for (let z = -L + 0.974; z < L - 0.6; z += 1.284) {
          const x = s * (W - 1.023)
          for (let j = 0; j < (id === 'mail' ? 3 : 2 + Math.sin(11 * z)); j++) {
            const y = 0.341 + 0.69 * j
            k.box('0', x, y, z, 1.203, 0.682, 1.22)
            for (const d of sides) k.box(dark, x, y, z + d * 0.454, 1.217, 0.688, 0.062)
            k.box(linen, x - s * 0.614, y, z, 0.026, 0.215, 0.364)
          }
          f.add(x, z, 1.24, 1.24)
        }
      who(0.66, -0.926, 'worker', -0.638)
      break
    case 'engine':
    case 'boilers':
      machinery(root, k, f, ticks, id, W, L, H)
      who(-1.066, -1.21, 'worker', -1.419)
      who(0.948, -L * 0.676, 'worker', 1.467)
      break
  }
  k.bake(root)
  f.seats.push(...k.seats)
  const rich = elegant.includes(id)
  const y = Math.min(H - 0.62, 3.76)
  if (!saloon)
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
  if (!f.clear(f.spawn.x, f.spawn.z)) throw Error('Einstieg versperrt · ' + p.title)
  return f
}
