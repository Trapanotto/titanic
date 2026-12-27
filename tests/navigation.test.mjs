import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Navigator, markHere } from '../src/navigator.ts'
import { layouts, rooms, code, hallId } from '../src/manifest.ts'
import { crossing, floorPlan, localRoom, facingDoor } from '../src/passages.ts'
import { weatherDeck, deckDoors } from '../src/hull.ts'
import { places, outdoor, place as placeFor } from '../src/catalog.ts'
import { interior } from '../src/rooms.ts'
import { release } from '../src/craft.ts'
import { climb, ladderAt } from '../src/catwalk.ts'
import { Group } from 'three'
import { approach, landing, outsideDoor } from '../src/pilot.ts'
import { cInterior } from '../src/cSuite.ts'
import { suiteInterior } from '../src/suite.ts'
import { Craft, materials } from '../src/craft.ts'
import { Floor } from '../src/walk.ts'
import { suiteView } from '../src/parlours.ts'
import { fit } from '../src/fitout.ts'
import { windowAt, windowX } from '../src/sashes.ts'

globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
      },
    }
  },
}
await materials()
const decks = layouts.map((_, d) => floorPlan(d))
for (const side of [-1, 1]) suiteInterior(new Craft(), side, new Set(), new Set(), decks[2])
for (const side of [-1, 1]) cInterior(new Craft(), side, new Set(), new Set(), decks[3])
function step(f, p, next) {
  assert.ok(next, 'missing direction ' + JSON.stringify(p))
  const { toward: v } = next
  const angle = Math.atan2(p.x - v.x, p.z - v.z)
  const amount = Math.min(0.085, Math.hypot(p.x - v.x, p.z - v.z))
  f.move(p, -Math.sin(angle) * amount, -Math.cos(angle) * amount)
  p.yaw = angle
}
function walk(deck, x, z, goal) {
  const p = { x, z, yaw: 0, pitch: 0 }
  const nav = new Navigator(goal)
  for (let i = 0; i < 5700; i++) {
    const f = decks[deck]
    const next = nav.next(hallId(deck), f, p)
    step(f, p, next)
    deck = crossing(p.x, p.z, deck)
    if (deck === goal.deck && localRoom(deck, p) === goal) return
  }
  assert.fail('route ' + goal.key + ' stuck on deck ' + deck + ' ' + JSON.stringify(p))
}
test('turn instructions cross landings and turn around both apartments without clipping', () => {
  const cabin = (n) => rooms.find((c) => c.number && code(c) === n)
  walk(8, -85, -6, cabin('B51'))
  walk(2, 21.82, 11.84, cabin('A10'))
  walk(0, 41, 6, cabin('G39'))
  walk(
    1,
    10,
    -6,
    rooms.find((c) => c.area === 'bath' && c.side === 1 && c.deck === 2),
  )
  walk(
    2,
    -18,
    -6,
    rooms.find((c) => c.area === 'gallery' && c.side === -1 && c.deck === 2),
  )
  walk(3, 67, 6, cabin('C41'))
})
test('navigation can reach each furnished room of the four suites from a public landing', () => {
  for (const room of rooms.filter((c) => c.area)) walk(room.deck, 33.39, -6 * room.side, room)
})
test('all outdoor starts lead to doors which actually offer the passage action', () => {
  for (const id of ['boat', 'promenade', 'fore', 'stern']) {
    const f = weatherDeck(id),
      p = { ...f.spawn }
    const nav = new Navigator(rooms.find((c) => c.deck === 2 && c.number === 52))
    let reached = false
    for (let i = 0; i < 1600; i++) {
      step(f, p, nav.next(id, f, p))
      const a = approach(id, p, undefined, undefined, new Set(), '')
      if (a?.kind === 'passage' && a.near) {
        reached = true
        break
      }
    }
    assert.ok(reached, id + ' ' + JSON.stringify(p))
  }
})
test('all outside gates return to their own hall door, even after crossing to the other side', () => {
  const used = new Set()
  for (const c of rooms.filter((c) => outdoor.has(c.target))) {
    const id = c.target,
      f = weatherDeck(id),
      door = outsideDoor(id, c)
    assert.ok(door && !used.has(door), c.key)
    used.add(door)
    const dest = landing(id, { x: c.x, z: 6 * c.side }, hallId(c.deck), c)
    assert.ok(f.clear(dest.x, dest.z), c.key + ' landing ' + JSON.stringify(dest))
    dest.yaw = door.yaw
    f.move(dest, -Math.sin(dest.yaw) * 0.55, -Math.cos(dest.yaw) * 0.55)
    const a = approach(id, dest, undefined, undefined, new Set(), c.key)
    assert.ok(a?.near && a.target === hallId(c.deck), c.key + ' approach')
    const other = rooms.find((r) => r.target === id && r.side !== c.side)
    const p = landing(a.target, dest, id, other)
    assert.equal(p?.x, c.x, c.key + ' return')
    assert.equal(p?.z, c.side * 6)
    assert.ok(decks[c.deck].clear(p.x, p.z))
  }
  assert.equal(used.size, 34)
  for (const id of outdoor) for (const door of deckDoors(id)) assert.ok(used.has(door))
})
test('every standalone public station has a walkable exit to a real corridor and a valid return', () => {
  const navTarget = rooms.find((c) => c.number === 51 && c.deck === 2)
  for (const station of places.filter((p) => !outdoor.has(p.id) && !['suite', 'road'].includes(p.id))) {
    const root = new Group(),
      id = station.id
    const f = interior(root, station, [])
    const p = { ...f.spawn }
    const nav = new Navigator(id === 'stairs' ? rooms.find((c) => c.deck === 1 && c.number === 2) : navTarget)
    let reached = false
    for (let i = 0; i < 500; i++) {
      step(f, p, nav.next(id, f, p))
      const a = approach(id, p, undefined, undefined, new Set(), '')
      if (a?.kind === 'passage' && a.near) {
        const deck = id === 'third' ? 5 : id === 'squash' ? 6 : station.deck
        assert.equal(a.target, hallId(deck))
        const h = landing(a.target, p, id)
        assert.ok(h && decks[deck].clear(h.x, h.z), id)
        const gate = rooms.find((c) => c.target === id && c.x === h.x && c.side * 6 === h.z)
        assert.ok(gate, id + ' missing route back')
        reached = true
        break
      }
    }
    release(root)
    assert.ok(reached, id + ' ' + JSON.stringify(p))
  }
})
test('both F and G doors to the squash court work from both sides of its staircase', () => {
  for (const deck of [6, 7]) {
    const g = new Group()
    const f = interior(g, placeFor('squash'), [])
    const target = rooms.find((c) => c.deck === deck && c.number && c.kind !== 'gate')
    const from = rooms.find((c) => c.deck === 13 - deck && c.target === 'squash')
    const p = landing('squash', {}, hallId(from.deck), from)
    assert.ok(f.clear(p.x, p.z))
    const nav = new Navigator(target)
    let reached = false
    for (let i = 0; i < 216; i++) {
      step(f, p, nav.next('squash', f, p))
      const a = approach('squash', p, undefined, undefined, new Set(), from.key)
      if (a?.near) {
        assert.equal(a.target, hallId(deck))
        const hall = landing(a.target, p, 'squash', from)
        assert.ok(hall && decks[deck].clear(hall.x, hall.z))
        reached = true
        break
      }
    }
    release(g)
    assert.ok(reached, 'squash ' + deck)
  }
})
test('marking arbitrary floor positions and walking to them, including through the promenade cross passage', () => {
  for (const [id, f, start, end] of [
    ['boat', weatherDeck('boat'), { x: 47, z: -8.63 }, { x: 50, z: 8.23 }],
    ['promenade', weatherDeck('promenade'), { x: 21, z: -11.86 }, { x: 30, z: 11.9 }],
    ['hall2', decks[2], { x: 21.82, z: 11.83 }, { x: 13.29, z: -8.04 }],
    ['hall3', decks[3], { x: -50, z: -6 }, { x: 18, z: 6 }],
  ]) {
    const d = id.startsWith('hall') ? Number(id[4]) : -1
    const current = (p) => (d >= 0 ? localRoom(d, p) : undefined)
    assert.ok(f.clear(start.x, start.z) && f.clear(end.x, end.z), id)
    const mark = markHere(id, end, current(end))
    const nav = new Navigator(mark.goal, mark)
    const p = { ...start }
    let reached = false
    for (let i = 0; i < 4200; i++) {
      step(f, p, nav.next(id, f, p))
      if (nav.reached(id, current(p), p)) {
        reached = true
        break
      }
    }
    assert.ok(reached, id + ' ' + JSON.stringify(p))
  }
})
test('all twelve maintenance walks can be climbed, traversed and descended on both sides', () => {
  let visited = 0
  for (const id of ['engine', 'boilers']) {
    const root = new Group()
    const base = interior(root, placeFor(id), [])
    for (const side of [-1, 1]) {
      const top = id === 'engine' ? 4 : 2
      let f = base
      const p = {
        x: base.ladders.find((l) => l.side === side).x,
        z: 0,
        yaw: 0,
        pitch: 0,
      }
      for (const dir of [1, -1]) {
        for (let i = 0; i < top; i++) {
          const l = f.ladders.find((l) => l.destination.tier === f.tier + dir * side)
          assert.ok(l)
          f.move(p, l.x - p.x, l.z - p.z)
          assert.ok(f.clear(p.x, p.z))
          p.yaw = (side * Math.PI) / 2
          const action = ladderAt(f, p)
          assert.equal(action?.ladder, l)
          const next = climb(f, l, { ...p })
          let h = f.height(p.x, p.z)
          for (let j = 0; j < 182; j++) {
            const step = next(p, 1 / 60)
            assert.ok(Math.abs(step.height - h) < 0.102)
            h = step.height
            if (step.floor) {
              f = step.floor
              break
            }
          }
          assert.equal(f, l.destination)
          assert.ok(f.clear(p.x, p.z))
          if (dir > 0) {
            visited++
            for (const z of [f.region[3] - 0.42, f.region[2] + 0.42]) {
              f.move(p, 0, z - p.z)
              assert.ok(Math.abs(p.z - z) < 0.005)
            }
            const nav = new Navigator(rooms.find((c) => c.deck === 1 && c.number))
            assert.equal(nav.next(id, f, p)?.label, 'Leiter hinab')
          }
        }
      }
      assert.equal(f, base)
    }
    release(root)
  }
  assert.equal(visited, 12)
})
test('a marked point beyond a narrow gap remains routable in both directions', () => {
  const floor = new Floor(11, 10)
  for (const s of [-1, 1]) floor.add(s * 2.9, 0, 5.2, 1.5)
  for (const s of [-1, 1]) {
    const p = { x: -3, z: s * 3.5, yaw: 0 }
    const pin = markHere('hall1', { x: 3, z: -s * 3.5 })
    const nav = new Navigator(pin.goal, pin)
    for (let i = 0; i < 260 && !nav.reached('hall1', undefined, p); i++)
      step(floor, p, nav.next('hall1', floor, p))
    assert.ok(nav.reached('hall1', undefined, p), JSON.stringify(p))
  }
})
test('the common landing and all 1289 entries are mutually reachable with the displayed guidance', () => {
  const failures = []
  let visited = 0
  for (const [deck, entries] of layouts.entries()) {
    const id = hallId(deck)
    const f = floorPlan(deck)
    if (deck === 2 || deck === 3) {
      const build = deck === 2 ? suiteInterior : cInterior
      for (const side of [-1, 1]) build(new Craft(), side, new Set(), new Set(), f)
    }
    const mark = markHere(id, f.spawn)
    const nav = new Navigator(mark.goal, mark)
    const cells = entries.filter((c) => c.kind)
    for (const c of cells) {
      if (!c.area && !c.target) {
        fit(c, new Craft(), true, (x, z, w, h) => f.add(c.x - x * c.dir, c.z - z * c.dir, w, h))
      }
    }
    for (const c of cells) {
      const p = c.area ? suiteView(c) : { x: c.x, z: c.target ? c.side * 6 : c.z + c.dir * 0.95 }
      assert.ok(f.clear(p.x, p.z), c.key)
      if (!c.target) assert.equal(localRoom(deck, p)?.key, c.key)
      for (let i = 0; i < 470; i++) {
        if (nav.reached(id, localRoom(deck, p), p)) break
        const next = nav.next(id, f, p)
        if (!next) break
        const { x, z } = next.toward
        const d = Math.hypot(x - p.x, z - p.z)
        if (d < 0.001) break
        const k = Math.min(1, 1.23 / d)
        const a = p.x,
          b = p.z
        f.move(p, (x - p.x) * k, (z - p.z) * k)
        assert.equal(crossing(p.x, p.z, deck), deck)
        if (Math.hypot(a - p.x, b - p.z) < 0.001) break
      }
      if (!nav.reached(id, localRoom(deck, p), p)) failures.push({ room: c.key, deck, x: p.x, z: p.z })
      // The inverse walk uses independent fields. At a door to a separate
      // interior, require the actual activation event, not just proximity.
      const guide = new Navigator(c)
      const v = { ...f.spawn }
      let arrived = false
      for (let i = 0; i < 560; i++) {
        const next = guide.next(id, f, v)
        if (!next) break
        const dx = next.toward.x - v.x,
          dz = next.toward.z - v.z
        const distance = Math.hypot(dx, dz)
        if (distance < 0.0001) break
        const ratio = Math.min(1, (Math.abs(v.x - c.x) < 2 ? 0.141 : 1.23) / distance)
        v.yaw = Math.atan2(-dx, -dz)
        f.move(v, dx * ratio, dz * ratio)
        assert.equal(crossing(v.x, v.z, deck), deck)
        const current = localRoom(deck, v)
        const front = facingDoor(deck, v)
        const action = front?.target ? approach(id, v, current, front, new Set(), '') : undefined
        if (action?.near) {
          arrived = action.kind === 'through' && action.target === c.key
          break
        }
        if (guide.reached(id, current, v)) {
          arrived = true
          break
        }
      }
      if (!arrived) failures.push({ to: c.key, deck, x: v.x, z: v.z })
      visited++
    }
  }
  assert.equal(visited, 1289)
  assert.deepEqual(failures, [])
})
test('only the twenty-three sliding windows respond to a direct gaze', () => {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const p = {
        x: windowX(i),
        z: side * 12.21,
        yaw: side === 1 ? Math.PI : 0,
        pitch: 0,
      }
      assert.equal(!!windowAt(p), side !== 1 || i !== 1)
      assert.equal(windowAt({ ...p, pitch: -1 }), undefined)
      assert.equal(windowAt({ ...p, yaw: p.yaw + Math.PI }), undefined)
    }
  }
})

