import { crystal } from './crystal.ts'
import { Craft, pi, rng } from './craft.ts'
import type { Matrix4 } from 'three'
import { props } from './clutterProps.ts'
import { unpackRoom, type RoomSpots } from './spotColumns.ts'
import spots from './clutterSpots.json' with { type: 'json' }

// Somebody was here a moment ago: small things lie where hands leave them, thick
// on one table and none at all on the next. The places come from tests/spots.mjs,
// which looks down on the finished room and finds what is flat and free.
type Name = keyof typeof props
// Room each thing needs around it, in metres.
const size: Record<string, number> = {
  tea: 0.09,
  wine: 0.09,
  whisky: 0.09,
  mug: 0.09,
  handkerchief: 0.09,
  crumbs: 0.09,
  spectacles: 0.09,
  ashtray: 0.09,
  pipe: 0.14,
  book: 0.14,
  binoculars: 0.14,
  cake: 0.14,
  fruit: 0.14,
  napkin: 0.14,
  letters: 0.14,
  postcards: 0.14,
  gloves: 0.14,
  glovesDark: 0.14,
  winePair: 0.14,
  whiskyPair: 0.14,
  bag: 0.14,
  rag: 0.14,
  oilcan: 0.14,
  parcel: 0.14,
  petals: 0.14,
  menu: 0.09,
  coins: 0.09,
  keys: 0.09,
}
// What belongs together lies together: one owner, one occupation.
const reader = 'news spectacles tea crumbs handkerchief',
  novel = 'bookOpen book tea spectacles cake',
  caller = 'teaPair cake gloves handkerchief crumbs postcards',
  writer = 'letter letters postcards spectacles tea',
  smoker = 'ashtray whisky pipe news glovesDark',
  players = 'cards whiskyPair ashtray',
  drinker = 'ashtray whiskyPair news pipe',
  needle = 'knitting tea spectacles handkerchief'
const owners: Record<string, string[]> = {
  lounge: [caller, reader, novel, caller, 'cards teaPair fan'],
  library: [novel, writer, reader, needle],
  writing: [writer, novel, writer, caller],
  reception: [caller, reader, 'winePair fan gloves', novel],
  smoking: [smoker, players, drinker, smoker],
  veranda: [caller, 'whisky ashtray news boater', novel, 'fruit tea postcards'],
}
type Menu = {
  // On tables and shelves, on the seats of chairs, on the floor beside them.
  top?: string
  seat?: string
  floor?: string
  // Standing against the wall.
  wall?: string
  // How many tables, chairs and corners carry something.
  share: [number, number, number]
  low?: number
  high?: number
}
const parlour =
    'news news book books bookOpen tea teaPair cake letter postcards spectacles gloves glovesDark handkerchief crumbs',
  sitting = 'news gloves bag book hatBlue fan'
