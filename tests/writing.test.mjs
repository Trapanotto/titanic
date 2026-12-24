import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { materials, release } from '../src/craft.ts'
import { place } from '../src/catalog.ts'
import { interior } from '../src/rooms.ts'
import { letterAt, writingDesk } from '../src/writingLetter.ts'
import { dais } from '../src/writingCabinet.ts'
import { passageCentre } from '../src/aDoors.ts'
globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }),
}
await materials()
test('the deck A passage leads through the opening and up the step to the writing desk', () => {
  const root = new Group()
  const f = interior(root, place('writing'), [])
  const p = { ...f.spawn }
  const walk = (x, z) => {
    f.move(p, x - p.x, z - p.z)
    assert.ok(Math.hypot(x - p.x, z - p.z) < 0.00001, JSON.stringify({ x, z, p }))
  }
  walk(0, passageCentre)
  for (const x of [-5.464, 5.464]) {
    walk(x, passageCentre)
    walk(0, passageCentre)
  }
  walk(0, -2.75)
  assert.equal(f.height(p.x, p.z), 0)
  walk(writingDesk.x, -2.75)
  assert.equal(f.height(p.x, p.z), dais)
  assert.equal(letterAt(p)?.kind, 'letter')
  assert.equal(letterAt({ ...p, yaw: Math.PI }), undefined)
  assert.equal(letterAt({ ...p, z: 1 }), undefined)
  assert.equal(letterAt({ ...p, z: writingDesk.z - 0.056, yaw: Math.PI }), undefined)
  assert.ok(!f.clear(writingDesk.x, writingDesk.z))
  walk(0, -2.75)
  walk(0, passageCentre)
  release(root)
})
test('each seat has a free approach with a usable angle independent of the writing prompt', () => {
  const root = new Group()
  const f = interior(root, place('writing'), [])
  assert.equal(f.seats.length, 30)
  assert.equal(root.children.filter((a) => a.userData.lookingGlass).length, 1)
  for (const seat of f.seats) {
    // Another guest sits there.
    if (seat.taken) continue
    let found = false
    for (let n = 0; n < 24 && !found; n++) {
      const yaw = seat.yaw + (n * Math.PI) / 12
      for (let d = 0.254; d < 1.8; d += 0.13) {
        const p = { x: seat.x + Math.sin(yaw) * d, z: seat.z + Math.cos(yaw) * d, yaw, pitch: 0 }
        if (!f.clear(p.x, p.z) || letterAt(p)) continue
        if (f.seatAt(p) === seat) {
          found = true
          break
        }
      }
    }
    assert.ok(found, 'No approach to ' + JSON.stringify(seat))
  }
  release(root)
})