test('long legs retain full detour distance while steering only to a nearby waypoint', () => {
  const goal = rooms.find((c) => c.deck === 4 && c.number)
  const id = hallId(4)
  const floor = new Floor(200, 24)
  const mark = { id, goal, x: 95, z: 0, tier: 0, label: 'Ziel' }
  const route = new Navigator(goal, mark)
  const from = { x: -95, z: 0 }
  const straight = route.next(id, floor, from)
  assert.ok(Math.abs(straight.distance - 190) < 0.15)
  assert.ok(straight.toward.x > -90 && straight.toward.x < -85)
  floor.add(60, 0, 2, 16)
  const around = route.next(id, floor, from)
  assert.ok(around.distance > 206 && around.distance < 208)
  assert.ok(Math.hypot(around.toward.x - from.x, around.toward.z - from.z) < 10)
  // A short leg must not use cells left behind in the reusable buffer.
  const end = route.next(id, floor, { x: 94.95, z: 0 })
  assert.deepEqual(end.toward, { x: 95, z: 0, label: 'Zur Markierung' })
  assert.deepEqual(route.next(id, floor, from), around)
})

test('linked rooms only report arrival on a landing, in both directions', () => {
  for (const [id, x, z] of [
    ['mail', 0, -2.67],
    ['third', 0, -3.81],
    ['squash', 0, 7.1],
  ]) {
    const root = new Group()
    try {
      const f = interior(root, placeFor(id), [])
      for (const goal of rooms.filter((c) => c.target === id)) {
        const nav = new Navigator(goal)
        const p = { x, z, yaw: 0, pitch: 0 }
        assert.ok(f.clear(x, z))
        assert.equal(nav.reached(id, undefined, p, f), false, goal.title)
        for (let i = 0; i < 100 && !nav.reached(id, undefined, p, f); i++) step(f, p, nav.next(id, f, p))
        assert.ok(nav.reached(id, undefined, p, f), goal.title)
        const end = landing(id, {}, hallId(goal.deck), goal)
        assert.equal(f.height(p.x, p.z), f.height(end.x, end.z), goal.title)
      }
    } finally {
      release(root)
    }
  }
})