const menus: Record<string, Menu> = {
  lounge: {
    high: 0.82,
    wall: 'fern flowerStand lampStand coatStand paperRack ashStand basket',
    top: parlour + ' cards fan petals',
    seat: sitting,
    share: [0.75, 0.24, 0],
  },
  writing: {
    high: 0.82,
    wall: 'fern lampStand flowerStand basket basket umbrellaStand coatStand',
    top: 'letter letters postcards book tea spectacles gloves handkerchief crumbs bookOpen',
    seat: sitting,
    share: [0.75, 0.24, 0],
  },
  library: {
    high: 0.82,
    wall: 'lampStand fern readingStand paperRack basket umbrellaStand',
    top: parlour + ' knitting cards',
    seat: 'news book cap knitting bag',
    share: [0.75, 0.26, 0],
  },
  smoking: {
    wall: 'lampStand fern readingStand coatStand ashStand paperRack umbrellaStand ashStand',
    top: 'ashtray ashtray whisky whiskyPair whisky cards pipe news news glovesDark book',
    seat: 'news bowler glovesDark',
    share: [0.83, 0.24, 0],
  },
  veranda: {
    wall: 'flowerStand umbrellaStand paperRack ashStand',
    top: 'tea teaPair cake fruit news gloves crumbs postcards whisky',
    seat: 'boater hatRose bag news',
    share: [0.83, 0.28, 0],
  },
  paris: {
    wall: 'flowerStand umbrellaStand paperRack ashStand',
    top: 'cake teaPair tea crumbs napkin fruit gloves winePair',
    seat: 'boater hatRose bag news',
    share: [0.75, 0.32, 0],
  },
  reception: {
    high: 0.82,
    wall: 'fern flowerStand lampStand coatStand umbrellaStand paperRack ashStand',
    top: parlour,
    seat: sitting,
    share: [0.75, 0.26, 0],
  },
  dining: {
    wall: 'fern flowerStand coatStand umbrellaStand',
    top: 'menu napkin wine winePair crumbs fruit cake gloves',
    seat: 'bag napkin gloves',
    share: [0.65, 0.12, 0],
    low: 0.66,
  },
  restaurant: {
    wall: 'flowerStand fern lampStand coatStand umbrellaStand ashStand',
    top: 'menu wine winePair crumbs napkin menu fruit fan gloves cake',
    seat: 'bag napkin gloves',
    floor: 'napkin',
    share: [0.8, 0.16, 0],
    low: 0.66,
  },
  second: {
    wall: 'fern flowerStand coatStand umbrellaStand',
    top: 'napkin crumbs tea fruit wine spectacles',
    seat: 'bag napkin cap',
    floor: 'napkin',
    share: [0.45, 0.12, 0],
    low: 0.66,
  },
  third: {
    wall: 'broomLeft fireBuckets coatStand basket',
    top: 'mug mug crumbs fruit napkin cap lunch handkerchief',
    seat: 'cap',
    floor: 'napkin',
    share: [0.52, 0.16, 0.05],
    low: 0.62,
  },
  steerage: {
    top: 'mug cards news lunch knitting cap crumbs pipe',
    seat: 'cap knitting news',
    floor: 'suitcase valise boots blocks toyBall',
    share: [0.75, 0.36, 0.4],
  },
  berths: {
    top: 'mug letter book pipe news handkerchief spectacles',
    seat: 'coat cap news',
    floor: 'boots shoes suitcase valise slippers',
    share: [0.68, 0.4, 0.5],
  },
  bridge: { top: 'binoculars mug glovesDark letter', floor: 'boots', share: [0.6, 0, 0.06] },
  wireless: {
    wall: 'basket coatStand',
    top: 'mug letters news pipe crumbs handkerchief',
    seat: 'coat',
    floor: 'loosePage valise',
    share: [0.75, 0.4, 0.5],
  },
  purser: {
    wall: 'fern luggage umbrellaStand basket hatbox',
    top: 'ledger coins letters keys parcel spectacles tea postcards',
    seat: 'coat',
    floor: 'suitcase valise hatbox',
    share: [0.6, 0.4, 0.36],
  },
  mail: {
    wall: 'fireBuckets broomLeft crate parcel basket',
    top: 'bundle letters parcel mug spectacles ledger postcards',
    floor: 'slips parcel loosePage crate',
    share: [0.6, 0, 0.32],
  },
  store: {
    wall: 'broomLeft fireBuckets crate bucket mop',
    top: 'rag mug letter fruit parcel',
    floor: 'crate bucket parcel mop',
    share: [0.38, 0, 0.28],
  },
  gym: {
    wall: 'fern coatStand basket shoes',
    top: 'towel news gloves handkerchief',
    seat: 'towel boater',
    floor: 'dumbbells shoes towel',
    share: [0.45, 0.32, 0.32],
  },
  pool: {
    top: 'towel towels handkerchief',
    seat: 'towel',
    floor: 'puddle slippers towel puddle shoes',
    share: [0.6, 0.5, 0.75],
  },
  bath: {
    low: 0.5,
    top: 'tea towels fruit book',
    seat: 'towel towels',
    floor: 'slippers towel slippers',
    share: [0.6, 0.36, 0.28],
  },
  squash: { floor: 'towel shoes', share: [0, 0, 0.08] },
  engine: {
    wall: 'fireBuckets broomLeft bucket oilcan crate',
    top: 'rag oilcan mug spanners',
    floor: 'bucket rag oilcan spanners',
    share: [0.18, 0, 0.24],
    high: 1.15,
  },
  boilers: {
    wall: 'broomLeft bucket',
    top: 'rag mug lunch',
    floor: 'coal coal bucket coal rag',
    share: [0.18, 0, 0.6],
    high: 1.1,
  },
}

// The same kind of thing in another colour.
const variants: Record<string, string[]> = {
  bag: ['bag', 'reticule', 'bagTan'],
  book: ['book', 'bookBlue', 'book'],
  shawl: ['shawl', 'shawlGreen', 'shawlGrey'],
  letters: ['letters', 'bundle'],
}
// Production keeps each room as a string until its furniture is built.
const placements: Record<string, RoomSpots | string> = spots
const word = (text: string) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) >>> 0

