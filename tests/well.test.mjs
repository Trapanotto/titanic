import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Floor } from '../src/walk.ts'
import { makeWell, crossWell, wellY, deckOnStairs } from '../src/landings.ts'
import { Navigator, markHere } from '../src/navigator.ts'
import { layouts, hallId } from '../src/manifest.ts'
import { approach, landing } from '../src/pilot.ts'
import { floorPlan } from '../src/passages.ts'
import { Group } from 'three'
import { Craft, materials } from '../src/craft.ts'
import { lifts, liftAt } from '../src/lifts.ts'
import { gangway, passagePoint } from '../src/saloonDoors.ts'
const floors = makeWell(new Floor(12.35, 13.48))
test('all 12 foyers and turns share one connected staircase with continuous eye height', () => {
  assert.equal(floors.size, 12)
  for (const [i, start] of floors)
    for (const [j, end] of floors) {
      if (i === j) continue
      const pin = markHere('stairs', end.spawn, undefined, j)
      assert.ok(pin)
      assert.equal(pin.goal.deck, deckOnStairs(j))
      const nav = new Navigator(pin.goal, pin)
      const p = { ...start.spawn }
      let f = start,
        n = 0
      for (; n < 2200; n++) {
        if (nav.reached('stairs', undefined, p, f.tier)) break
        const path = nav.next('stairs', f, p)
        const desc = () => [i, j, f.tier, p.x, p.z, path?.label, path?.toward.x, path?.toward.z].join(' ')
        assert.ok(path, desc())
        const h = f.height(p.x, p.z)
        const dx = path.toward.x - p.x,
          dz = path.toward.z - p.z
        const scale = Math.min(1, 0.108 / Math.hypot(dx, dz))
        const { x, z } = p
        f.move(p, dx * scale, dz * scale)
        assert.ok(Math.hypot(p.x - x, p.z - z) > 0.0001, desc())
        f = crossWell(f, p)
        assert.ok(f.clear(p.x, p.z), desc())
        assert.ok(Math.abs(f.height(p.x, p.z) - h) < 0.078, desc())
      }
      assert.ok(n < 2200, [i, j, f.tier, p.x, p.z].join(' '))
      assert.equal(f, end)
    }
})
test('each entrance joins a physical corridor at the corresponding deck', () => {
  for (let d = 0; d <= 6; d++) {
    const stair = floors.get(d - 1),
      p = { ...stair.spawn, z: 5.83, yaw: Math.PI }
    assert.equal(stair.height(p.x, p.z), wellY(d))
    if (d === 4) {
      Object.assign(p, landing('stairs', p, hallId(d)))
      assert.equal(p.x, gangway)
      assert.ok(stair.clear(p.x, p.z))
      p.yaw = Math.PI
    }
    stair.move(p, 0, 0.58)
    const action = approach('stairs', p, undefined, undefined, new Set(), '', d - 1)
    assert.ok(action?.near)
    assert.equal(action.target, hallId(d))
    const gate = layouts[d].find((c) => c.target === 'stairs')
    const out = landing(hallId(d), p, 'stairs')
    assert.equal(out.x, gate.x)
    assert.ok(floorPlan(d).clear(out.x, out.z))
  }
})
test('the lateral doors on F stay at F deck height when passing under the E landing', () => {
  const f = floors.get(5),
    p = { ...f.spawn }
  for (const x of [3.56, -3.56]) {
    f.move(p, x - p.x, 0)
    assert.ok(Math.abs(p.x - x) < 0.01)
    assert.equal(f.height(p.x, p.z), wellY(6))
    assert.equal(crossWell(f, p), f)
  }
})
test('the two upper galleries stay level beside the dome', () => {
  for (const side of [-1, 1]) {
    const f = floors.get(-1),
      p = { x: 5.687 * side, z: 3.4 }
    for (const z of [-4.352, 3.4]) {
      f.move(p, 0, z - p.z)
      assert.ok(Math.abs(z - p.z) < 0.001)
      assert.equal(crossWell(f, p), f)
      assert.equal(f.height(p.x, p.z), wellY(0))
    }
  }
})
test('both sides of every return flight allow ascent and descent', () => {
  for (const side of [-1, 1])
    for (let d = 1; d <= 5; d++) {
      let f = floors.get(d - 1)
      const p = { ...f.spawn }
      const to = (x, z, t) => {
        for (let i = 0; i < 200; i++) {
          const dist = Math.hypot(x - p.x, z - p.z)
          if (dist < 1e-4) break
          const k = Math.min(1, 0.08 / dist)
          f.move(p, (x - p.x) * k, (z - p.z) * k)
          f = crossWell(f, p)
        }
        assert.ok(Math.hypot(x - p.x, z - p.z) < 1e-4, [d, t, p.x, p.z].join(' '))
        assert.equal(f.tier, t)
      }
      const x = side * 1.07,
        v = side * 3.56
      to(x, 4, d - 1)
      to(x, -3.32, 10 + d)
      to(v, -3.32, 10 + d)
      to(v, 3.73, d - 2)
      to(v, -3.32, 10 + d)
      to(x, -3.32, 10 + d)
      to(x, 4, d - 1)
    }
})

