import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { place } from '../src/catalog.ts'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { diningPlan } from '../src/dining.ts'
import { menuAt, menuHTML } from '../src/menuCard.ts'
import { approach } from '../src/pilot.ts'

globalThis.Image = class {
  width = 1200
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
const root = new Group(),
  ticks = [],
  room = place('dining'),
  f = interior(root, room, ticks)
after(() => release(root))

function walk(x, z, dx, dz) {
  const p = { x, z }
  assert.ok(f.clear(x, z))
  f.move(p, dx, dz)
  assert.ok(Math.hypot(p.x - x - dx, p.z - z - dz) < 1e-6, JSON.stringify({ x, z, dx, dz, p }))
  return p
}

test('both dining aisles connect the reception doors to the corridor and each set of window bays', () => {
  const l = room.length / 2 - 1.12
  assert.equal(f.spawn.x, 3.78)
  for (const side of [-1, 1]) {
    const x = side * 3.78
    walk(x, l, 0, -2 * l)
    walk(x, -l, 0, 2 * l)
    const exit = (z, yaw) => approach('dining', { x, z, yaw, pitch: 0 }, undefined, undefined, new Set(), '')
    assert.equal(exit(-l, 0)?.target, 'reception')
    assert.equal(exit(l, Math.PI)?.target, 'hall4')
    for (const z of [-12.32, 0.54, 12.32]) walk(x, z, side * 8.65, 0)
  }
  assert.ok(!f.clear(0, l) && !f.clear(0, -l))
})

test('there is a selectable approach to every dining chair and the piano bench', () => {
  const tables = diningPlan()
  assert.equal(tables.length, 115)
  assert.equal(
    tables.reduce((n, t) => n + t.seats, 0),
    554,
  )
  assert.deepEqual(
    [...new Set(tables.map((t) => t.seats))].sort((a, b) => a - b),
    [2, 4, 6, 8, 12],
  )
  assert.equal(f.seats.length, 555)
  // The global floor test separately checks that each free patch joins the access route.
  function possible(s) {
    for (let n = 0; n < 24; n++) {
      const yaw = s.yaw + (n * Math.PI) / 12
      for (let d = 0.254; d < 1.8; d += 0.13) {
        const x = s.x + Math.sin(yaw) * d,
          z = s.z + Math.cos(yaw) * d,
          p = { x, z, yaw, pitch: 0 }
        if (f.clear(x, z) && !menuAt(p) && f.seatAt(p) === s) return true
      }
    }
    return false
  }
  assert.deepEqual(
    f.seats.filter((s) => !s.taken && !possible(s)),
    [],
  )
})

test('dinner cards can be read from either aisle while looking towards the forward buffet', () => {
  const p = walk(-3.78, -9.02, 7.56, 0)
  assert.equal(menuAt({ ...p, yaw: 0, pitch: 0 }), undefined)
  for (const sign of [-1, 1]) {
    const v = { ...walk(3.78 * sign, -9.02, -2.756 * sign, 0), pitch: -0.48 }
    assert.equal(menuAt({ ...v, yaw: 0 })?.kind, 'menu')
    assert.equal(menuAt({ ...v, yaw: Math.PI }), undefined)
  }
  assert.match(menuHTML, /14\. April 1912/)
  assert.match(menuHTML, /Austern/)
  assert.match(menuHTML, /Chartreuse/)
})

test('the playable Model R has 88 keys opposite a usable bench', () => {
  const v = { x: 0, z: 7.002, yaw: Math.PI, pitch: -0.38 }
  assert.ok(f.clear(v.x, v.z))
  const seat = f.seatAt(v)
  assert.ok(Math.hypot(seat.x, seat.z - 7.455) < 1e-6)
  assert.equal(seat.yaw, Math.PI)
  assert.equal(typeof root.userData.piano, 'function')
  assert.equal(root.getObjectByName('Obertasten').count, 36)
  assert.equal(root.getObjectByName('Untertasten').count, 52)
  for (const advance of ticks) advance(6, 0.016)
  root.updateMatrixWorld(true)
  root.traverse((obj) => {
    if (obj.isInstancedMesh) assert.ok(obj.instanceMatrix.array.every(Number.isFinite))
  })
})

test('fast seat selection matches the full distance and facing score throughout the dining room', () => {
  for (let i = 0; i < 1500; i++) {
    const p = { x: Math.sin(i * 0.074) * 11, z: Math.cos(i * 0.043) * 13, yaw: i * 0.16 }
    let best = 1.85
    let chosen
    for (const seat of f.seats) {
      if (seat.taken) continue
      const x = p.x - seat.x, z = p.z - seat.z
      const d = Math.hypot(x, z)
      const toward = x * Math.sin(p.yaw) + z * Math.cos(p.yaw)
      const score = d + 0.72 * (d - toward)
      if (toward > 0.4 * d && score < best) {
        best = score
        chosen = seat
      }
    }
    assert.equal(f.seatAt(p), chosen)
  }
})
