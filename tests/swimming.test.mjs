import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Scene } from 'three'
import { place } from '../src/catalog.ts'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { poolRooms } from '../src/pool.ts'
import { bathLadders, poolHalfWidth, poolHalfLength, poolLevel, poolDepth } from '../src/swimmingWater.ts'

globalThis.Image = class {
  width = 1200
  async decode() {}
}
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }),
}
await materials()
const scene = new Scene(),
  root = new Group(),
  ticks = []
scene.add(root)
const floor = interior(root, place('pool'), ticks)
after(() => release(root))
function leg(p, x, z) {
  floor.move(p, x - p.x, z - p.z)
  assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-5, JSON.stringify({ p, x, z }))
}

test('heated saltwater bath is thirty by fourteen feet, six feet deep', () => {
  assert.equal(2 * poolHalfWidth, 4.2672)
  assert.equal(2 * poolHalfLength, 9.144)
  assert.equal(poolDepth, 1.8288)
  assert.equal(root.getObjectByName('Swimming Bath').position.y, poolLevel)
  assert.ok(!floor.clear(0, 0))
  assert.ok(floor.clear(0, floor.spawn.z))
  for (const { x, sign } of bathLadders) assert.ok(floor.clear(x, 5.206 * sign))
})

test('both walks, thirteen changing cubicles and both showers connect to both doors', () => {
  const z = place('pool').length / 2 - 1.12
  for (const x of [-2.861, 2.974]) {
    const p = { x: 0, z }
    leg(p, 0, 5.206)
    leg(p, x, 5.206)
    leg(p, x, -5.206)
    leg(p, 0, -5.206)
    leg(p, 0, -z)
  }
  assert.equal(poolRooms.filter((s) => s.kind === 'changing').length, 13)
  assert.equal(poolRooms.filter((s) => s.kind === 'shower').length, 2)
  assert.equal(new Set(poolRooms.map((s) => s.name)).size, 15)
  for (const s of poolRooms) {
    const p = { x: 0, z }
    leg(p, 0, 5.206)
    if (s.kind === 'changing') {
      leg(p, -2.861, p.z)
      leg(p, p.x, s.z)
    } else leg(p, s.x, p.z)
    leg(p, s.x, s.z)
  }
})
test('curtains follow approach, only the occupied shower runs, and the swimmer leaves a wake', () => {
  const curtains = [],
    jets = []
  root.traverse((o) => {
    if (o.name === 'Badevorhang') curtains.push(o)
    if (o.name === 'Brause') jets.push(o)
  })
  assert.equal(curtains.length, 15)
  assert.equal(jets.length, 2)
  const advance = (p, t, swim = false) => {
    for (const update of ticks) update(t, 0.09)
    root.userData.poolMotion(swim ? p : undefined, p)
    for (const update of ticks) update(t, 0.09)
  }
  poolRooms.forEach((p, i) => {
    advance(p, i + 1)
    assert.ok(curtains[i].scale.x < 0.42)
    assert.equal(root.userData.showering, p.kind === 'shower')
    assert.equal(jets.filter((j) => j.visible).length, p.kind === 'shower' ? 1 : 0)
  })
  const sea = root.getObjectByName('Swimming Bath').material.uniforms
  advance({ x: 0.2, z: 3.71 }, 16, true)
  advance({ x: 0.4, z: 3.34 }, 17, true)
  assert.equal(root.userData.showering, false)
  assert.equal(sea.wake.value.filter((v) => v.w > 0).length, 2)
  assert.ok(sea.wake.value.some((v) => v.z === 16 && v.x === 0.2))
  assert.ok(sea.wake.value.some((v) => v.z === 16 && v.w > 0.018))
})
