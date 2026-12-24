import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { place } from '../src/catalog.ts'
import { aSuite } from '../src/aDeck.ts'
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

function salon() {
  const root = new Group(),
    ticks = []
  const f = interior(root, place('lounge'), ticks)
  return { root, ticks, f }
}

test('A Deck lounge connects both aft doors to the writing room and library', () => {
  const root = new Group(),
    ticks = []
  const suite = aSuite(root, ticks, 'lounge')
  const f = suite.rooms.lounge.floor,
    L = place('lounge').length / 2
  // Visitors start in the middle, but walk in from the passage here.
  const p = { x: 4.28, z: L - 1.12, yaw: 0, pitch: 0 }
  assert.ok(f.clear(f.spawn.x, f.spawn.z) && f.clear(p.x, p.z))
  const to = (x, z) => {
    f.move(p, x - p.x, z - p.z)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-5, JSON.stringify({ x, z, p }))
  }
  assert.equal(f.clear(0, L - 1.12), false)
  to(4.28, 1.947)
  to(0, 1.947)
  to(0, 3.052)
  to(0, 1.947)
  to(-4.28, 1.947)
  to(-4.28, L - 1.12)
  to(-4.28, -5.227)
  to(0, -5.227)
  to(0, -7.43)
  to(0, -5.227)
  to(4.28, -5.227)
  to(4.28, -L - 0.15)
  const cross = suite.cross('lounge', f, p)
  assert.equal(cross?.id, 'writing')
  assert.ok(cross.floor.clear(p.x, p.z))
  cross.floor.move(p, -0.3, 0)
  assert.equal(suite.cross('writing', cross.floor, p)?.id, 'lounge')
  assert.ok(Math.abs(p.x - 4.28) < 1e-6)
  assert.ok(Math.abs(p.z + L - 0.15) < 1e-6)
  to(4.28, L - 1.12)
  release(root)
})
test('three live mirrors and two stewards with their own clear routes', () => {
  const { root, f, ticks } = salon()
  const panes = root.children.filter((o) => o.userData.lookingGlass)
  assert.equal(panes.length, 3)
  const company = root.children.filter((o) => o.userData.role && !o.userData.seated)
  assert.equal(company.length, 6)
  const stewards = company.filter((o) => o.userData.role === 'steward')
  assert.equal(stewards.length, 2)
  const low = [99, 99],
    high = [-99, -99]
  for (let j = 0; j < 60 * 24; j++) {
    for (const fn of ticks) fn(j / 24, 1 / 24)
    for (const a of company) assert.ok(f.clear(a.position.x, a.position.z), JSON.stringify(a.position))
    for (const [i, a] of stewards.entries()) {
      low[i] = Math.min(low[i], a.position.z)
      high[i] = Math.max(high[i], a.position.z)
    }
  }
  for (let i = 0; i < 2; i++) assert.ok(high[i] - low[i] > 9, JSON.stringify({ low, high }))
  release(root)
})
test('every seat in the first-class lounge has a selectable clear approach', () => {
  const { root, f } = salon()
  const unreachable = []
  for (const seat of f.seats) {
    // Another guest sits there.
    if (seat.taken) continue
    let found = false
    for (let a = 0; a < 72 && !found; a++) {
      const yaw = (a * Math.PI) / 36
      for (let distance = 0.575; distance < 1.81 && !found; distance += 0.084) {
        const x = seat.x + Math.sin(yaw) * distance,
          z = seat.z + Math.cos(yaw) * distance
        if (f.clear(x, z) && f.seatAt({ x, z, yaw, pitch: -0.376 }) === seat) found = true
      }
    }
    if (!found) unreachable.push(seat)
  }
  assert.deepEqual(unreachable, [])
  assert.equal(f.seats.length, 65)
  if (process.env.SURFACES) {
    let meshes = 0,
      instances = 0,
      triangles = 0
    root.traverse((o) => {
      if (o.isMesh) {
        meshes++
        instances += o.count || 1
        triangles += ((o.count || 1) * (o.geometry.index?.count ?? o.geometry.attributes.position.count)) / 3
      }
    })
    console.log({ seats: f.seats.length, meshes, instances, triangles })
  }
  release(root)
})