export function clutter(id: string, k: Craft) {
  const menu = menus[id]
  const room = placements[id]
  if (!menu || !room) return
  const found = typeof room === 'string' ? unpackRoom(room) : room
  const random = rng(word(id))
  random()
  const laid: [number, number, string][] = []
  const lay = (name: Name, x: number, y: number, z: number, yaw: number) => {
    laid.push([x, z, name])
    k.merge(
      props[variants[name] ? variants[name][laid.length % variants[name].length] : name](),
      x,
      y,
      z,
      yaw,
    )
  }
  // Never the same thing twice within sight.
  const choose = (names: string, x: number, z: number, room = 1, apart = 2.4) => {
    const fit = names
      .split(' ')
      .filter(
        (n) =>
          (size[n] ?? 0.2) <= room && !laid.some(([a, b, m]) => m === n && Math.hypot(a - x, b - z) < apart),
      )
    return fit[Math.floor(random() * fit.length)]
  }
  // Some tables are crowded and others were cleared: whole patches share a mood.
  const mood = (x: number, z: number) => {
    const h = rng(word(id + Math.round(x / 1.7) + ':' + Math.round(z / 1.7)))
    h()
    return h()
  }
  const [tops, seats, floors] = menu.share
  // Whoever is eating has unfolded the napkin.
  if (['dining', 'second', 'restaurant'].includes(id))
    for (const [x, z, yaw] of found.used ?? []) {
      const reach = id === 'restaurant' ? 0.36 : 0.42
      let px = x - Math.sin(yaw) * reach,
        pz = z - Math.cos(yaw) * reach,
        py = 0.762
      if (id !== 'restaurant') {
        let best = 0.42,
          from: { list: Matrix4[]; i: number } | undefined
        for (const { geometry, transforms } of k.bins.values()) {
          if (!geometry.userData.napkin) continue
          transforms.forEach(({ elements: e }, i) => {
            const d = Math.hypot(e[12] - px, e[14] - pz)
            if (d < best) [best, from] = [d, { list: transforms, i }]
          })
        }
        if (!from) continue
        const e = from.list[from.i].elements
        ;[px, py, pz] = [e[12], e[13], e[14]]
        for (const { geometry, transforms } of k.bins.values())
          for (let i = transforms.length - 1; i >= 0; i--) {
            const { elements: q } = transforms[i],
              over = q[13] - py
            // Its ring goes with it.
            if (!geometry.userData.napkin && (over < 0.02 || over > 0.08)) continue
            if (Math.hypot(q[12] - px, q[14] - pz) < 0.05) transforms.splice(i, 1)
          }
      }
      k.merge(
        props[['meal', 'mealHalf', 'mealDone', 'mealHalf'][Math.floor(random() * 4)]](),
        px,
        py + 0.012,
        pz,
        yaw + (random() - 0.5) * 0.7,
      )
      const u = Math.cos(yaw),
        v = -Math.sin(yaw),
        s = random() < 0.5 ? -1 : 1
      if (random() < 0.6)
        k.merge(props.napkin(), px + u * s * 0.24, py + 0.004, pz + v * s * 0.24, random() * 6.3, 0.72)
      if (random() < 0.7)
        k.merge(
          props.roll(),
          px - u * s * 0.21 - Math.sin(yaw) * 0.12,
          py + 0.002,
          pz - v * s * 0.21 - Math.cos(yaw) * 0.12,
          random() * 6.3,
        )
    }
  // Glass does not show up when the free places are searched for.
  const glasses: [number, number][] = []
  for (const { material, transforms } of k.bins.values())
    if (material === crystal) for (const { elements: e } of transforms) glasses.push([e[12], e[14]])
  if (menu.top)
    for (const [x, y, z, r, chair] of found.tops) {
      if (chair || y < (menu.low ?? 0.36) || y > (menu.high ?? 1.2)) continue
      // Where people sit, the table is in use.
      const busy = (found.used ?? []).some(([a, b]) => Math.hypot(a - x, b - z) < 0.95)
      if (random() < (busy ? 0.1 : 0.2) || (!busy && mood(x, z) > tops)) continue
      if (laid.some(([a, b]) => Math.hypot(a - x, b - z) < 0.24)) continue
      if (glasses.some(([a, b]) => Math.hypot(a - x, b - z) < 0.16)) continue
      const sets = owners[id]
      let list = menu.top
      if (sets) {
        const near = (found.used ?? [])
          .map(([a, b], i) => ({ i, d: Math.hypot(a - x, b - z) }))
          .sort((a, b) => a.d - b.d)[0]
        // Two who sit together share an occupation.
        const which =
          near && near.d < 0.95 ? near.i >> 1 : word(id + Math.round(x / 1.7) + '/' + Math.round(z / 1.7))
        list = sets[which % sets.length]
      }
      const name = choose(list, x, z, r)
      if (name) lay(name, x, y, z, random() * 2 * pi)
    }
  if (menu.seat)
    for (const [x, y, z, yaw] of found.seats) {
      if (random() > seats) continue
      // A bag stays with the lady who carries it.
      const owned = (found.used ?? []).some(([a, b]) => Math.hypot(a - x, b - z) < 1.5)
      const list = menu.seat
        .split(' ')
        .filter((n) => owned || !['bag', 'fan', 'gloves'].includes(n))
        .join(' ')
      if (!list) continue
      const name = choose(list, x, z, 1, 5)
      if (name) lay(name, x, y, z, yaw + (random() - 0.5) * 1.6)
    }
  const stood: [number, number][] = []
  if (menu.floor)
    for (const [x, y, z, , wall] of found.floors) {
      if (wall && menu.wall && !stood.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6) && random() < 0.6) {
        const name = choose(menu.wall, x, z, 0.2, 7.5)
        if (name) {
          stood.push([x, z])
          lay(name, x, y, z, random() * 2 * pi)
          continue
        }
      }
      if (random() > floors) continue
      const name = choose(menu.floor, x, z, 1, menu.wall ? 4 : 1.6)
      if (name) lay(name, x, y, z, random() * 2 * pi)
    }
}
