import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { place } from '../src/catalog.ts'
import { materials } from '../src/craft.ts'
import { BridgeDrill, drillSteps } from '../src/bridgeDrill.ts'
import { rememberTour, restoreTour } from '../src/tourMemory.ts'
import { interior } from '../src/rooms.ts'

globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }),
}
await materials()

function bridge() {
  const root = new T.Group(),
    ticks = [],
    tones = []
  const floor = interior(root, place('bridge'), ticks)
  const act = (x, z, yaw) => {
    assert.ok(floor.clear(x, z), 'clear approach at ' + x + ', ' + z)
    return root.userData.bridgeAction({ x, z, yaw })
  }
  const use = (a) => assert.equal(root.userData.bridgeUse(a, { tone: (...t) => tones.push(t) }), true)
  let t = 0
  const advance = (n) => {
    for (let i = 0; i < n; i++) {
      t += 1 / 60
      for (const tick of ticks) tick(t, 1 / 60)
    }
  }
  return { root, act, use, advance, tones, floor }
}

test('both wheelhouse thresholds lead to the working sea helm without leaving the bridge', () => {
  const { root, act, use, advance, floor } = bridge()
  const L = place('bridge').length / 2
  for (const s of [-1, 1]) {
    const p = { x: s * 4.08, z: 0 }
    assert.equal(floor.clear(s * 3.4, L), false)
    assert.equal(floor.clear(s * 5.4, L + 1.9), false)
    assert.equal(floor.clear(0, L + 2.116), false)
    const walk = (x, z) => {
      floor.move(p, x - p.x, z - p.z)
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.001, JSON.stringify(p))
    }
    walk(p.x, L + 2.16)
    walk(s * 1.1, p.z)
    walk(p.x, L + 2.76)
    walk(0, p.z)
    const wheel = act(p.x, p.z, 0)
    assert.equal(wheel.kind, 'helm')
    use(wheel)
    advance(30)
    assert.ok(root.userData.angle)
    assert.equal(act(p.x, p.z, Math.PI), undefined)
    walk(-s * 1.1, p.z)
    walk(p.x, L + 2.16)
    walk(-s * 4.08, p.z)
    walk(p.x, 0)
  }
})

test('each wing has a working sight, a transmitting key and whistle controls', () => {
  const { root, act, use, advance } = bridge()
  for (const s of [-1, 1]) {
    const sight = () => act(s * 5.29, -0.412, -s * 0.49)
    assert.equal(sight().kind, 'bearing')
    use(sight())
    advance(48)
    assert.ok(sight().label.includes(s < 0 ? '244°' : '334°'))
    const pivot = root.children.find((o) => o.name === 'Peilaufsatz' && o.position.x * s > 0)
    assert.ok(Math.abs(pivot.rotation.y + (s * Math.PI) / 4) < 0.01)
    const lamp = act(s * 10.11, -0.69, -s * 0.442)
    assert.equal(lamp.kind, 'lamp')
    const key = root.children.find((o) => o.name === 'Morsetaste' && o.position.x * s > 0)
    const before = key.position.z
    use(lamp)
    advance(3)
    assert.ok(key.position.z < before)
    advance(21)
    assert.equal(key.position.z, before)
    const whistle = act(s * 12.217 - 0.445, -0.93, 0)
    assert.equal(whistle.kind, 'whistle')
    use(whistle)
  }
})

test('orders require sight, both main instruments repeat an order and only one rings back', () => {
  const { act, use, advance, tones } = bridge()
  const port = () => act(-3.473, -0.474, 0.932),
    starboard = () => act(3.473, -0.474, -0.932)
  assert.equal(act(-2.496, 0.41, Math.PI).kind, 'plot')
  assert.equal(port().kind, 'bell')
  use(port())
  assert.match(starboard().label, /Gesendet/)
  assert.equal(tones.length, 2)
  advance(66)
  assert.match(starboard().label, /Bestätigt/)
  assert.equal(tones.length, 4)
  advance(89)
  assert.match(starboard().label, /Langsam voraus/)
})

test('both chart tables follow the three noon fixes in the same order', () => {
  const { act, use, advance } = bridge()
  for (const side of [-1, 1]) {
    const chart = () => act(side * 2.496, 0.41, Math.PI)
    for (const run of [484, 519, 546]) {
      use(chart())
      advance(29)
      assert.ok(chart().label.includes(run))
    }
  }
})

test('helm passes through midships and is bounded after repeated use', () => {
  const { root, act, use } = bridge()
  const helm = () => act(0, 1.392, 0)
  assert.equal(helm().kind, 'helm')
  for (const turn of [12, 24, 12, 0, -12, -24, -12, 0]) {
    use(helm())
    assert.equal(root.userData.angle, (turn * Math.PI) / 18)
  }
})

test('practice watch requires the correct instrument and resumes at each unfinished task', () => {
  const { act, use } = bridge()
  let route = new BridgeDrill()
  for (const [index, { kind, point }] of drillSteps.entries()) {
    const { x, z, yaw } = point
    assert.equal(route.index, index)
    assert.equal(route.reached('bridge', undefined, point), false)
    assert.equal(route.atStation('bridge', point), true)
    assert.equal(route.accepts('bridge', point, 'whistle'), false)
    assert.equal(route.accepts('bridge', { x: x + 2, z }, kind), false)
    assert.equal(route.accepts('engine', point, kind), false)
    const restored = restoreTour({ tour: rememberTour(route) })
    assert.ok(restored instanceof BridgeDrill)
    assert.equal(restored.index, index)
    const toward = restored.face(point)
    const facing = Math.atan2(x - toward.x, z - toward.z)
    assert.ok(Math.cos(facing - yaw) > 0.999)
    const action = act(x, z, facing)
    assert.equal(action.kind, kind)
    assert.ok(restored.accepts('bridge', point, action.kind))
    use(action)
    route = restored.following()
  }
  assert.equal(route, undefined)
  assert.equal(restoreTour({ tour: { kind: 'drill', index: drillSteps.length } }), undefined)
})
