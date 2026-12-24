import { promenaders } from '../src/promenaders.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { B, deckDoors, weatherDeck } from '../src/hull.ts'
import { threshold } from '../src/pilot.ts'
import { floorPlan } from '../src/passages.ts'
import { cast, casting } from '../src/cast.ts'
import { planted } from '../src/gait.ts'
import { traffic, moveAmong } from '../src/errands.ts'
import { Floor } from '../src/walk.ts'

function exterior(eye, company = false) {
  const assign = traffic('weather', eye),
    choose = casting({})
  const actors = []
  const half = Math.PI * 0.5
  function add(x, z, role, y = B, yaw = half, walk = 0) {
    const id = actors.length,
      p = { x, y, z }
    const identity = choose(role)
    const scale = (role === 'lady' ? 0.957 : 1) + 0.022 * Math.sin(id * 23)
    const span = (role === 'lady' ? 0.803 : cast[identity].coat === 5 ? 0.995 : 1.126) + 0.044 * Math.sin(id)
    const { state, advance } = assign(id, p, yaw, walk, role, scale, span)
    actors.push({
      p,
      state,
      advance,
      scale,
      stops: new Set(),
      position: p,
      userData: { role, identity, travel: state },
    })
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      add(-63 + i * 18, side * (i >= 2 && i <= 4 ? 10.03 : 8.16), i % 3 ? 'guest' : 'steward')
    for (let i = 0; i < 6; i++) add(-46 + i * 20, side * 11.85, i % 2 ? 'guest' : 'lady', 15.35, half, 6)
    add(5.18, side * 12.99, 'lady', B, side > 0 ? -1.91 : -0.99)
    add(4.57, side * 11.92, 'guest', B, 1.03)
    add(21, side * 12.86, 'officer', B, side > 0 ? 0.453 : Math.PI - 0.53)
    add(-16, side * 11.97, 'steward')
  }
  // Those standing about on the promenade are part of the crowd to get past.
  if (company) for (const [x, z, role, yaw] of promenaders) add(x, z, role, 15.35, yaw)
  return actors
}

const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
test('all 34 outer deck itineraries complete, stay on deck and leave other people space', () => {
  const actors = exterior(undefined, true),
    boat = weatherDeck('boat'),
    promenade = weatherDeck('promenade')
  const dt = 0.106
  for (let tick = 0; tick < 1370; tick++) {
    for (const [i, a] of actors.entries()) {
      const previous = { ...a.p }
      const { feet } = a.advance(dt)
      const f = a.p.y === B ? boat : promenade
      assert.ok(distance(a.p, previous) < 1.86 * dt)
      assert.ok(f.clear(a.p.x, a.p.z))
      for (const foot of feet) assert.ok(f.clear(foot.x, foot.z))
      for (let j = 0; j < i; j++) if (a.p.y === actors[j].p.y) assert.ok(distance(a.p, actors[j].p) > 0.755)
      if (a.state.started > 0) a.stops.add(a.state.index)
    }
  }
  for (const [i, a] of actors.entries())
    assert.equal(
      a.stops.size,
      i > 33 ? 1 : i % 17 === 13 || i % 17 === 14 ? 3 : 4,
      'actor ' + i + ' visited ' + [...a.stops],
    )
})

test('ten decks keep the route between stairheads clear on both sides', () => {
  for (let d = 0; d < 10; d++) {
    const f = floorPlan(d),
      assign = traffic(() => f)
    let id = 0
    for (const side of [-1, 1])
      for (const x of [-56, -16, -33, 51, d === 2 ? 37 : 20]) {
        const p = { x, z: side * 6.35, y: f.height(x, side * 6.35) }
        const { state, advance } = assign(id++, p, Math.PI * 0.5, 6, d < 7 ? 'steward' : 'worker', 1, 1.08)
        const visits = new Set()
        for (let i = 0; i < 515; i++) {
          advance(0.157)
          if (i % 9 === 0) {
            assert.ok(f.clear(p.x, p.z))
            assert.ok(Math.abs(Math.abs(p.z) - 6) > 0.65)
            assert.equal(f.height(p.x, p.z), p.y)
          }
          if (state.started > 0) visits.add(state.index)
        }
        assert.equal(visits.size, 4, 'deck ' + d + ', actor ' + id + ' visited ' + [...visits])
      }
  }
})