test('three moving cabins serve all twenty directed trips between A and E without vertical jumps', async () => {
  globalThis.Image = class {
    width = 1254
    async decode() {}
  }
  globalThis.document = {
    createElement() {
      return {
        getContext() {
          return new Proxy({}, { get: () => () => {} })
        },
      }
    },
  }
  await materials()
  const journey = lifts(new Group(), new Craft())
  let count = 0
  for (const [i, z] of [2.493, 4.267, 6.041].entries()) {
    for (const unavailable of [-1, 5, 11, 14])
      assert.equal(liftAt({ x: -5.1, z, yaw: Math.PI / 2 }, unavailable), undefined)
    for (let a = 1; a <= 5; a++)
      for (let b = 1; b <= 5; b++) {
        if (a === b) continue
        const f = floors.get(a - 1)
        const p = { x: -5.1, z, yaw: Math.PI / 2, pitch: 0 }
        assert.ok(f.clear(p.x, p.z))
        assert.equal(liftAt(p, a - 1)?.target, String(i))
        let chimes = 0
        const tick = journey(i, f, b, { ...p }, { tone: () => chimes++ })
        let y = wellY(a),
          target,
          inside = false
        for (let j = 0; j < 1200; j++) {
          const step = tick(p, 1 / 60)
          assert.ok(Math.abs(step.height - y) < 0.063)
          inside ||= p.x < -7
          y = step.height
          if (step.floor) {
            target = step.floor
            break
          }
        }
        assert.ok(inside && chimes >= 5)
        assert.equal(target, floors.get(b - 1))
        assert.ok(target.clear(p.x, p.z))
        assert.ok(Math.abs(y - wellY(b)) < 1e-6)
        count++
      }
  }
  assert.equal(count, 60)
})
test('both dining doors, reception, swimming bath and cooling room work in both directions', () => {
  for (const [a, b, tier] of [
    ['stairs', 'reception', 3],
    ['stairs', 'pool', 5],
    ['stairs', 'bath', 5],
    ['dining', 'reception', 0],
  ]) {
    for (const side of [-1, 1]) {
      for (const [id, target] of [
        [a, b],
        [b, a],
      ]) {
        const depth = id === 'stairs' ? tier : 0
        const p = passagePoint(id, target, 0.74, depth, side)
        p.yaw += Math.PI
        const action = approach(id, p, undefined, undefined, new Set(), '', depth)
        assert.ok(action?.near, id + ' -> ' + target)
        assert.equal(action.target, target)
        const entrance = landing(target, p, id)
        assert.equal(
          approach(target, entrance, undefined, undefined, new Set(), '', target === 'stairs' ? tier : 0)
            ?.near,
          undefined,
        )
        if (target === 'stairs') assert.ok(floors.get(tier).clear(entrance.x, entrance.z))
        if (a === 'dining') assert.equal(entrance.x, -p.x)
      }
    }
  }
})
