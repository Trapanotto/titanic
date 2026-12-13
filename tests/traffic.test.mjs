import { test } from 'node:test'
import assert from 'node:assert/strict'
import { B, weatherDeck } from '../src/hull.ts'
import { floorPlan } from '../src/passages.ts'
import { cast, casting } from '../src/cast.ts'
import { planted } from '../src/gait.ts'
import { traffic, moveAmong } from '../src/errands.ts'

function exterior(eye) {
  const assign = traffic('weather', eye),
    choose = casting()
  const actors = []
  const half = Math.PI * 0.5
  function add(x, z, role, y = B, yaw = half) {
    const id = actors.length,
      p = { x, y, z }
    const identity = choose(role)
    const scale = (role === 'lady' ? 0.957 : 1) + 0.022 * Math.sin(id * 23)
    const span = (role === 'lady' ? 0.803 : cast[identity].coat === 5 ? 0.995 : 1.126) + 0.044 * Math.sin(id)
    const { state, advance } = assign(id, p, yaw, 0, role, scale, span)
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
    for (let i = 0; i < 6; i++) add(-56 + i * 20, side * 11.85, i % 2 ? 'guest' : 'lady', 15.35)
    add(5.18, side * 12.99, 'lady', B, side > 0 ? -1.91 : -0.99)
    add(4.57, side * 11.92, 'guest', B, 1.03)
    add(21, side * 12.86, 'officer', B, side > 0 ? 0.453 : Math.PI - 0.53)
    add(-16, side * 11.97, 'steward')
  }
  return actors
}

const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
test('all 34 outer deck itineraries complete, stay on deck and leave other people space', () => {
  const actors = exterior(),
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
      i % 17 === 13 || i % 17 === 14 ? 3 : 4,
      'actor ' + i + ' visited ' + [...a.stops],
    )
})

test('ten decks keep the route between stairheads clear on both sides', () => {
  for (let d = 0; d < 10; d++) {
    const f = floorPlan(d),
      assign = traffic(() => f)
    let id = 0
    for (const side of [-1, 1])
      for (const x of [-56, -16, -33, 51]) {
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

test('support feet do not slip, including full turns, halts, starts and changes of pace', () => {
  const { advance, scale } = exterior()[20]
  let last,
    turned = false,
    walked = false
  for (let i = 0; i < 60 * 90; i++) {
    const { feet, body, gait } = advance(1 / 60),
      steps = planted(body, feet, scale)
    for (let j = 0; j < 2; j++) {
      const { hip, roll, knee, height } = steps[j]
      const leg = 0.421 * Math.cos(hip) + 0.394 * Math.cos(hip + knee)
      const ankleHeight = height - leg * Math.cos(roll)
      const x = leg * Math.sin(roll) + (j ? 1 : -1) * 0.092
      const z = -0.421 * Math.sin(hip) - 0.394 * Math.sin(hip + knee)
      const foot = feet[j],
        s = Math.sin(body.yaw),
        c = Math.cos(body.yaw)
      assert.ok(Math.abs(body.x + (x * c + z * s) * scale - foot.x) < 1e-6)
      assert.ok(Math.abs(body.z + (z * c - x * s) * scale - foot.z) < 1e-6)
      assert.ok(Math.abs(ankleHeight - 0.084 - foot.up) < 1e-6)
      assert.ok(ankleHeight >= 0.084 + 0.21 * Math.abs(Math.sin(foot.tilt)) - 1e-7)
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
  assert.equal(appearances.size, 17)
  const crew = new Set(
    actors.filter((a) => a.userData.role === 'steward').map((a) => cast[a.userData.identity].face),
  )
  assert.ok(crew.size >= 3)
  for (const group of [actors.slice(0, 17), actors.slice(17)]) {
    const ladies = group.filter((a) => a.userData.role === 'lady').map((a) => a.userData.identity)
    assert.equal(new Set(ladies).size, ladies.length)
  }
  assert.equal(new Set(cast.map((m) => JSON.stringify(m))).size, 19)
})