test('both side decks keep every doorway clear, including when passing a visitor', () => {
  for (const deck of ['boat', 'promenade']) {
    const f = weatherDeck(deck)
    const doors = deckDoors(deck)
    assert.ok(doors.some((door) => door.z < 0) && doors.some((door) => door.z > 0))
    for (const door of doors) {
      const y = f.height(door.x, door.z)
      const exit = threshold(door, 1.187)
      const visitor = { ...threshold(door, 1.94), y: y + 1.64 }
      assert.ok(f.clear(exit.x, exit.z), door.gateKey)
      const actors = exterior(visitor).filter(
        ({ p }) => p.y === y && p.z * door.z > 0 && Math.abs(p.x - door.x) < 19,
      )
      for (let i = 0; i < 520; i++) {
        for (const { advance, p, state } of actors) {
          advance(0.125)
          for (const point of [p, state.end]) {
            if (Math.abs(point.x - door.x) > 0.82) continue
            const gap = Math.abs(point.z) - Math.abs(exit.z)
            assert.ok(gap >= 0.64, door.gateKey + ' gap ' + gap)
          }
        }
      }
    }
  }
})

test('support feet do not slip, including full turns, halts, starts and changes of pace', () => {
  const { advance, scale } = exterior()[20]
  let last,
    turned = false,
    walked = false
  for (let i = 0; i < 60 * 90; i++) {
    const { feet, body, gait, counter, cushion } = advance(1 / 60),
      steps = planted(body, feet, scale, counter, cushion)
    for (let j = 0; j < 2; j++) {
      const { hip, hipX, hipZ, roll, knee, height, ankle, yaw } = steps[j]
      const leg = 0.421 * Math.cos(hip) + 0.394 * Math.cos(hip + knee)
      const ankleHeight = height - leg * Math.cos(roll)
      const x = hipX + leg * Math.sin(roll)
      const z = hipZ - 0.421 * Math.sin(hip) - 0.394 * Math.sin(hip + knee)
      const foot = feet[j],
        s = Math.sin(body.yaw),
        c = Math.cos(body.yaw)
      // Reconstruct both ends of the sole, including the ankle tilt.
      // The lower end must exactly match its reserved point on deck.
      let lowest = Infinity
      for (const tip of [-0.076, 0.196]) {
        const y = ankleHeight - 0.084 * Math.cos(ankle) - tip * Math.sin(ankle)
        lowest = Math.min(lowest, y)
        if (Math.abs(y - foot.up) > 1e-6) continue
        const offset = tip * Math.cos(ankle) - 0.084 * Math.sin(ankle)
        const contactX = body.x + (x * c + z * s + offset * Math.sin(body.yaw + yaw)) * scale
        const contactZ = body.z + (z * c - x * s + offset * Math.cos(body.yaw + yaw)) * scale
        assert.ok(Math.abs(contactX - foot.x - tip * scale * Math.sin(foot.yaw)) < 1e-6)
        assert.ok(Math.abs(contactZ - foot.z - tip * scale * Math.cos(foot.yaw)) < 1e-6)
      }
      assert.ok(Math.abs(lowest - foot.up) < 1e-6)
    }
    if (last) {
      assert.ok(feet.some((foot) => foot.up < 1e-7))
      for (const [j, foot] of feet.entries())
        if (foot.up < 1e-12 && last.feet[j].up < 1e-12) {
          assert.ok(
            distance(last.feet[j], foot) < 1e-7 && Math.abs(foot.yaw - last.feet[j].yaw) < 1e-7,
            JSON.stringify([i, last.feet[j], foot]),
          )
        }
      if (Math.abs(body.yaw - last.yaw) > 0.01) turned = true
    }
    if (gait > 0.95) walked = true
    last = { feet: feet.map((foot) => ({ ...foot })), yaw: body.yaw }
  }
  assert.ok(turned && walked)
})

test('heel strike, weight transfer and toe release follow the same stride for every role', () => {
  for (const role of ['guest', 'steward', 'worker', 'lady', 'officer']) {
    const scale = role === 'lady' ? 0.957 : 1
    const { advance } = traffic()(
      0,
      { x: 0, y: 0, z: 0 },
      0,
      10,
      role,
      scale,
      role === 'lady' ? 0.803 : 1.126,
    )
    const strikes = new Set(),
      passes = new Set()
    let previous
    for (let frame = 0; frame < 600; frame++) {
      const motion = advance(1 / 120)
      const { feet, body, gait, counter, cushion, cycle } = motion
      const legs = planted(body, feet, scale, counter, cushion)
      const { shift, twist, center } = legs[0]
      if (previous) {
        assert.ok(Math.abs(previous.center - center) < 0.006)
        assert.ok(Math.abs(previous.cycle - cycle) < 0.08)
      }
      previous = { center, cycle }
      if (gait < 0.9) continue
      for (const i of [0, 1]) {
        if (feet[i].up < 1e-7 && feet[i].tilt < -0.1 && feet[1 - i].tilt > 0.21) {
          assert.ok(cycle * twist > 0.05)
          assert.ok(legs[i].hipZ > legs[1 - i].hipZ)
          strikes.add(i)
        }
        if (feet[i].up > 0.04 && Math.abs(counter) > 0.87) {
          assert.ok(shift * (i ? 1 : -1) < -0.025)
          assert.ok(legs[i].height < legs[1 - i].height)
          assert.ok(legs[i].knee > legs[1 - i].knee + 0.4)
          passes.add(i)
        }
      }
    }
    assert.equal(strikes.size, 2, role)
    assert.equal(passes.size, 2, role)
  }
})

test('a steward steps around a waiting visitor and rejoins his planned route', () => {
  const eye = { x: -4.36, z: 10.69, y: B + 1.64 }
  const { advance, p, state } = exterior(eye)[20]
  let bypass = false,
    rejoined = false
  for (let i = 0; i < 24 * 60; i++) {
    advance(1 / 60)
    if (state.avoiding) bypass = true
    assert.ok(distance(p, eye) > 0.68)
    if (p.x > -0.46 && !state.avoiding) rejoined = true
  }
  assert.ok(bypass && rejoined)
})

test('walking the busy deck at a run avoids reservations and reaches the far end', () => {
  const f = weatherDeck('boat'),
    eye = { x: -23, z: 11.89, y: B + 1.64 }
  const children = exterior(eye)
  for (let i = 0; i < 110 && eye.x < 21.4; i++) {
    moveAmong(f, eye, 0.66, Math.max(-0.13, Math.min(0.13, 11.89 - eye.z)), { children })
    assert.ok(f.clear(eye.x, eye.z))
    for (const a of children) {
      a.advance(0.143)
      if (a.p.y === B) assert.ok(distance(a.p, eye) > 0.63999)
    }
  }
  assert.ok(eye.x > 21.38)
})

test('walking speed and stops do not depend on render cadence', () => {
  const a = exterior()[20],
    b = exterior()[20]
  for (let i = 0; i < 1300; i++) {
    for (let j = 0; j < 8; j++) a.advance(0.015)
    b.advance(0.12)
    assert.ok(distance(a.p, b.p) < 1e-5)
    assert.equal(a.state.index, b.state.index)
  }
})

test('the two promenades use distinct passengers and staff with all uniform and dress patterns', () => {
  const actors = exterior(),
    appearances = new Set(actors.map((a) => a.userData.identity))
  assert.ok(appearances.size >= 17, `${appearances.size} appearances`)
  const crew = new Set(
    actors.filter((a) => a.userData.role === 'steward').map((a) => cast[a.userData.identity].face),
  )
  assert.ok(crew.size >= 3)
  for (const group of [actors.slice(0, 17), actors.slice(17)]) {
    const ladies = group.filter((a) => a.userData.role === 'lady').map((a) => a.userData.identity)
    assert.equal(new Set(ladies).size, ladies.length)
  }
  assert.equal(new Set(cast.map((m) => JSON.stringify(m))).size, cast.length)
})

test('a visitor walking straight into someone beside a wall gets past at every frame rate', () => {
  for (const speed of [1.5, 4.6])
    for (const rate of [30, 60, 144])
      for (const wall of [-1, 1])
        for (const offset of [-0.14, 0, 0.14]) {
          const f = new Floor(12, 6)
          // The wall leaves no room on one side of the standing passenger.
          f.add(0, wall * 0.63, 12, 0.4)
          const person = { position: { x: 0, y: 0, z: 0 }, userData: { role: 'guest' } }
          const p = { x: -2, z: Math.max(-0.18, Math.min(0.18, offset)) }
          const step = speed / rate
          for (let i = 0; i < 5 / step && p.x < 1.5; i++) {
            // Keep turning towards a point beyond, as the route guidance does.
            const d = Math.hypot(3 - p.x, p.z)
            moveAmong(f, p, (step * (3 - p.x)) / d, (-step * p.z) / d, { children: [person] })
            assert.ok(f.clear(p.x, p.z))
            assert.ok(Math.hypot(p.x, p.z) > 0.639)
          }
          assert.ok(p.x >= 1.5, JSON.stringify({ speed, rate, wall, offset, p }))
        }
})
